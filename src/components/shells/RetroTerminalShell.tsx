import { useEffect, useMemo, useState } from 'react'
import { DocumentViewport } from '../editor/DocumentViewport'
import { THEME_META, type ThemeId } from '../../types'
import { computeStats, contentPlainText, fuzzyScore } from '../../lib/stats'
import { useApp } from '../../store/AppContext'

const COMMANDS = [':help', ':theme', ':mode', ':open', ':new', ':find', ':export', ':color', ':crt']

export function RetroTerminalShell() {
  const app = useApp()
  const { state, activeMeta, activeContent, activeTab, setUi, setMode, setTheme, setSettings } = app
  const [line, setLine] = useState('')
  const [help, setHelp] = useState(false)
  const stats = computeStats(contentPlainText(activeContent || undefined))
  const progress = Math.round((activeTab?.progress || 0) * 100)

  const hints = useMemo(() => COMMANDS.filter((c) => c.startsWith(line.split(' ')[0] || ':')), [line])
  useEffect(() => {
    if (!help) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setHelp(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [help])

  const run = (raw: string) => {
    const input = raw.trim()
    const [cmd, ...rest] = input.split(/\s+/)
    const arg = rest.join(' ')
    if (cmd === ':help') setHelp(true)
    else if (cmd === ':theme') {
      const map: Record<string, ThemeId> = { minimal: 'minimal', max: 'max', eink: 'eink', kindle: 'kindle', glass: 'glass', term: 'term' }
      if (map[arg]) setTheme(map[arg])
      else app.toast('Use :theme minimal|max|eink|kindle|glass|term', 'warn')
    } else if (cmd === ':mode') {
      if (arg === 'read' || arg === 'edit') setMode(arg)
    } else if (cmd === ':open') {
      const hit = [...state.documents]
        .map((d) => ({ d, s: fuzzyScore(arg, d.name) }))
        .sort((a, b) => b.s - a.s)[0]
      if (hit?.s) app.openDocument(hit.d.id)
      else app.toast('No matching file', 'warn')
    } else if (cmd === ':new') {
      const name = arg || 'untitled.txt'
      const kind = name.endsWith('.md') ? 'md' : name.endsWith('.csv') ? 'csv' : 'txt'
      void app.createNew(kind, name)
    } else if (cmd === ':find') {
      setUi({ find: { ...state.ui.find, open: true, query: arg } })
    } else if (cmd === ':export') setUi({ exportOpen: true })
    else if (cmd === ':color') {
      if (arg === 'green' || arg === 'amber' || arg === 'cyan') setSettings({ termColor: arg })
    } else if (cmd === ':crt') setSettings({ termCrt: !state.settings.termCrt })
    else app.toast(`Unknown command ${cmd}. Try :help`, 'warn')
    setLine('')
  }

  return (
    <div className={`shell shell-term term-${state.settings.termColor} ${state.settings.termCrt ? 'crt' : ''}`}>
      {state.settings.termCrt && <div className="crt-scanlines" />}
      <header className="term-top">
        <span>[ FOLIOSHELL v1.0 ]</span>
        <span>| BUF: {activeMeta?.name || 'none'}</span>
        <span>| {activeMeta?.encoding || 'UTF-8'}</span>
        <span>| THEME: TERM</span>
        <button type="button" onClick={() => setUi({ libraryOpen: true })}>[LIB]</button>
        <button type="button" onClick={() => setMode(state.mode === 'read' ? 'edit' : 'read')}>[READ/EDIT]</button>
        <button type="button" onClick={() => setUi({ commandOpen: true })}>[PALETTE]</button>
        <button type="button" onClick={() => setSettings({ termCrt: !state.settings.termCrt })}>
          [SCAN:{state.settings.termCrt ? 'ON' : 'OFF'}]
        </button>
        <button type="button" onClick={() => setUi({ themeOpen: true })}>[THEME]</button>
      </header>
      <main className="term-frame">
        <div className="term-box-label">┌─ BUFFER ─────────────────────────────────────────────────────────────┐</div>
        <DocumentViewport />
        <div className="term-box-label">└──────────────────────────────────────────────────────────────────────┘</div>
      </main>
      <footer className="term-status">
        [MODE: {state.mode.toUpperCase()}] {activeMeta?.name || '—'} {activeMeta?.family || ''} W:{stats.words} B:{stats.chars} {progress}% [{state.saveState.toUpperCase()}]
      </footer>
      <form
        className="term-cmd"
        onSubmit={(e) => {
          e.preventDefault()
          run(line)
        }}
      >
        <span>&gt;</span>
        <input
          value={line}
          onChange={(e) => setLine(e.target.value)}
          placeholder="type :help"
          autoCapitalize="off"
          autoCorrect="off"
        />
        <span className="term-caret">█</span>
      </form>
      {line.startsWith(':') && (
        <div className="term-hints">{hints.join('  ')}</div>
      )}
      <nav className="term-mobile">
        <button type="button" onClick={() => setUi({ libraryOpen: true })}>[LIB]</button>
        <button type="button" onClick={() => setMode(state.mode === 'read' ? 'edit' : 'read')}>[MODE]</button>
        <button type="button" onClick={() => setUi({ commandOpen: true })}>[CMD]</button>
        <button type="button" onClick={() => setUi({ themeOpen: true })}>[THEME]</button>
      </nav>
      {help && (
        <div className="modal-backdrop" onClick={() => setHelp(false)}>
          <pre className="term-help" onClick={(e) => e.stopPropagation()}>
{`┌─ HELP ─────────────────────────┐
│ :help                          │
│ :theme minimal|max|eink|...    │
│ :mode read|edit                │
│ :open <name>                   │
│ :new <filename.ext>            │
│ :find <query>                  │
│ :export                        │
│ :color green|amber|cyan        │
│ :crt                           │
└────────────────────────────────┘`}
            <div className="muted">{THEME_META.term.blurb}</div>
            <button type="button" onClick={() => setHelp(false)}>Close</button>
          </pre>
        </div>
      )}
    </div>
  )
}
