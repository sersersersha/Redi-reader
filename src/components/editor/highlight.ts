import { escapeHtml } from '../../lib/sanitize'
import { findMatches } from '../../lib/stats'

export function highlightPlain(text: string, query: string, caseSensitive: boolean, activeIndex: number): string {
  if (!query) return escapeHtml(text)
  const hits = findMatches(text, query, caseSensitive)
  if (!hits.length) return escapeHtml(text)
  let out = ''
  let last = 0
  hits.forEach((start, i) => {
    out += escapeHtml(text.slice(last, start))
    const cls = i === activeIndex ? 'folio-hit folio-hit-active' : 'folio-hit'
    out += `<mark class="${cls}">${escapeHtml(text.slice(start, start + query.length))}</mark>`
    last = start + query.length
  })
  out += escapeHtml(text.slice(last))
  return out
}

export function highlightHtml(html: string, query: string, caseSensitive: boolean): string {
  if (!query) return html
  const wrap = document.createElement('div')
  wrap.innerHTML = html
  const walker = document.createTreeWalker(wrap, NodeFilter.SHOW_TEXT)
  const nodes: Text[] = []
  while (walker.nextNode()) nodes.push(walker.currentNode as Text)
  nodes.forEach((node) => {
    const value = node.nodeValue || ''
    const hits = findMatches(value, query, caseSensitive)
    if (!hits.length) return
    const frag = document.createDocumentFragment()
    let last = 0
    hits.forEach((start) => {
      frag.append(value.slice(last, start))
      const mark = document.createElement('mark')
      mark.className = 'folio-hit'
      mark.textContent = value.slice(start, start + query.length)
      frag.append(mark)
      last = start + query.length
    })
    frag.append(value.slice(last))
    node.parentNode?.replaceChild(frag, node)
  })
  return wrap.innerHTML
}
