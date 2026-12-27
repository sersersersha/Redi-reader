import type { DocumentContent, OutlineItem } from '../types'

export interface DocStats {
  words: number
  chars: number
  charsNoSpace: number
  paragraphs: number
  lines: number
  readingMin: number
  speakingMin: number
}

export function computeStats(text: string): DocStats {
  const chars = text.length
  const charsNoSpace = text.replace(/\s/g, '').length
  const words = text.trim() ? text.trim().split(/\s+/).length : 0
  const paragraphs = text.trim() ? text.split(/\n\s*\n/).filter((p) => p.trim()).length : 0
  const lines = text ? text.split('\n').length : 0
  return {
    words,
    chars,
    charsNoSpace,
    paragraphs,
    lines,
    readingMin: words ? Math.max(1, Math.ceil(words / 230)) : 0,
    speakingMin: words ? Math.max(1, Math.ceil(words / 150)) : 0,
  }
}

export function extractOutline(text: string, html?: string): OutlineItem[] {
  const items: OutlineItem[] = []
  const md = text.split('\n')
  md.forEach((line, i) => {
    const m = /^(#{1,6})\s+(.+)$/.exec(line)
    if (m) items.push({ id: `h-${i}`, level: m[1].length, text: m[2].trim() })
  })
  if (items.length) return items
  if (html) {
    const doc = new DOMParser().parseFromString(html, 'text/html')
    doc.querySelectorAll('h1,h2,h3,h4,h5,h6').forEach((el, i) => {
      items.push({
        id: `hh-${i}`,
        level: Number(el.tagName.slice(1)),
        text: (el.textContent || '').trim(),
      })
    })
  }
  return items
}

export function contentPlainText(content: DocumentContent | undefined): string {
  if (!content) return ''
  if (content.sheets?.length) {
    return content.sheets
      .map((s) => `${s.name}\n${s.rows.map((r) => r.join('\t')).join('\n')}`)
      .join('\n\n')
  }
  if (content.slides?.length) {
    return content.slides
      .map((s, i) => `Slide ${i + 1}: ${s.title}\n${s.bullets.join('\n')}\n${s.notes}`)
      .join('\n\n')
  }
  if (content.chapters?.length) {
    return content.chapters.map((c) => `${c.title}\n${c.text}`).join('\n\n')
  }
  return content.text || ''
}

export function fuzzyScore(query: string, target: string): number {
  const q = query.trim().toLowerCase()
  const t = target.toLowerCase()
  if (!q) return 1
  if (t.includes(q)) return 100 - t.indexOf(q)
  let qi = 0
  let score = 0
  for (let i = 0; i < t.length && qi < q.length; i++) {
    if (t[i] === q[qi]) {
      score += 2
      qi++
    }
  }
  return qi === q.length ? score : 0
}

export function findMatches(haystack: string, needle: string, caseSensitive: boolean): number[] {
  if (!needle) return []
  const src = caseSensitive ? haystack : haystack.toLowerCase()
  const find = caseSensitive ? needle : needle.toLowerCase()
  const hits: number[] = []
  let from = 0
  while (from <= src.length) {
    const i = src.indexOf(find, from)
    if (i < 0) break
    hits.push(i)
    from = i + Math.max(1, find.length)
  }
  return hits
}

export function replaceOnce(
  haystack: string,
  needle: string,
  replacement: string,
  caseSensitive: boolean,
  fromIndex: number,
): { text: string; index: number } {
  const hits = findMatches(haystack, needle, caseSensitive)
  if (!hits.length) return { text: haystack, index: -1 }
  const idx = hits.find((h) => h >= fromIndex) ?? hits[0]
  const text = haystack.slice(0, idx) + replacement + haystack.slice(idx + needle.length)
  return { text, index: idx }
}

export function replaceAll(
  haystack: string,
  needle: string,
  replacement: string,
  caseSensitive: boolean,
): string {
  if (!needle) return haystack
  if (caseSensitive) return haystack.split(needle).join(replacement)
  const re = new RegExp(needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi')
  return haystack.replace(re, replacement)
}
