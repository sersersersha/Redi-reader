import { THEME_META, THEME_ORDER, type ThemeId } from '../../types'
import { useApp } from '../../store/AppContext'

function Wireframe({ id }: { id: ThemeId }) {
  return <div className={`wire wire-${id}`} aria-hidden />
}

export function ThemeSwitcher() {
  const { state, setUi, setTheme } = useApp()
  if (!state.ui.themeOpen) return null
  return (
    <div className="modal-backdrop" onClick={() => setUi({ themeOpen: false })}>
      <div className="modal theme-modal" onClick={(e) => e.stopPropagation()}>
        <header>
          <h2>Theme shells</h2>
          <button type="button" onClick={() => setUi({ themeOpen: false })}>Close</button>
        </header>
        <div className="theme-grid">
          {THEME_ORDER.map((id) => (
            <button
              key={id}
              type="button"
              className={`theme-card ${state.settings.theme === id ? 'active' : ''}`}
              onClick={() => {
                setTheme(id)
                setUi({ themeOpen: false })
              }}
            >
              <Wireframe id={id} />
              <strong>{THEME_META[id].name}</strong>
              <span>{THEME_META[id].blurb}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
