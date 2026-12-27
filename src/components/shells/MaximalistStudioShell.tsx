import { DocumentViewport } from '../editor/DocumentViewport'
import { FormatToolbar } from '../editor/RichEditor'
import { FileLibrary } from '../shared/FileLibrary'
import { FilePickerButton } from '../shared/DropOverlay'
import { ModeToggle, MetaPanel, OutlinePanel, Scratchpad, StatsPanel } from '../shared/SideWidgets'
import { THEME_META } from '../../types'
import { computeStats, contentPlainText } from '../../lib/stats'
import { useApp } from '../../store/AppContext'

export function MaximalistStudioShell() {
  const { state, activeMeta, activeContent, activeTab, setUi, setMode, undo, redo, closeTab, openDocument } = useApp()
  const stats = computeStats(contentPlainText(activeContent || undefined))
  const mobile = state.ui.mobilePane

  return (
    <div className="shell shell-max">
      <header className="max-ribbon">
        <div className="ribbon-group">
          <button type="button" onClick={() => setUi({ newOpen: true })}>New</button>
          <FilePickerButton />
          <button type="button" onClick={() => setUi({ exportOpen: true })}>Export</button>
        </div>
        <div className="ribbon-group">
          <button type="button" onClick={undo}>Undo</button>
          <button type="button" onClick={redo}>Redo</button>
        </div>
        <ModeToggle />
        {state.mode !== 'read' && <FormatToolbar />}
        <div className="ribbon-group">
          <button type="button" onClick={() => setUi({ find: { ...state.ui.find, open: true } })}>Find</button>
          <button type="button" onClick={() => setUi({ commandOpen: true })}>Command</button>
          <button type="button" className="theme-pill" onClick={() => setUi({ themeOpen: true })}>
            {THEME_META[state.settings.theme].name}
          </button>
        </div>
      </header>
      <div className="max-tabs">
        {state.tabs.map((tab) => {
          const doc = state.documents.find((d) => d.id === tab.docId)
          if (!doc) return null
          return (
            <button
              key={tab.docId}
              type="button"
              className={tab.docId === state.activeId ? 'active' : ''}
              onClick={() => openDocument(tab.docId)}
            >
              {tab.dirty ? '• ' : ''}{doc.name}
              <span
                onClick={(e) => {
                  e.stopPropagation()
                  closeTab(tab.docId)
                }}
              >
                ×
              </span>
            </button>
          )
        })}
      </div>
      <div className="max-body">
        <aside className={`max-left ${state.ui.leftDockOpen ? '' : 'collapsed'} ${mobile === 'files' ? 'mobile-show' : ''}`}>
          <button type="button" className="dock-toggle" onClick={() => setUi({ leftDockOpen: !state.ui.leftDockOpen })}>
            {state.ui.leftDockOpen ? 'Hide files' : 'Files'}
          </button>
          {state.ui.leftDockOpen && <FileLibrary embedded />}
        </aside>
        <main className={`max-center ${mobile === 'document' ? 'mobile-show' : ''}`}>
          <DocumentViewport />
        </main>
        <aside className={`max-right ${state.ui.rightDockOpen ? '' : 'collapsed'} ${mobile === 'inspector' ? 'mobile-show' : ''}`}>
          <button type="button" className="dock-toggle" onClick={() => setUi({ rightDockOpen: !state.ui.rightDockOpen })}>
            {state.ui.rightDockOpen ? 'Hide inspector' : 'Inspector'}
          </button>
          {state.ui.rightDockOpen && (
            <>
              <OutlinePanel />
              <StatsPanel />
              <MetaPanel />
              <Scratchpad />
            </>
          )}
        </aside>
      </div>
      <footer className="max-status">
        <span>{activeMeta?.family || 'none'}</span>
        <span>{activeMeta?.encoding || 'UTF-8'}</span>
        <span>Ln {Math.max(1, (activeContent?.text.slice(0, activeTab?.cursor || 0).split('\n').length) || 1)}</span>
        <span>{stats.words} words</span>
        <span>{state.saveState}</span>
        <span>{state.settings.zoom}%</span>
        <span>{THEME_META[state.settings.theme].name}</span>
        <button type="button" onClick={() => setMode(state.mode === 'read' ? 'edit' : 'read')}>Mode</button>
      </footer>
      <nav className="max-mobile-nav">
        <button type="button" className={mobile === 'files' ? 'active' : ''} onClick={() => setUi({ mobilePane: 'files' })}>Files</button>
        <button type="button" className={mobile === 'document' ? 'active' : ''} onClick={() => setUi({ mobilePane: 'document' })}>Document</button>
        <button type="button" className={mobile === 'inspector' ? 'active' : ''} onClick={() => setUi({ mobilePane: 'inspector' })}>Inspector</button>
      </nav>
    </div>
  )
}
