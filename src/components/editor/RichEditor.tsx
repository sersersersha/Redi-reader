import { useEffect, useRef } from 'react'
import { useApp } from '../../store/AppContext'
import { htmlToText, sanitizeHtml } from '../../lib/sanitize'

export function FormatToolbar() {
  const cmd = (command: string, value?: string) => {
    document.execCommand(command, false, value)
  }
  return (
    <div className="format-toolbar" role="toolbar" aria-label="Formatting">
      <button type="button" onClick={() => cmd('bold')}><b>B</b></button>
      <button type="button" onClick={() => cmd('italic')}><i>I</i></button>
      <button type="button" onClick={() => cmd('underline')}><u>U</u></button>
      <button type="button" onClick={() => cmd('formatBlock', 'h1')}>H1</button>
      <button type="button" onClick={() => cmd('formatBlock', 'h2')}>H2</button>
      <button type="button" onClick={() => cmd('insertUnorderedList')}>List</button>
      <button type="button" onClick={() => cmd('insertOrderedList')}>Num</button>
      <button type="button" onClick={() => cmd('justifyLeft')}>Left</button>
      <button type="button" onClick={() => cmd('justifyCenter')}>Center</button>
      <button type="button" onClick={() => cmd('formatBlock', 'blockquote')}>Quote</button>
      <button type="button" onClick={() => cmd('formatBlock', 'pre')}>Code</button>
    </div>
  )
}

export function RichEditor({ html }: { html: string }) {
  const { updateHtml } = useApp()
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (ref.current && ref.current.innerHTML !== html) ref.current.innerHTML = html || '<p></p>'
  }, [html])

  return (
    <div
      ref={ref}
      className="rich-editor prose-body"
      contentEditable
      suppressContentEditableWarning
      onInput={() => {
        const next = sanitizeHtml(ref.current?.innerHTML || '')
        updateHtml(next, htmlToText(next))
      }}
    />
  )
}
