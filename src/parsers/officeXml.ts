function local(el: Element): string {
  return el.localName || el.nodeName.replace(/^.*:/, '')
}

export function parseOdt(xml: string): { html: string; text: string } {
  const doc = new DOMParser().parseFromString(xml, 'application/xml')
  const blocks: string[] = []
  const texts: string[] = []

  const walk = (node: Element) => {
    const name = local(node)
    if (name === 'h') {
      const level = Number(node.getAttribute('text:outline-level') || node.getAttribute('outline-level') || '1')
      const t = (node.textContent || '').trim()
      if (t) {
        blocks.push(`<h${Math.min(6, Math.max(1, level))}>${escapeXml(t)}</h${Math.min(6, Math.max(1, level))}>`)
        texts.push(t)
      }
      return
    }
    if (name === 'p') {
      const t = (node.textContent || '').trim()
      if (t) {
        blocks.push(`<p>${escapeXml(t)}</p>`)
        texts.push(t)
      }
      return
    }
    if (name === 'list') {
      const items = [...node.children].filter((c) => local(c) === 'list-item')
      const lis = items
        .map((item) => `<li>${escapeXml((item.textContent || '').trim())}</li>`)
        .join('')
      if (lis) {
        blocks.push(`<ul>${lis}</ul>`)
        texts.push(items.map((item) => (item.textContent || '').trim()).join('\n'))
      }
      return
    }
    ;[...node.children].forEach((c) => walk(c as Element))
  }

  const body = [...doc.getElementsByTagName('*')].find((el) => local(el) === 'text') || doc.documentElement
  walk(body)
  return { html: blocks.join('\n') || `<p>${escapeXml(doc.documentElement.textContent || '')}</p>`, text: texts.join('\n\n') }
}

export function parseFb2(xml: string): { title: string; author: string; html: string; text: string; chapters: { id: string; title: string; html: string; text: string }[] } {
  const doc = new DOMParser().parseFromString(xml, 'application/xml')
  const title = doc.querySelector('book-title, title')?.textContent?.trim() || 'Untitled book'
  const first = doc.querySelector('first-name')?.textContent?.trim() || ''
  const last = doc.querySelector('last-name')?.textContent?.trim() || ''
  const author = `${first} ${last}`.trim()
  const sections = [...doc.querySelectorAll('body > section, body section')]
  const chapters = (sections.length ? sections : [doc.querySelector('body') || doc.documentElement]).map((sec, i) => {
    const heading = sec.querySelector('title')?.textContent?.trim() || `Section ${i + 1}`
    const paras = [...sec.querySelectorAll('p')].map((p) => (p.textContent || '').trim()).filter(Boolean)
    const html = `<h2>${escapeXml(heading)}</h2>` + paras.map((p) => `<p>${escapeXml(p)}</p>`).join('')
    return { id: `ch-${i}`, title: heading, html, text: `${heading}\n\n${paras.join('\n\n')}` }
  })
  return {
    title,
    author,
    html: chapters.map((c) => c.html).join('\n'),
    text: chapters.map((c) => c.text).join('\n\n'),
    chapters,
  }
}

export function extractDrawingText(xml: string): string[] {
  const doc = new DOMParser().parseFromString(xml, 'application/xml')
  const texts: string[] = []
  doc.querySelectorAll('*').forEach((el) => {
    const name = local(el)
    if (name === 't' || name === 'span' || name === 'p') {
      const t = (el.textContent || '').trim()
      if (t && (name === 't' || el.children.length === 0)) texts.push(t)
    }
  })
  if (!texts.length) {
    const fallback = (doc.documentElement.textContent || '').replace(/\s+/g, ' ').trim()
    if (fallback) texts.push(fallback)
  }
  return texts
}

export function parseNotesXml(xml: string): string {
  return extractDrawingText(xml).join('\n')
}

function escapeXml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}
