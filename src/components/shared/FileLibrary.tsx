import { useMemo, useState } from 'react'
import type { LibraryCategory, LibrarySort } from '../../types'
import { categoryOf } from '../../parsers/detect'
import { formatBytes } from '../../lib/ids'
import { contentPlainText } from '../../lib/stats'
import { useApp } from '../../store/AppContext'
import { backupLibrary } from '../../exporters'
import { FilePickerButton } from './DropOverlay'

const CATS: { id: LibraryCategory; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'docs', label: 'Docs' },
  { id: 'text', label: 'Text/Code' },
  { id: 'data', label: 'Data/Sheets' },
  { id: 'books', label: 'PDF/Books' },
  { id: 'slides', label: 'Slides' },
  { id: 'other', label: 'Other' },
]

export function FileLibrary({ embedded = false }: { embedded?: boolean }) {
  const { state, openDocument, togglePin, renameDocument, duplicateDocument, deleteDocument, setUi, restoreBackup, createNew } = useApp()
  const [q, setQ] = useState('')
  const [cat, setCat] = useState<LibraryCategory>('all')
  const [sort, setSort] = useState<LibrarySort>('recent')
  const [renaming, setRenaming] = useState<string | null>(null)
  const [draft, setDraft] = useState('')

  const items = useMemo(() => {
    const query = q.trim().toLowerCase()
    let list = state.documents.filter((d) => {
      if (cat !== 'all' && categoryOf(d.family) !== cat) return false
      if (!query) return true
      const snippet = contentPlainText(state.contents[d.id]).slice(0, 400).toLowerCase()
      return d.name.toLowerCase().includes(query) || snippet.includes(query)
    })
    list = [...list].sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1
      if (sort === 'name') return a.name.localeCompare(b.name)
      if (sort === 'size') return b.size - a.size
      if (sort === 'type') return a.family.localeCompare(b.family)
      return b.updatedAt - a.updatedAt
    })
    return list
  }, [state.documents, state.contents, q, cat, sort])

  const body = (
    <div className="library-panel">
      <div className="library-head">
        <h2>Library</h2>
        {!embedded && (
          <button type="button" onClick={() => setUi({ libraryOpen: false })}>
            Close
          </button>
        )}
      </div>
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search filename or content" />
      <div className="chip-row">
        {CATS.map((c) => (
          <button key={c.id} type="button" className={cat === c.id ? 'active' : ''} onClick={() => setCat(c.id)}>
            {c.label}
          </button>
        ))}
      </div>
      <div className="library-actions">
        <select value={sort} onChange={(e) => setSort(e.target.value as LibrarySort)}>
          <option value="recent">Recent</option>
          <option value="name">Name</option>
          <option value="size">Size</option>
          <option value="type">Type</option>
        </select>
        <FilePickerButton />
        <button type="button" onClick={() => setUi({ newOpen: true })}>New</button>
        <button type="button" onClick={() => void createNew('md')}>Markdown</button>
      </div>
      <ul className="library-list">
        {items.map((doc) => (
          <li key={doc.id} className={doc.id === state.activeId ? 'active' : ''}>
            <button type="button" className="lib-open" onClick={() => openDocument(doc.id)}>
              <strong>{doc.pinned ? '★ ' : ''}{doc.name}</strong>
              <span>
                {doc.family} · {formatBytes(doc.size)}
              </span>
            </button>
            <div className="lib-row-actions">
              <button type="button" onClick={() => void togglePin(doc.id)}>{doc.pinned ? 'Unpin' : 'Pin'}</button>
              <button
                type="button"
                onClick={() => {
                  setRenaming(doc.id)
                  setDraft(doc.name)
                }}
              >
                Rename
              </button>
              <button type="button" onClick={() => void duplicateDocument(doc.id)}>Duplicate</button>
              <button type="button" onClick={() => setUi({ confirmDeleteId: doc.id })}>Delete</button>
            </div>
            {renaming === doc.id && (
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  void renameDocument(doc.id, draft.trim() || doc.name)
                  setRenaming(null)
                }}
              >
                <input value={draft} onChange={(e) => setDraft(e.target.value)} />
                <button type="submit">Save</button>
              </form>
            )}
            {state.ui.confirmDeleteId === doc.id && (
              <div className="confirm-inline">
                Delete {doc.name}?
                <button type="button" onClick={() => void deleteDocument(doc.id)}>Yes, delete</button>
                <button type="button" onClick={() => setUi({ confirmDeleteId: null })}>Cancel</button>
              </div>
            )}
          </li>
        ))}
      </ul>
      <div className="library-backup">
        <button type="button" onClick={() => backupLibrary(state.documents, state.contents)}>Backup library</button>
        <label className="file-picker">
          Import backup
          <input
            type="file"
            accept="application/json,.json"
            hidden
            onChange={async (e) => {
              const file = e.target.files?.[0]
              if (!file) return
              try {
                await restoreBackup(await file.text())
              } catch (err) {
                /* toast handled upstream if parse throws */
                console.warn(err)
              }
              e.target.value = ''
            }}
          />
        </label>
      </div>
    </div>
  )

  if (embedded) return body
  if (!state.ui.libraryOpen) return null
  return (
    <div className="drawer-backdrop" onClick={() => setUi({ libraryOpen: false })}>
      <aside className="drawer" onClick={(e) => e.stopPropagation()}>
        {body}
      </aside>
    </div>
  )
}
