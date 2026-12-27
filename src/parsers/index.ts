import JSZip from 'jszip'
import mammoth from 'mammoth'
import Papa from 'papaparse'
import * as XLSX from 'xlsx'
import { parse as parseYaml } from 'yaml'
import type { ChapterData, DocumentContent, DocumentMeta, FormatFamily, SheetData, SlideData } from '../types'
import { basename, extensionOf, now, uid } from '../lib/ids'
import { htmlToText, sanitizeHtml, textToHtmlParagraphs } from '../lib/sanitize'
import { decodeText, detectMagic, familyFromName, hexDump, looksLikeText } from './detect'
import { extractLegacyDocText } from './legacyDoc'
import { parseFb2, parseNotesXml, parseOdt, extractDrawingText } from './officeXml'
import { rtfToText } from './rtf'

export interface ParseResult {
  meta: DocumentMeta
  content: DocumentContent
}

const LARGE = 5 * 1024 * 1024

function prettyJson(text: string): { text: string; ok: boolean; message?: string } {
  try {
    return { text: JSON.stringify(JSON.parse(text), null, 2), ok: true }
  } catch (err) {
    return { text, ok: false, message: err instanceof Error ? err.message : 'Invalid JSON' }
  }
}

function prettyXml(text: string): { text: string; ok: boolean; message?: string } {
  try {
    const doc = new DOMParser().parseFromString(text, 'application/xml')
    const err = doc.querySelector('parsererror')
    if (err) return { text, ok: false, message: err.textContent || 'Invalid XML' }
    return { text: formatXml(doc), ok: true }
  } catch (err) {
    return { text, ok: false, message: err instanceof Error ? err.message : 'Invalid XML' }
  }
}

function formatXml(node: Node, indent = 0): string {
  const pad = '  '.repeat(indent)
  if (node.nodeType === Node.DOCUMENT_NODE) {
    return [...node.childNodes].map((c) => formatXml(c, indent)).join('\n')
  }
  if (node.nodeType === Node.TEXT_NODE) {
    const t = node.textContent?.trim()
    return t ? pad + t : ''
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return ''
  const el = node as Element
  const attrs = [...el.attributes].map((a) => ` ${a.name}="${a.value}"`).join('')
  const children = [...el.childNodes].map((c) => formatXml(c, indent + 1)).filter(Boolean)
  if (!children.length) return `${pad}<${el.nodeName}${attrs}/>`
  if (children.length === 1 && !children[0].includes('\n') && children[0].trim() === (el.textContent || '').trim()) {
    return `${pad}<${el.nodeName}${attrs}>${(el.textContent || '').trim()}</${el.nodeName}>`
  }
  return `${pad}<${el.nodeName}${attrs}>\n${children.join('\n')}\n${pad}</${el.nodeName}>`
}

function prettyYaml(text: string): { text: string; ok: boolean; message?: string } {
  try {
    parseYaml(text)
    return { text, ok: true }
  } catch (err) {
    return { text, ok: false, message: err instanceof Error ? err.message : 'Invalid YAML' }
  }
}

function sheetFromWorkbook(wb: XLSX.WorkBook): SheetData[] {
  return wb.SheetNames.map((name) => {
    const sheet = wb.Sheets[name]
    const rows = XLSX.utils.sheet_to_json<(string | number | boolean | null)[]>(sheet, {
      header: 1,
      raw: false,
      defval: '',
    }) as unknown as string[][]
    const normalized = rows.map((r) => (Array.isArray(r) ? r.map((c) => String(c ?? '')) : [String(r)]))
    return { name, rows: normalized.length ? normalized : [['']] }
  })
}

function sheetsToText(sheets: SheetData[]): string {
  return sheets.map((s) => s.rows.map((r) => r.join(',')).join('\n')).join('\n\n')
}

async function parseEpub(buffer: ArrayBuffer): Promise<{
  chapters: ChapterData[]
  title: string
  author: string
  cover?: string
  text: string
  html: string
}> {
  const zip = await JSZip.loadAsync(buffer)
  const container = await zip.file('META-INF/container.xml')?.async('string')
  if (!container) throw new Error('EPUB is missing META-INF/container.xml')
  const containerDoc = new DOMParser().parseFromString(container, 'application/xml')
  const opfPath = containerDoc.querySelector('rootfile')?.getAttribute('full-path')
  if (!opfPath) throw new Error('EPUB container has no rootfile')
  const opf = await zip.file(opfPath)?.async('string')
  if (!opf) throw new Error('EPUB package document is missing')
  const opfDoc = new DOMParser().parseFromString(opf, 'application/xml')
  const base = opfPath.includes('/') ? opfPath.slice(0, opfPath.lastIndexOf('/') + 1) : ''
  const title = opfDoc.querySelector('metadata title, title')?.textContent?.trim() || 'Untitled EPUB'
  const author = opfDoc.querySelector('metadata creator, creator')?.textContent?.trim() || ''
  const manifest = new Map<string, string>()
  opfDoc.querySelectorAll('manifest item').forEach((item) => {
    const id = item.getAttribute('id')
    const href = item.getAttribute('href')
    if (id && href) manifest.set(id, href)
  })
  const spine = [...opfDoc.querySelectorAll('spine itemref')]
    .map((ref) => manifest.get(ref.getAttribute('idref') || ''))
    .filter((href): href is string => Boolean(href))
  const chapters: ChapterData[] = []
  for (let i = 0; i < spine.length; i++) {
    const href = decodeURIComponent(spine[i])
    const file = zip.file(base + href) || zip.file(href)
    if (!file) continue
    const raw = await file.async('string')
    const htmlDoc = new DOMParser().parseFromString(raw, 'text/html')
    const heading = htmlDoc.querySelector('h1,h2,title')?.textContent?.trim() || `Chapter ${i + 1}`
    const html = sanitizeHtml(htmlDoc.body?.innerHTML || raw)
    chapters.push({ id: `ch-${i}`, title: heading, html, text: htmlToText(html) })
  }
  let cover: string | undefined
  const coverItem = [...opfDoc.querySelectorAll('manifest item')].find((item) =>
    (item.getAttribute('properties') || '').includes('cover-image'),
  )
  const coverHref = coverItem?.getAttribute('href')
  if (coverHref) {
    const coverFile = zip.file(base + coverHref) || zip.file(coverHref)
    if (coverFile) {
      const blob = await coverFile.async('blob')
      cover = await blobToDataUrl(blob)
    }
  }
  return {
    chapters,
    title,
    author,
    cover,
    text: chapters.map((c) => `${c.title}\n\n${c.text}`).join('\n\n'),
    html: chapters.map((c) => `<section><h1>${c.title}</h1>${c.html}</section>`).join(''),
  }
}

async function parsePptx(buffer: ArrayBuffer): Promise<SlideData[]> {
  const zip = await JSZip.loadAsync(buffer)
  const slideNames = Object.keys(zip.files)
    .filter((n) => /^ppt\/slides\/slide\d+\.xml$/i.test(n))
    .sort((a, b) => Number(a.match(/(\d+)/)?.[1] || 0) - Number(b.match(/(\d+)/)?.[1] || 0))
  const slides: SlideData[] = []
  for (const name of slideNames) {
    const xml = await zip.file(name)?.async('string')
    if (!xml) continue
    const texts = extractDrawingText(xml)
    const num = name.match(/(\d+)/)?.[1]
    const notesXml = num ? await zip.file(`ppt/notesSlides/notesSlide${num}.xml`)?.async('string') : undefined
    slides.push({
      title: texts[0] || `Slide ${slides.length + 1}`,
      bullets: texts.slice(1),
      notes: notesXml ? parseNotesXml(notesXml) : '',
      tables: [],
    })
  }
  return slides
}

async function parseOdp(buffer: ArrayBuffer): Promise<SlideData[]> {
  const zip = await JSZip.loadAsync(buffer)
  const xml = await zip.file('content.xml')?.async('string')
  if (!xml) throw new Error('ODP is missing content.xml')
  const doc = new DOMParser().parseFromString(xml, 'application/xml')
  const pages = [...doc.getElementsByTagName('*')].filter((el) => (el.localName || el.nodeName).includes('page'))
  return pages.map((page, i) => {
    const texts = [...page.getElementsByTagName('*')]
      .filter((el) => (el.localName || '') === 'p' || (el.localName || '') === 'span')
      .map((el) => (el.textContent || '').trim())
      .filter(Boolean)
    return {
      title: texts[0] || `Slide ${i + 1}`,
      bullets: texts.slice(1),
      notes: '',
      tables: [],
    }
  })
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}

function baseMeta(file: File, family: FormatFamily, extra: Partial<DocumentMeta> = {}): DocumentMeta {
  const t = now()
  return {
    id: uid(),
    name: basename(file.name) || 'untitled',
    mime: file.type || 'application/octet-stream',
    extension: extensionOf(file.name),
    family,
    size: file.size,
    createdAt: t,
    updatedAt: t,
    pinned: false,
    encoding: 'UTF-8',
    ...extra,
  }
}

export async function parseFile(file: File, forceText = false): Promise<ParseResult> {
  const buffer = await file.arrayBuffer()
  const bytes = new Uint8Array(buffer)
  let family = familyFromName(file.name, file.type)
  const large = file.size > LARGE

  try {
    if (forceText) family = 'plain'

    if (!forceText && family === 'pdf') {
      const meta = baseMeta(file, 'pdf', { encoding: 'binary' })
      return {
        meta,
        content: { id: meta.id, text: '', pdfBytes: buffer, binary: buffer },
      }
    }

    if (!forceText && family === 'docx') {
      const result = await mammoth.convertToHtml({ arrayBuffer: buffer })
      const html = sanitizeHtml(result.value)
      const text = htmlToText(html)
      const meta = baseMeta(file, 'docx')
      return { meta, content: { id: meta.id, text, html, rawSource: html } }
    }

    if (!forceText && family === 'rtf') {
      const decoded = decodeText(buffer)
      const text = rtfToText(decoded.text)
      const meta = baseMeta(file, 'rtf', { encoding: decoded.encoding })
      return { meta, content: { id: meta.id, text, html: textToHtmlParagraphs(text), rawSource: decoded.text } }
    }

    if (!forceText && family === 'odt') {
      const zip = await JSZip.loadAsync(buffer)
      const xml = await zip.file('content.xml')?.async('string')
      if (!xml) throw new Error('ODT archive is missing content.xml')
      const parsed = parseOdt(xml)
      const meta = baseMeta(file, 'odt')
      return { meta, content: { id: meta.id, text: parsed.text, html: sanitizeHtml(parsed.html), rawSource: xml } }
    }

    if (!forceText && family === 'doc') {
      const text = extractLegacyDocText(buffer)
      const meta = baseMeta(file, 'doc', {
        warning: 'Legacy binary Word (.doc) — showing best-effort extracted text. Use Edit Extracted Copy to revise it.',
        encoding: 'binary',
      })
      return { meta, content: { id: meta.id, text, html: textToHtmlParagraphs(text), binary: buffer } }
    }

    if (!forceText && family === 'epub') {
      const book = await parseEpub(buffer)
      const meta = baseMeta(file, 'epub')
      return {
        meta,
        content: {
          id: meta.id,
          text: book.text,
          html: book.html,
          chapters: book.chapters,
          bookTitle: book.title,
          bookAuthor: book.author,
          coverDataUrl: book.cover,
          binary: buffer,
        },
      }
    }

    if (!forceText && family === 'fb2') {
      const decoded = decodeText(buffer)
      const book = parseFb2(decoded.text)
      const meta = baseMeta(file, 'fb2', { encoding: decoded.encoding })
      return {
        meta,
        content: {
          id: meta.id,
          text: book.text,
          html: book.html,
          chapters: book.chapters,
          bookTitle: book.title,
          bookAuthor: book.author,
          rawSource: decoded.text,
        },
      }
    }

    if (!forceText && family === 'sheet') {
      const ext = extensionOf(file.name)
      let sheets: SheetData[]
      if (ext === 'csv' || ext === 'tsv' || file.type.includes('csv')) {
        const decoded = decodeText(buffer)
        const parsed = Papa.parse<string[]>(decoded.text, {
          delimiter: ext === 'tsv' ? '\t' : undefined,
          skipEmptyLines: false,
        })
        sheets = [{ name: 'Sheet1', rows: (parsed.data.length ? parsed.data : [['']]).map((r) => r.map((c) => String(c ?? ''))) }]
        const meta = baseMeta(file, 'sheet', { encoding: decoded.encoding })
        return { meta, content: { id: meta.id, text: decoded.text, sheets } }
      }
      const wb = XLSX.read(buffer, { type: 'array' })
      sheets = sheetFromWorkbook(wb)
      const meta = baseMeta(file, 'sheet', { encoding: 'binary' })
      return { meta, content: { id: meta.id, text: sheetsToText(sheets), sheets, binary: buffer } }
    }

    if (!forceText && family === 'slides') {
      const ext = extensionOf(file.name)
      const slides = ext === 'odp' ? await parseOdp(buffer) : await parsePptx(buffer)
      const text = slides.map((s, i) => `# ${s.title || `Slide ${i + 1}`}\n${s.bullets.map((b) => `- ${b}`).join('\n')}\n\nNotes: ${s.notes}`).join('\n\n')
      const meta = baseMeta(file, 'slides', { encoding: 'binary' })
      return { meta, content: { id: meta.id, text, slides, binary: buffer } }
    }

    const decoded = decodeText(buffer)
    const texty = forceText || family !== 'plain' || looksLikeText(bytes) || file.type.startsWith('text/')

    if (!texty) {
      const dump = hexDump(bytes)
      const meta = baseMeta(file, 'binary', {
        binaryFallback: true,
        encoding: 'binary',
        magic: detectMagic(bytes),
        hexPreview: dump.hex,
        asciiPreview: dump.ascii,
        warning: 'This file looks binary. Inspect the header or force-open it as text.',
      })
      return { meta, content: { id: meta.id, text: '', binary: buffer } }
    }

    let text = decoded.text
    let html: string | undefined
    let validationOk: boolean | undefined
    let validationMessage: string | undefined
    if (family === 'json') {
      const pretty = prettyJson(text)
      text = pretty.text
      validationOk = pretty.ok
      validationMessage = pretty.message
    } else if (family === 'xml') {
      const pretty = prettyXml(text)
      text = pretty.ok ? pretty.text : text
      validationOk = pretty.ok
      validationMessage = pretty.message
    } else if (family === 'yaml') {
      const pretty = prettyYaml(text)
      validationOk = pretty.ok
      validationMessage = pretty.message
    } else if (family === 'html') {
      html = sanitizeHtml(text)
    } else if (family === 'markdown') {
      html = undefined
    }

    if (family === 'plain') family = looksLikeText(bytes) ? 'plain' : family

    const meta = baseMeta(file, family === 'plain' ? 'plain' : family, {
      encoding: decoded.encoding,
      validationOk,
      validationMessage,
      warning: large ? 'Large file — opened in a fast text preview to keep the browser responsive.' : undefined,
    })
    return { meta, content: { id: meta.id, text, html, rawSource: decoded.text } }
  } catch (err) {
    const decoded = looksLikeText(bytes) ? decodeText(buffer) : { text: '', encoding: 'binary' }
    const dump = hexDump(bytes)
    const message = err instanceof Error ? err.message : 'Could not parse this file'
    const meta = baseMeta(file, decoded.text ? 'plain' : 'binary', {
      warning: `Opened with a fallback because parsing failed: ${message}`,
      encoding: decoded.encoding,
      binaryFallback: !decoded.text,
      magic: detectMagic(bytes),
      hexPreview: dump.hex,
      asciiPreview: dump.ascii,
    })
    return {
      meta,
      content: {
        id: meta.id,
        text: decoded.text,
        binary: buffer,
        rawSource: decoded.text,
      },
    }
  }
}

export function createBlank(
  kind: 'txt' | 'md' | 'rich' | 'csv',
  name?: string,
): ParseResult {
  const t = now()
  const id = uid()
  if (kind === 'csv') {
    const sheets = [{ name: 'Sheet1', rows: [['Column A', 'Column B'], ['', '']] }]
    const meta: DocumentMeta = {
      id,
      name: name || 'Untitled.csv',
      mime: 'text/csv',
      extension: 'csv',
      family: 'sheet',
      size: 0,
      createdAt: t,
      updatedAt: t,
      pinned: false,
      encoding: 'UTF-8',
    }
    return { meta, content: { id, text: 'Column A,Column B\n,', sheets } }
  }
  const family: FormatFamily = kind === 'md' ? 'markdown' : kind === 'rich' ? 'docx' : 'text'
  const filename = name || (kind === 'md' ? 'Untitled.md' : kind === 'rich' ? 'Untitled.html' : 'Untitled.txt')
  const text = kind === 'md' ? '# Untitled\n\n' : kind === 'rich' ? '' : ''
  const html = kind === 'rich' ? '<p></p>' : undefined
  const meta: DocumentMeta = {
    id,
    name: filename,
    mime: kind === 'md' ? 'text/markdown' : 'text/plain',
    extension: extensionOf(filename) || (kind === 'md' ? 'md' : 'txt'),
    family,
    size: text.length,
    createdAt: t,
    updatedAt: t,
    pinned: false,
    encoding: 'UTF-8',
  }
  return { meta, content: { id, text, html } }
}
