import { DocumentViewport } from '../editor/DocumentViewport'
import { FileLibrary } from '../shared/FileLibrary'
import { FilePickerButton } from '../shared/DropOverlay'
import { OutlinePanel } from '../shared/SideWidgets'
import { useApp } from '../../store/AppContext'

export function GlassmorphicShell() {
  const { state, activeMeta, setUi, setMode } = useApp()
  return (
    <div className={`shell shell-glass glass-${state.settings.glassPreset}`}>
      <header className="glass-top">
        <div className="glass-title">{activeMeta?.name || 'FolioShell'} · {state.saveState}</div>
        <div className="mode-toggle">
          <button type="button" className={state.mode === 'read' ? 'active' : ''} onClick={() => setMode('read')}>Read</button>
          <button type="button" className={state.mode === 'edit' ? 'active' : ''} onClick={() => setMode('edit')}>Edit</button>
        </div>
        <button type="button" className="glass-orb" onClick={() => setUi({ themeOpen: true })}>
          Theme
        </button>
        <button type="button" onClick={() => setUi({ find: { ...state.ui.find, open: true } })}>Search</button>
        <button type="button" onClick={() => setUi({ commandOpen: true })}>Command</button>
      </header>
      <div className="glass-body">
        <aside className={`glass-drawer ${state.ui.leftDockOpen ? '' : 'collapsed'}`}>
          <div className="glass-drawer-tabs">
            <button type="button" onClick={() => setUi({ leftDockOpen: true, outlineOpen: false })}>Files</button>
            <button type="button" onClick={() => setUi({ outlineOpen: true })}>Outline</button>
            <button type="button" onClick={() => setUi({ leftDockOpen: !state.ui.leftDockOpen })}>
              {state.ui.leftDockOpen ? 'Hide' : 'Show'}
            </button>
          </div>
          {state.ui.leftDockOpen && (state.ui.outlineOpen ? <OutlinePanel /> : <FileLibrary embedded />)}
        </aside>
        <main className="glass-sheet">
          <DocumentViewport />
        </main>
      </div>
      <nav className="glass-dock">
        <button type="button" onClick={() => setUi({ newOpen: true })}>New</button>
        <FilePickerButton />
        <button type="button" onClick={() => setUi({ typeOpen: true })}>Aa</button>
        <button type="button" onClick={() => setUi({ statsOpen: true })}>Stats</button>
        <button type="button" onClick={() => setUi({ commandOpen: true })}>Palette</button>
        <button type="button" onClick={() => setUi({ exportOpen: true })}>Export</button>
        <button type="button" onClick={() => setUi({ libraryOpen: true })}>Library</button>
      </nav>
    </div>
  )
}
