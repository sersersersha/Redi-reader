import type { SlideData } from '../../types'
import { useApp } from '../../store/AppContext'

export function SlideCards({ slides, editable }: { slides: SlideData[]; editable: boolean }) {
  const { activeTab, patchTab, updateSlides, extractEditableCopy } = useApp()
  const index = Math.min(activeTab?.slideIndex || 0, Math.max(0, slides.length - 1))
  const slide = slides[index]
  if (!slide) return <div className="fallback-card">No slides found in this presentation.</div>

  const patch = (partial: Partial<SlideData>) => {
    updateSlides(slides.map((s, i) => (i === index ? { ...s, ...partial } : s)))
  }

  return (
    <div className="slides-wrap">
      <div className="slide-card">
        {editable ? (
          <input className="slide-title" value={slide.title} onChange={(e) => patch({ title: e.target.value })} />
        ) : (
          <h2>{slide.title}</h2>
        )}
        {editable ? (
          <textarea
            value={slide.bullets.join('\n')}
            onChange={(e) => patch({ bullets: e.target.value.split('\n') })}
            rows={8}
          />
        ) : (
          <ul>
            {slide.bullets.map((b, i) => (
              <li key={i}>{b}</li>
            ))}
          </ul>
        )}
        <div className="slide-notes">
          <strong>Speaker notes</strong>
          {editable ? (
            <textarea value={slide.notes} onChange={(e) => patch({ notes: e.target.value })} rows={4} />
          ) : (
            <p>{slide.notes || 'No notes on this slide.'}</p>
          )}
        </div>
      </div>
      <div className="slide-nav">
        <button type="button" onClick={() => patchTab({ slideIndex: Math.max(0, index - 1) })}>
          Previous
        </button>
        <span>
          {index + 1} / {slides.length}
        </span>
        <button type="button" onClick={() => patchTab({ slideIndex: Math.min(slides.length - 1, index + 1) })}>
          Next
        </button>
        <button type="button" onClick={() => void extractEditableCopy()}>
          Extract outline copy
        </button>
      </div>
      <div className="slide-strip">
        {slides.map((s, i) => (
          <button key={i} type="button" className={i === index ? 'active' : ''} onClick={() => patchTab({ slideIndex: i })}>
            {i + 1}. {s.title || 'Slide'}
          </button>
        ))}
      </div>
    </div>
  )
}
