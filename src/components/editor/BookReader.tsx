import { useApp } from '../../store/AppContext'
import { sanitizeHtml } from '../../lib/sanitize'
import type { ChapterData } from '../../types'

export function BookReader({
  chapters,
  title,
  author,
  cover,
}: {
  chapters: ChapterData[]
  title?: string
  author?: string
  cover?: string
}) {
  const { activeTab, patchTab, extractEditableCopy } = useApp()
  const index = Math.min(activeTab?.chapterIndex || 0, Math.max(0, chapters.length - 1))
  const chapter = chapters[index]
  const progress = chapters.length ? Math.round(((index + 1) / chapters.length) * 100) : 0

  return (
    <div className="book-reader">
      <header className="book-meta">
        {cover && <img src={cover} alt="" className="book-cover" />}
        <div>
          <h1>{title || 'Untitled book'}</h1>
          {author && <p>{author}</p>}
          <p>{progress}% through spine</p>
        </div>
        <button type="button" onClick={() => void extractEditableCopy()}>
          Extract Chapter to Editable Doc
        </button>
      </header>
      <label className="chapter-select">
        Chapter
        <select value={index} onChange={(e) => patchTab({ chapterIndex: Number(e.target.value) })}>
          {chapters.map((c, i) => (
            <option key={c.id} value={i}>
              {c.title}
            </option>
          ))}
        </select>
      </label>
      <article className="prose-body" dangerouslySetInnerHTML={{ __html: sanitizeHtml(chapter?.html || '') }} />
      <div className="slide-nav">
        <button type="button" onClick={() => patchTab({ chapterIndex: Math.max(0, index - 1) })}>
          Previous chapter
        </button>
        <button type="button" onClick={() => patchTab({ chapterIndex: Math.min(chapters.length - 1, index + 1) })}>
          Next chapter
        </button>
      </div>
    </div>
  )
}
