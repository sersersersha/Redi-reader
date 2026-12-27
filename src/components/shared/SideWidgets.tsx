import { computeStats, contentPlainText, extractOutline } from '../../lib/stats'
import { formatBytes } from '../../lib/ids'
import { useApp } from '../../store/AppContext'

export function OutlinePanel() {
  const { activeMeta, activeContent } = useApp()
  const items = extractOutline(activeContent?.text || '', activeContent?.html)
  return (
    <section className="widget">
      <h3>Outline</h3>
      {!items.length && <p>No headings found.</p>}
      <ul className="outline-list">
        {items.map((item) => (
          <li key={item.id} style={{ paddingLeft: (item.level - 1) * 10 }}>
            <button
              type="button"
              onClick={() => {
                const el = [...document.querySelectorAll('.prose-body h1, .prose-body h2, .prose-body h3, .prose-body h4')].find(
                  (n) => (n.textContent || '').trim() === item.text,
                )
                el?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              }}
            >
              {item.text}
            </button>
          </li>
        ))}
      </ul>
      {activeMeta && <p className="muted">{activeMeta.name}</p>}
    </section>
  )
}

export function StatsPanel() {
  const { activeContent } = useApp()
  const stats = computeStats(contentPlainText(activeContent || undefined))
  return (
    <section className="widget">
      <h3>Stats</h3>
      <dl className="stats-grid">
        <div><dt>Words</dt><dd>{stats.words}</dd></div>
        <div><dt>Characters</dt><dd>{stats.chars}</dd></div>
        <div><dt>Paragraphs</dt><dd>{stats.paragraphs}</dd></div>
        <div><dt>Lines</dt><dd>{stats.lines}</dd></div>
        <div><dt>Reading</dt><dd>{stats.readingMin} min</dd></div>
        <div><dt>Speaking</dt><dd>{stats.speakingMin} min</dd></div>
      </dl>
    </section>
  )
}

export function MetaPanel() {
  const { activeMeta } = useApp()
  if (!activeMeta) return null
  return (
    <section className="widget">
      <h3>Metadata</h3>
      <dl className="stats-grid">
        <div><dt>Format</dt><dd>{activeMeta.family}</dd></div>
        <div><dt>Encoding</dt><dd>{activeMeta.encoding}</dd></div>
        <div><dt>Size</dt><dd>{formatBytes(activeMeta.size)}</dd></div>
        <div><dt>MIME</dt><dd>{activeMeta.mime}</dd></div>
      </dl>
    </section>
  )
}

export function Scratchpad() {
  const { state, setUi } = useApp()
  return (
    <section className="widget">
      <h3>Scratchpad</h3>
      <textarea
        value={state.ui.scratchpad}
        onChange={(e) => setUi({ scratchpad: e.target.value })}
        rows={6}
        placeholder="Quick notes stay on this device"
      />
    </section>
  )
}

export function OverlaySheets() {
  const { state, setUi } = useApp()
  return (
    <>
      {state.ui.outlineOpen && (
        <div className="drawer-backdrop" onClick={() => setUi({ outlineOpen: false })}>
          <aside className="drawer" onClick={(e) => e.stopPropagation()}>
            <OutlinePanel />
            <button type="button" onClick={() => setUi({ outlineOpen: false })}>Close</button>
          </aside>
        </div>
      )}
      {state.ui.statsOpen && (
        <div className="drawer-backdrop" onClick={() => setUi({ statsOpen: false })}>
          <aside className="drawer" onClick={(e) => e.stopPropagation()}>
            <StatsPanel />
            <MetaPanel />
            <button type="button" onClick={() => setUi({ statsOpen: false })}>Close</button>
          </aside>
        </div>
      )}
      {state.ui.tabsOpen && <TabSwitcher />}
    </>
  )
}

export function TabSwitcher() {
  const { state, openDocument, closeTab, setUi } = useApp()
  if (!state.ui.tabsOpen) return null
  return (
    <div className="drawer-backdrop" onClick={() => setUi({ tabsOpen: false })}>
      <aside className="drawer" onClick={(e) => e.stopPropagation()}>
        <h2>Open tabs</h2>
        <ul className="library-list">
          {state.tabs.map((tab) => {
            const doc = state.documents.find((d) => d.id === tab.docId)
            if (!doc) return null
            return (
              <li key={tab.docId}>
                <button type="button" onClick={() => openDocument(tab.docId)}>
                  {tab.dirty ? '• ' : ''}{doc.name}
                </button>
                <button type="button" onClick={() => closeTab(tab.docId)}>Close</button>
              </li>
            )
          })}
        </ul>
      </aside>
    </div>
  )
}

export function ModeToggle() {
  const { state, setMode } = useApp()
  return (
    <div className="mode-toggle">
      <button type="button" className={state.mode === 'read' ? 'active' : ''} onClick={() => setMode('read')}>Read</button>
      <button type="button" className={state.mode === 'edit' ? 'active' : ''} onClick={() => setMode('edit')}>Edit</button>
      <button type="button" className={state.mode === 'split' ? 'active' : ''} onClick={() => setMode('split')}>Split</button>
    </div>
  )
}
