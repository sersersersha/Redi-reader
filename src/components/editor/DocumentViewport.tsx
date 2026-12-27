import { useEffect, useMemo, useRef } from 'react'
import { marked } from 'marked'
import { useApp } from '../../store/AppContext'
import { sanitizeHtml, textToHtmlParagraphs } from '../../lib/sanitize'
import { highlightHtml, highlightPlain } from './highlight'
import { PaginatedReader } from './PaginatedReader'
import { PdfReader } from './PdfReader'
import { SpreadsheetGrid } from './SpreadsheetGrid'
import { SlideCards } from './SlideCards'
import { BookReader } from './BookReader'
import { HexInspector } from './HexInspector'
import { CodeEditor } from './CodeEditor'
import { FormatToolbar, RichEditor } from './RichEditor'

function renderMarkdown(text: string): string {
  return sanitizeHtml(String(marked.parse(text || '', { async: false })))
}

export function DocumentViewport() {
  const { state, activeMeta, activeContent, activeTab, patchTab, extractEditableCopy, setSettings } = useApp()
  const scrollRef = useRef<HTMLDivElement>(null)
  const theme = state.settings.theme
  const mode = state.mode
  const find = state.ui.find

  useEffect(() => {
    const el = scrollRef.current
    if (!el || !activeTab) return
    el.scrollTop = activeTab.scrollTop
  }, [activeMeta?.id, theme])

  const proseHtml = useMemo(() => {
    if (!activeMeta || !activeContent) return ''
    if (state.ui.showRawSource && activeContent.rawSource) {
      return `<pre>${highlightPlain(activeContent.rawSource, find.query, find.caseSensitive, find.matchIndex)}</pre>`
    }
    let html = ''
    if (activeMeta.family === 'markdown') html = renderMarkdown(activeContent.text)
    else if (activeMeta.family === 'html') html = sanitizeHtml(activeContent.html || activeContent.text)
    else if (activeContent.html) html = sanitizeHtml(activeContent.html)
    else if (activeMeta.family === 'json' || activeMeta.family === 'xml' || activeMeta.family === 'yaml' || activeMeta.family === 'code' || activeMeta.family === 'markup') {
      html = `<pre class="code-read">${highlightPlain(activeContent.text, find.query, find.caseSensitive, find.matchIndex)}</pre>`
    } else html = textToHtmlParagraphs(activeContent.text)
    if (find.query && !html.includes('folio-hit')) html = highlightHtml(html, find.query, find.caseSensitive)
    return html
  }, [activeMeta, activeContent, find.query, find.caseSensitive, find.matchIndex, state.ui.showRawSource])

  if (!activeMeta || !activeContent) {
    return (
      <div className="empty-viewport">
        <h2>No document open</h2>
        <p>Import a file, create a blank document, or pick a sample from the library.</p>
      </div>
    )
  }

  if (activeMeta.binaryFallback || activeMeta.family === 'binary') {
    return <HexInspector />
  }

  const paginate = (theme === 'eink' || theme === 'kindle') && mode === 'read' && !['sheet', 'slides', 'pdf'].includes(activeMeta.family)
  const richFamily = ['docx', 'odt', 'rtf', 'doc', 'html'].includes(activeMeta.family)
  const splitOk = ['markdown', 'html', 'text', 'plain'].includes(activeMeta.family)

  const banners = (
    <>
      {activeMeta.warning && <div className="honest-banner">{activeMeta.warning}</div>}
      {activeMeta.validationOk === false && (
        <div className="warn-badge">Validation: {activeMeta.validationMessage || 'This file did not parse cleanly.'}</div>
      )}
      {activeMeta.validationOk === true && <div className="ok-badge">Valid {activeMeta.family.toUpperCase()}</div>}
      {(activeMeta.family === 'plain' || activeMeta.family === 'text') && (
        <div className="format-badge">
          .{activeMeta.extension || 'txt'} · {activeMeta.encoding}
        </div>
      )}
      {activeMeta.family === 'pdf' && mode === 'edit' && (
        <div className="honest-banner">
          PDF layout is not edited in place.
          <button type="button" onClick={() => void extractEditableCopy()}>Extract to Editable Document</button>
        </div>
      )}
      {(activeMeta.family === 'epub' || activeMeta.family === 'fb2' || activeMeta.family === 'doc') && mode === 'edit' && (
        <div className="honest-banner">
          Editing extracted text.
          <button type="button" onClick={() => void extractEditableCopy()}>Edit Extracted Copy</button>
        </div>
      )}
    </>
  )

  if (activeMeta.family === 'pdf' && activeContent.pdfBytes) {
    return (
      <div className="viewport-root">
        {banners}
        <PdfReader bytes={activeContent.pdfBytes} />
      </div>
    )
  }

  if (activeMeta.family === 'sheet' && activeContent.sheets) {
    return (
      <div className="viewport-root">
        {banners}
        <SpreadsheetGrid sheets={activeContent.sheets} editable={mode !== 'read'} />
      </div>
    )
  }

  if (activeMeta.family === 'slides' && activeContent.slides) {
    return (
      <div className="viewport-root">
        {banners}
        <SlideCards slides={activeContent.slides} editable={mode !== 'read'} />
      </div>
    )
  }

  if ((activeMeta.family === 'epub' || activeMeta.family === 'fb2') && activeContent.chapters && mode === 'read') {
    return (
      <div className="viewport-root">
        {banners}
        <BookReader
          chapters={activeContent.chapters}
          title={activeContent.bookTitle}
          author={activeContent.bookAuthor}
          cover={activeContent.coverDataUrl}
        />
      </div>
    )
  }

  if (paginate) {
    return (
      <div className="viewport-root paginated-host">
        {activeMeta.warning && <div className="honest-banner">{activeMeta.warning}</div>}
        <PaginatedReader html={proseHtml} variant={theme === 'eink' ? 'eink' : 'kindle'} />
      </div>
    )
  }

  if (mode === 'split' && splitOk) {
    return (
      <div className="viewport-root split-view">
        {banners}
        <CodeEditor value={activeContent.text} lineNumbers={theme === 'term' || theme === 'max'} />
        <div className="prose-body split-preview" dangerouslySetInnerHTML={{ __html: proseHtml }} />
      </div>
    )
  }

  if (mode === 'edit' || mode === 'split') {
    if (richFamily) {
      return (
        <div className="viewport-root">
          {banners}
          <FormatToolbar />
          <RichEditor html={activeContent.html || textToHtmlParagraphs(activeContent.text)} />
        </div>
      )
    }
    if (activeMeta.family === 'markdown') {
      return (
        <div className="viewport-root">
          {banners}
          <CodeEditor value={activeContent.text} lineNumbers />
        </div>
      )
    }
    return (
      <div className="viewport-root">
        {banners}
        <div className="editor-tools">
          <button type="button" onClick={() => setSettings({ wrap: !state.settings.wrap })}>
            Soft wrap: {state.settings.wrap ? 'on' : 'off'}
          </button>
        </div>
        <CodeEditor value={activeContent.text} lineNumbers />
      </div>
    )
  }

  return (
    <div
      className="viewport-root reader-scroll"
      ref={scrollRef}
      onScroll={(e) => {
        const el = e.currentTarget
        const progress = el.scrollHeight <= el.clientHeight ? 1 : el.scrollTop / (el.scrollHeight - el.clientHeight)
        patchTab({ scrollTop: el.scrollTop, progress })
      }}
    >
      {banners}
      {(activeMeta.family === 'rtf' || Boolean(activeContent.rawSource)) && (
        <RawToggle />
      )}
      {activeMeta.family === 'html' && mode === 'read' ? (
        <iframe
          className="html-sandbox"
          title="Sanitized HTML preview"
          sandbox=""
          srcDoc={`<!doctype html><html><head><meta charset="utf-8"><style>body{font-family:system-ui;padding:16px;}</style></head><body>${sanitizeHtml(activeContent.html || activeContent.text)}</body></html>`}
        />
      ) : (
        <article
          className={`prose-body ${state.settings.justify ? 'justify' : ''} font-${state.settings.fontFamily}`}
          dangerouslySetInnerHTML={{ __html: proseHtml }}
        />
      )}
    </div>
  )
}

function RawToggle() {
  const { state, setUi } = useApp()
  return (
    <button type="button" className="ghost" onClick={() => setUi({ showRawSource: !state.ui.showRawSource })}>
      {state.ui.showRawSource ? 'Show formatted view' : 'Inspect raw source'}
    </button>
  )
}
