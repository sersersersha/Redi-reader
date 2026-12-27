import type { FormatFamily } from '../types'
import { extensionOf } from '../lib/ids'

const TEXT_EXT = new Set([
  'txt', 'md', 'markdown', 'mdx', 'log', 'ini', 'cfg', 'conf', 'env', 'json', 'xml', 'cbl',
  'yaml', 'yml', 'toml', 'html', 'htm', 'css', 'js', 'jsx', 'ts', 'tsx', 'py', 'java', 'c',
  'cpp', 'h', 'cs', 'rs', 'go', 'php', 'rb', 'sql', 'sh', 'bash', 'bat', 'ps1', 'srt', 'vtt',
  'tex', 'bib', 'org', 'rst', 'adoc', 'nfo', 'diz', 'cue', 'm3u', 'patch', 'diff', 'reg',
])

const CODE_EXT = new Set([
  'js', 'jsx', 'ts', 'tsx', 'py', 'java', 'c', 'cpp', 'h', 'cs', 'rs', 'go', 'php', 'rb',
  'sql', 'sh', 'bash', 'bat', 'ps1', 'css', 'cbl',
])

export function familyFromName(name: string, mime = ''): FormatFamily {
  const ext = extensionOf(name)
  if (ext === 'md' || ext === 'markdown' || ext === 'mdx') return 'markdown'
  if (ext === 'html' || ext === 'htm') return 'html'
  if (ext === 'json') return 'json'
  if (ext === 'xml' || ext === 'svg') return 'xml'
  if (ext === 'yaml' || ext === 'yml') return 'yaml'
  if (ext === 'docx') return 'docx'
  if (ext === 'rtf') return 'rtf'
  if (ext === 'odt') return 'odt'
  if (ext === 'doc') return 'doc'
  if (ext === 'pdf') return 'pdf'
  if (ext === 'epub') return 'epub'
  if (ext === 'fb2') return 'fb2'
  if (ext === 'xlsx' || ext === 'xls' || ext === 'ods' || ext === 'csv' || ext === 'tsv') return 'sheet'
  if (ext === 'pptx' || ext === 'odp') return 'slides'
  if (CODE_EXT.has(ext)) return 'code'
  if (ext === 'toml' || ext === 'ini' || ext === 'cfg' || ext === 'conf' || ext === 'env') return 'markup'
  if (TEXT_EXT.has(ext) || mime.startsWith('text/')) return 'text'
  if (mime.includes('json')) return 'json'
  if (mime.includes('pdf')) return 'pdf'
  if (mime.includes('spreadsheet') || mime.includes('excel') || mime.includes('csv')) return 'sheet'
  return 'plain'
}

export function looksLikeText(bytes: Uint8Array): boolean {
  if (!bytes.length) return true
  const sample = bytes.subarray(0, Math.min(bytes.length, 4096))
  let weird = 0
  let nulls = 0
  for (const b of sample) {
    if (b === 0) nulls++
    else if (b < 7 || (b > 14 && b < 32 && b !== 27)) weird++
  }
  const n = sample.length
  return nulls / n < 0.02 && weird / n < 0.3
}

export function detectMagic(bytes: Uint8Array): string {
  const hex = [...bytes.subarray(0, 8)].map((b) => b.toString(16).padStart(2, '0')).join(' ')
  if (bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46) return 'PDF document'
  if (bytes[0] === 0x50 && bytes[1] === 0x4b) return 'ZIP / Office Open XML archive'
  if (bytes[0] === 0xd0 && bytes[1] === 0xcf && bytes[2] === 0x11 && bytes[3] === 0xe0) return 'OLE Compound Document'
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return 'PNG image'
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'JPEG image'
  if (bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46) return 'GIF image'
  if (bytes[0] === 0x7f && bytes[1] === 0x45 && bytes[2] === 0x4c && bytes[3] === 0x46) return 'ELF binary'
  if (bytes[0] === 0x4d && bytes[1] === 0x5a) return 'Windows executable'
  if (bytes[0] === 0x1f && bytes[1] === 0x8b) return 'GZIP archive'
  if (bytes[0] === 0x52 && bytes[1] === 0x61 && bytes[2] === 0x72 && bytes[3] === 0x21) return 'RAR archive'
  if (bytes[0] === 0x37 && bytes[1] === 0x7a && bytes[2] === 0xbc && bytes[3] === 0xaf) return '7-Zip archive'
  return hex ? `Unknown signature (${hex})` : 'Empty file'
}

export function hexDump(bytes: Uint8Array, max = 256): { hex: string; ascii: string } {
  const slice = bytes.subarray(0, Math.min(bytes.length, max))
  const hexLines: string[] = []
  const asciiLines: string[] = []
  for (let i = 0; i < slice.length; i += 16) {
    const row = slice.subarray(i, i + 16)
    hexLines.push(
      `${i.toString(16).padStart(4, '0')}  ${[...row].map((b) => b.toString(16).padStart(2, '0')).join(' ').padEnd(48, ' ')}`,
    )
    asciiLines.push([...row].map((b) => (b >= 32 && b < 127 ? String.fromCharCode(b) : '.')).join(''))
  }
  return { hex: hexLines.join('\n'), ascii: asciiLines.join('\n') }
}

export function decodeText(buffer: ArrayBuffer): { text: string; encoding: string } {
  const bytes = new Uint8Array(buffer)
  if (bytes.length >= 3 && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) {
    return { text: new TextDecoder('utf-8').decode(bytes.subarray(3)), encoding: 'UTF-8 BOM' }
  }
  if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xfe) {
    return { text: new TextDecoder('utf-16le').decode(bytes.subarray(2)), encoding: 'UTF-16 LE' }
  }
  if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) {
    return { text: new TextDecoder('utf-16be').decode(bytes.subarray(2)), encoding: 'UTF-16 BE' }
  }
  try {
    const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes)
    return { text, encoding: 'UTF-8' }
  } catch {
    return { text: new TextDecoder('windows-1252').decode(bytes), encoding: 'Windows-1252' }
  }
}

export function categoryOf(family: FormatFamily): 'docs' | 'text' | 'data' | 'books' | 'slides' | 'other' {
  if (family === 'docx' || family === 'rtf' || family === 'odt' || family === 'doc' || family === 'markdown' || family === 'html') return 'docs'
  if (family === 'sheet' || family === 'json' || family === 'yaml' || family === 'xml') return 'data'
  if (family === 'pdf' || family === 'epub' || family === 'fb2') return 'books'
  if (family === 'slides') return 'slides'
  if (family === 'text' || family === 'code' || family === 'markup' || family === 'plain') return 'text'
  return 'other'
}
