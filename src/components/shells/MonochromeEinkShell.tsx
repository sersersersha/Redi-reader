import { DocumentViewport } from '../editor/DocumentViewport'
import { useApp } from '../../store/AppContext'

export function MonochromeEinkShell() {
  const { state, activeMeta, setUi, setMode, setSettings } = useApp()
  return (
    <div className={`shell shell-eink ${state.settings.einkInvert ? 'invert' : ''}`}>
      <header className="eink-top">
        <button type="button" onClick={() => setUi({ libraryOpen: true })}>[LIBRARY]</button>
        <button type="button" onClick={() => setMode(state.mode === 'read' ? 'edit' : 'read')}>
          [MODE: {state.mode === 'read' ? 'READ' : 'EDIT'}]
        </button>
        <button type="button" onClick={() => setSettings({ einkInvert: !state.settings.einkInvert })}>[INVERT]</button>
        <button type="button" onClick={() => setUi({ themeOpen: true })}>[THEME]</button>
        <button type="button" onClick={() => setUi({ moreOpen: !state.ui.moreOpen })}>[MENU]</button>
      </header>
      <div className="eink-title">{activeMeta?.name || 'NO BUFFER'} · {state.saveState.toUpperCase()}</div>
      {state.ui.moreOpen && (
        <div className="eink-menu">
          <button type="button" onClick={() => setUi({ commandOpen: true, moreOpen: false })}>[COMMAND]</button>
          <button type="button" onClick={() => setUi({ find: { ...state.ui.find, open: true }, moreOpen: false })}>[FIND]</button>
          <button type="button" onClick={() => setUi({ exportOpen: true, moreOpen: false })}>[EXPORT]</button>
          <button type="button" onClick={() => setUi({ outlineOpen: true, moreOpen: false })}>[OUTLINE]</button>
          <button type="button" onClick={() => setUi({ statsOpen: true, moreOpen: false })}>[STATS]</button>
          <button type="button" onClick={() => setUi({ typeOpen: true, moreOpen: false })}>[TYPE]</button>
          <button type="button" onClick={() => setUi({ newOpen: true, moreOpen: false })}>[NEW]</button>
          <button type="button" onClick={() => setSettings({ einkFlash: !state.settings.einkFlash })}>
            [FLASH:{state.settings.einkFlash ? 'ON' : 'OFF'}]
          </button>
        </div>
      )}
      <main className={`eink-main ${state.mode === 'edit' ? 'ruled' : ''}`}>
        <DocumentViewport />
      </main>
    </div>
  )
}
