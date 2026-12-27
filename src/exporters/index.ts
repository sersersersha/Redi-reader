import { Document, HeadingLevel, Packer, Paragraph, TextRun } from 'docx'
import Papa from 'papaparse'
import * as XLSX from 'xlsx'
import type { DocumentContent, DocumentMeta } from '../types'
import { downloadBlob } from '../lib/ids'
import { htmlToText, sanitizeHtml } from '../lib/sanitize'
import { marked } from 'marked'

export type ExportFormat = 'original' | 'txt' | 'md' | 'html' | 'json' | 'csv' | 'xlsx' | 'docx' | 'print'

function stem(name: string): string {
  return name.replace(/\.[^.]+$/, '') || 'document'
}

function asHtml(meta: DocumentMeta, content: DocumentContent): string {
  if (content.html) return sanitizeHtml(content.html)
  if (meta.family === 'markdown') return sanitizeHtml(String(marked.parse(content.text || '')))
  if (content.chapters?.length) return content.chapters.map((c) => `<h1>${c.title}</h1>${c.html}`).join('')
  return `<pre>${(content.text || '').replace(/[&<>]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[ch] || ch))}</pre>`
}

async function toDocxBlob(meta: DocumentMeta, content: DocumentContent): Promise<Blob> {
  const text = content.text || htmlToText(content.html || '')
  const children = text.split('\n').map((line) => {
    const heading = /^(#{1,3})\s+(.+)$/.exec(line)
    if (heading) {
      const level = heading[1].length === 1 ? HeadingLevel.HEADING_1 : heading[1].length === 2 ? HeadingLevel.HEADING_2 : HeadingLevel.HEADING_3
      return new Paragraph({ text: heading[2], heading: level })
    }
    return new Paragraph({ children: [new TextRun(line)] })
  })
  const doc = new Document({
    sections: [{ properties: {}, children: children.length ? children : [new Paragraph(meta.name)] }],
  })
  return Packer.toBlob(doc)
}

export async function exportDocument(
  meta: DocumentMeta,
  content: DocumentContent,
  format: ExportFormat,
): Promise<void> {
  const base = stem(meta.name)
  if (format === 'print') {
    printDocument(meta, content)
    return
  }
  if (format === 'original') {
    if (content.pdfBytes) {
      downloadBlob(new Blob([content.pdfBytes], { type: 'application/pdf' }), meta.name)
      return
    }
    if (content.binary && (meta.family === 'binary' || meta.family === 'epub' || meta.family === 'slides')) {
      downloadBlob(new Blob([content.binary], { type: meta.mime }), meta.name)
      return
    }
    downloadBlob(new Blob([content.text || ''], { type: 'text/plain;charset=utf-8' }), meta.name)
    return
  }
  if (format === 'txt') {
    downloadBlob(new Blob([content.text || htmlToText(content.html || '')], { type: 'text/plain;charset=utf-8' }), `${base}.txt`)
    return
  }
  if (format === 'md') {
    downloadBlob(new Blob([content.text || htmlToText(content.html || '')], { type: 'text/markdown;charset=utf-8' }), `${base}.md`)
    return
  }
  if (format === 'html') {
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>${meta.name}</title></head><body>${asHtml(meta, content)}</body></html>`
    downloadBlob(new Blob([html], { type: 'text/html;charset=utf-8' }), `${base}.html`)
    return
  }
  if (format === 'json') {
    const payload = content.sheets
      ? content.sheets
      : { name: meta.name, family: meta.family, text: content.text, html: content.html }
    downloadBlob(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }), `${base}.json`)
    return
  }
  if (format === 'csv') {
    const rows = content.sheets?.[0]?.rows || content.text.split('\n').map((l) => l.split(','))
    downloadBlob(new Blob([Papa.unparse(rows)], { type: 'text/csv;charset=utf-8' }), `${base}.csv`)
    return
  }
  if (format === 'xlsx') {
    const wb = XLSX.utils.book_new()
    const sheets = content.sheets?.length ? content.sheets : [{ name: 'Sheet1', rows: content.text.split('\n').map((l) => [l]) }]
    sheets.forEach((s) => XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(s.rows), s.name.slice(0, 31) || 'Sheet'))
    const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' }) as ArrayBuffer
    downloadBlob(new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), `${base}.xlsx`)
    return
  }
  if (format === 'docx') {
    downloadBlob(await toDocxBlob(meta, content), `${base}.docx`)
  }
}

export async function copyDocument(content: DocumentContent): Promise<void> {
  await navigator.clipboard.writeText(content.text || htmlToText(content.html || ''))
}

export function printDocument(meta: DocumentMeta, content: DocumentContent): void {
  const win = window.open('', '_blank', 'noopener,noreferrer,width=900,height=700')
  if (!win) return
  win.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${meta.name}</title>
    <style>
      body { font-family: Georgia, serif; max-width: 720px; margin: 40px auto; line-height: 1.6; color: #111; }
      pre { white-space: pre-wrap; font-family: ui-monospace, monospace; }
      table { border-collapse: collapse; width: 100%; }
      td, th { border: 1px solid #ccc; padding: 6px 8px; }
      @media print { body { margin: 0; } }
    </style></head><body><h1>${meta.name}</h1>${asHtml(meta, content)}</body></html>`)
  win.document.close()
  win.focus()
  win.print()
}

export function backupLibrary(documents: DocumentMeta[], contents: Record<string, DocumentContent>): void {
  const serializable = documents.map((meta) => {
    const c = contents[meta.id]
    return {
      meta,
      content: c
        ? {
            ...c,
            pdfBytes: undefined,
            binary: undefined,
          }
        : null,
    }
  })
  downloadBlob(new Blob([JSON.stringify({ app: 'FolioShell', version: 1, items: serializable }, null, 2)], { type: 'application/json' }), 'folioshell-library.json')
}
