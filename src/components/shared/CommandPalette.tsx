import { useEffect, useMemo, useState } from 'react'
import { THEME_META, THEME_ORDER } from '../../types'
import { fuzzyScore } from '../../lib/stats'
import { useApp } from '../../store/AppContext'

interface Cmd {
  id: string
  label: string
  hint?: string
  run: () => void
}

export function CommandPalette() {
  const app = useApp()
  const { state, setUi } = app
  const [q, setQ] = useState('')
  useEffect(() => {
    if (state.ui.commandOpen) setQ('')
  }, [state.ui.commandOpen])

  const commands = useMemo<Cmd[]>(() => {
    const list: Cmd[] = [
      { id: 'lib', label: 'Open file library', run: () => setUi({ libraryOpen: true, commandOpen: false }) },
      { id: 'new', label: 'Create a new file', run: () => setUi({ newOpen: true, commandOpen: false }) },
      { id: 'import', label: 'Import a file', run: () => { setUi({ commandOpen: false }); document.getElementById('folio-hidden-import')?.click() } },
      { id: 'read', label: 'Switch to Read mode', run: () => { app.setMode('read'); setUi({ commandOpen: false }) } },
      { id: 'edit', label: 'Switch to Edit mode', run: () => { app.setMode('edit'); setUi({ commandOpen: false }) } },
      { id: 'split', label: 'Switch to Split view', run: () => { app.setMode('split'); setUi({ commandOpen: false }) } },
      { id: 'find', label: 'Find and replace', run: () => setUi({ commandOpen: false, find: { ...state.ui.find, open: true } }) },
      { id: 'export', label: 'Export or convert', run: () => setUi({ exportOpen: true, commandOpen: false }) },
      { id: 'type', label: 'Typography settings', run: () => setUi({ typeOpen: true, commandOpen: false }) },
      { id: 'theme', label: 'Open theme switcher', run: () => setUi({ themeOpen: true, commandOpen: false }) },
      { id: 'outline', label: 'Show outline', run: () => setUi({ outlineOpen: true, commandOpen: false }) },
      { id: 'stats', label: 'Show document stats', run: () => setUi({ statsOpen: true, commandOpen: false }) },
      ...THEME_ORDER.map((id) => ({
        id: `theme-${id}`,
        label: `Theme: ${THEME_META[id].name}`,
        hint: THEME_META[id].command,
        run: () => {
          app.setTheme(id)
          setUi({ commandOpen: false })
        },
      })),
      ...state.documents.map((d) => ({
        id: `doc-${d.id}`,
        label: `Open ${d.name}`,
        hint: d.family,
        run: () => {
          app.openDocument(d.id)
          setUi({ commandOpen: false })
        },
      })),
    ]
    return list
  }, [app, setUi, state.documents, state.ui.find])

  const filtered = commands
    .map((c) => ({ c, score: fuzzyScore(q, `${c.label} ${c.hint || ''}`) }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 20)

  if (!state.ui.commandOpen) {
    return (
      <input
        id="folio-hidden-import"
        type="file"
        accept="*/*"
        multiple
        hidden
        onChange={(e) => {
          if (e.target.files) void app.importFiles(e.target.files)
          e.target.value = ''
        }}
      />
    )
  }

  return (
    <>
      <input
        id="folio-hidden-import"
        type="file"
        accept="*/*"
        multiple
        hidden
        onChange={(e) => {
          if (e.target.files) void app.importFiles(e.target.files)
          e.target.value = ''
        }}
      />
      <div className="modal-backdrop" onClick={() => setUi({ commandOpen: false })}>
        <div className="modal command-modal" onClick={(e) => e.stopPropagation()}>
          <input
            autoFocus
            value={q}
            placeholder="Search actions, files, themes…"
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && filtered[0]) filtered[0].c.run()
            }}
          />
          <ul>
            {filtered.map(({ c }) => (
              <li key={c.id}>
                <button type="button" onClick={c.run}>
                  <span>{c.label}</span>
                  {c.hint && <em>{c.hint}</em>}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </>
  )
}
