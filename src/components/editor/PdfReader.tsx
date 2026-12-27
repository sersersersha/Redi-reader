import { useEffect, useRef, useState } from 'react'
import { useApp } from '../../store/AppContext'

export function PdfReader({ bytes }: { bytes: ArrayBuffer }) {
  const { state, activeTab, patchTab, extractEditableCopy } = useApp()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const textRef = useRef<HTMLDivElement>(null)
  const [pageCount, setPageCount] = useState(0)
  const [error, setError] = useState('')
  const page = (activeTab?.page || 0) + 1
  const zoom = state.settings.zoom / 100

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const pdfjs = await import('pdfjs-dist')
        const worker = await import('pdfjs-dist/build/pdf.worker.min.mjs?url')
        pdfjs.GlobalWorkerOptions.workerSrc = worker.default
        const pdf = await pdfjs.getDocument({ data: bytes.slice(0) }).promise
        if (cancelled) return
        setPageCount(pdf.numPages)
        const pageNo = Math.min(pdf.numPages, Math.max(1, page))
        const pdfPage = await pdf.getPage(pageNo)
        const viewport = pdfPage.getViewport({ scale: zoom * 1.2 })
        const canvas = canvasRef.current
        const textLayer = textRef.current
        if (!canvas || !textLayer) return
        const ctx = canvas.getContext('2d')
        if (!ctx) return
        canvas.width = viewport.width
        canvas.height = viewport.height
        await pdfPage.render({ canvasContext: ctx, viewport, canvas }).promise
        const text = await pdfPage.getTextContent()
        textLayer.innerHTML = ''
        textLayer.style.width = `${viewport.width}px`
        textLayer.style.height = `${viewport.height}px`
        text.items.forEach((item) => {
          if (!('str' in item)) return
          const span = document.createElement('span')
          span.textContent = item.str
          const tx = pdfjs.Util.transform(viewport.transform, item.transform)
          span.style.left = `${tx[4]}px`
          span.style.top = `${tx[5] - item.height}px`
          span.style.fontSize = `${Math.hypot(tx[2], tx[3])}px`
          textLayer.appendChild(span)
        })
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Could not render PDF')
      }
    })()
    return () => {
      cancelled = true
    }
  }, [bytes, page, zoom])

  if (error) {
    return (
      <div className="fallback-card">
        <h2>PDF could not be rendered</h2>
        <p>{error}</p>
        <button type="button" onClick={() => void extractEditableCopy()}>
          Extract to Editable Document
        </button>
      </div>
    )
  }

  return (
    <div className="pdf-reader">
      <div className="pdf-toolbar">
        <button type="button" onClick={() => patchTab({ page: Math.max(0, (activeTab?.page || 0) - 1) })}>
          Prev
        </button>
        <label>
          Page
          <input
            type="number"
            min={1}
            max={pageCount || 1}
            value={page}
            onChange={(e) => patchTab({ page: Math.max(0, Number(e.target.value) - 1) })}
          />
          / {pageCount || '—'}
        </label>
        <button type="button" onClick={() => patchTab({ page: Math.min((pageCount || 1) - 1, (activeTab?.page || 0) + 1) })}>
          Next
        </button>
        <button type="button" className="primary" onClick={() => void extractEditableCopy()}>
          Extract to Editable Document
        </button>
      </div>
      <p className="honest-banner">PDF pages stay as original vectors. Editing happens on an extracted copy.</p>
      <div className="pdf-stage">
        <canvas ref={canvasRef} />
        <div className="pdf-text-layer" ref={textRef} />
      </div>
    </div>
  )
}
