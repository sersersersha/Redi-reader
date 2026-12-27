import { useEffect, useMemo, useRef, useState } from 'react'
import { useApp } from '../../store/AppContext'

export function PaginatedReader({
  html,
  variant,
}: {
  html: string
  variant: 'eink' | 'kindle'
}) {
  const { state, activeTab, patchTab, setUi } = useApp()
  const scroller = useRef<HTMLDivElement>(null)
  const inner = useRef<HTMLDivElement>(null)
  const [pages, setPages] = useState(1)
  const [pageHeight, setPageHeight] = useState(1)
  const page = activeTab?.page || 0

  const measure = () => {
    const box = scroller.current
    const content = inner.current
    if (!box || !content) return
    const h = box.clientHeight
    const total = content.scrollHeight
    setPageHeight(h)
    setPages(Math.max(1, Math.ceil(total / Math.max(1, h))))
  }

  useEffect(() => {
    measure()
    const ro = new ResizeObserver(measure)
    if (scroller.current) ro.observe(scroller.current)
    if (inner.current) ro.observe(inner.current)
    return () => ro.disconnect()
  }, [html, state.settings.fontSize, state.settings.lineHeight, state.settings.margin])

  useEffect(() => {
    if (page > pages - 1) patchTab({ page: Math.max(0, pages - 1) })
  }, [page, pages, patchTab])

  const go = (next: number) => {
    const clamped = Math.min(pages - 1, Math.max(0, next))
    patchTab({ page: clamped, progress: pages <= 1 ? 1 : clamped / (pages - 1) })
    if (variant === 'eink' && state.settings.einkFlash) {
      document.documentElement.classList.add('eink-flash')
      window.setTimeout(() => document.documentElement.classList.remove('eink-flash'), 40)
    }
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'PageDown') go(page + 1)
      if (e.key === 'ArrowLeft' || e.key === 'PageUp') go(page - 1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const progress = pages <= 1 ? 100 : Math.round((page / (pages - 1)) * 100)
  const remaining = Math.max(0, pages - page - 1)

  const tap = (e: React.MouseEvent<HTMLDivElement>) => {
    if (variant !== 'kindle') return
    const rect = e.currentTarget.getBoundingClientRect()
    const x = (e.clientX - rect.left) / rect.width
    if (x < 0.25) go(page - 1)
    else if (x > 0.75) go(page + 1)
    else setUi({ moreOpen: !state.ui.moreOpen })
  }

  const marginClass = useMemo(() => `margin-${state.settings.margin}`, [state.settings.margin])

  return (
    <div className={`paginated-reader ${variant} ${marginClass}`} onClick={tap}>
      {variant === 'kindle' && !state.settings.kindleHintSeen && (
        <button
          type="button"
          className="kindle-hint"
          onClick={(e) => {
            e.stopPropagation()
            setUi({ moreOpen: true })
          }}
        >
          Tap center for menu
        </button>
      )}
      <div className="paginated-window" ref={scroller}>
        <div
          className="paginated-inner prose-body"
          ref={inner}
          style={{ transform: `translateY(-${page * pageHeight}px)` }}
          dangerouslySetInnerHTML={{ __html: html }}
        />
      </div>
      {variant === 'eink' ? (
        <div className="eink-pager">
          <button type="button" onClick={() => go(page - 1)} disabled={page <= 0}>
            [ &lt; PREV ]
          </button>
          <span>
            Page {page + 1} / {pages}
          </span>
          <button type="button" onClick={() => go(page + 1)} disabled={page >= pages - 1}>
            [ NEXT &gt; ]
          </button>
        </div>
      ) : (
        <footer className="kindle-footer">
          <span>{progress}%</span>
          <span>{remaining} pages left · {state.saveState}</span>
          <span>
            {page + 1} / {pages}
          </span>
        </footer>
      )}
    </div>
  )
}
