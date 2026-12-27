import { useEffect } from 'react'
import { DocumentViewport } from '../editor/DocumentViewport'
import { useApp } from '../../store/AppContext'

export function KindlePaperShell() {
  const { state, activeMeta, activeTab, setUi, setMode, setSettings } = useApp()
  const progress = Math.round((activeTab?.progress || 0) * 100)

  useEffect(() => {
    if (!state.settings.kindleHintSeen) {
      const t = window.setTimeout(() => setSettings({ kindleHintSeen: true }), 6000)
      return () => window.clearTimeout(t)
    }
  }, [state.settings.kindleHintSeen, setSettings])

  return (
    <div className={`shell shell-kindle paper-${state.settings.paperTone}`}>
      <div className="kindle-grain" />
      <header className="kindle-top">
        <span>{activeMeta?.name || 'FolioShell'}</span>
      </header>
      <main className="kindle-main">
        <DocumentViewport />
      </main>
      {state.mode === 'edit' && (
        <div className="kindle-editbar">
          <button type="button" onClick={() => setUi({ libraryOpen: true })}>Library</button>
          <button type="button" onClick={() => setMode('read')}>Read</button>
          <button type="button" onClick={() => setUi({ typeOpen: true })}>Aa</button>
          <button type="button" onClick={() => setUi({ commandOpen: true })}>Command</button>
        </div>
      )}
      {state.ui.moreOpen && state.mode === 'read' && (
        <div className="kindle-overlay" onClick={() => setUi({ moreOpen: false })}>
          <div className="kindle-bar" onClick={(e) => e.stopPropagation()}>
            <button type="button" onClick={() => setUi({ libraryOpen: true, moreOpen: false })}>Library</button>
            <button type="button" onClick={() => setUi({ typeOpen: true })}>Aa</button>
            <button type="button" onClick={() => setMode(state.mode === 'read' ? 'edit' : 'read')}>
              {state.mode === 'read' ? 'Edit' : 'Read'}
            </button>
            <button type="button" onClick={() => setUi({ find: { ...state.ui.find, open: true } })}>Search</button>
            <button type="button" onClick={() => setUi({ outlineOpen: true })}>Outline</button>
            <button type="button" onClick={() => setUi({ themeOpen: true })}>Theme</button>
            <button type="button" onClick={() => setUi({ commandOpen: true })}>Command</button>
            <button type="button" onClick={() => setUi({ exportOpen: true })}>Export</button>
            <button type="button" onClick={() => setUi({ statsOpen: true })}>Stats</button>
          </div>
        </div>
      )}
      {state.mode === 'edit' && (
        <footer className="kindle-mini-footer">
          <span>{progress}%</span>
          <span>{state.saveState}</span>
        </footer>
      )}
    </div>
  )
}
