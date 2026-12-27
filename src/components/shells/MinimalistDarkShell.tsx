import { DocumentViewport } from '../editor/DocumentViewport'
import { ModeToggle } from '../shared/SideWidgets'
import { useApp } from '../../store/AppContext'

export function MinimalistDarkShell() {
  const { state, activeMeta, setUi, setMode } = useApp()
  return (
    <div className="shell shell-minimal">
      <header className="min-top">
        <span className="crumb">{activeMeta?.name || 'FolioShell'}</span>
        {activeMeta && <span className="pill">{activeMeta.family}</span>}
        <button type="button" className="pill" onClick={() => setMode(state.mode === 'read' ? 'edit' : 'read')}>
          {state.mode === 'read' ? 'Read' : 'Edit'}
        </button>
        <button type="button" className="ghost" onClick={() => setUi({ tabsOpen: true })}>
          Tabs
        </button>
        <span className="save-chip">{state.saveState}</span>
      </header>
      <main className="min-main">
        <DocumentViewport />
      </main>
      <nav className="min-dock" aria-label="Primary">
        <button type="button" onClick={() => setUi({ libraryOpen: true })}>Library</button>
        <button type="button" onClick={() => setMode(state.mode === 'read' ? 'edit' : 'read')}>
          {state.mode === 'read' ? 'Edit' : 'Read'}
        </button>
        <button type="button" onClick={() => setUi({ commandOpen: true })}>Command</button>
        <button type="button" onClick={() => setUi({ themeOpen: true })}>Theme</button>
        <button type="button" onClick={() => setUi({ moreOpen: !state.ui.moreOpen, statsOpen: false })}>More</button>
      </nav>
      {state.ui.moreOpen && (
        <div className="min-more">
          <ModeToggle />
          <button type="button" onClick={() => setUi({ exportOpen: true, moreOpen: false })}>Export</button>
          <button type="button" onClick={() => setUi({ statsOpen: true, moreOpen: false })}>Stats</button>
          <button type="button" onClick={() => setUi({ outlineOpen: true, moreOpen: false })}>Outline</button>
          <button type="button" onClick={() => setUi({ find: { ...state.ui.find, open: true }, moreOpen: false })}>Find</button>
          <button type="button" onClick={() => setUi({ typeOpen: true, moreOpen: false })}>Typography</button>
          <button type="button" onClick={() => setUi({ newOpen: true, moreOpen: false })}>New</button>
        </div>
      )}
    </div>
  )
}
