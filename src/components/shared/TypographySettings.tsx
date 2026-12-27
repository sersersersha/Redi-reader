import { useApp } from '../../store/AppContext'

export function TypographySettings() {
  const { state, setUi, setSettings } = useApp()
  if (!state.ui.typeOpen) return null
  const s = state.settings
  return (
    <div className="modal-backdrop" onClick={() => setUi({ typeOpen: false })}>
      <div className="modal type-modal" onClick={(e) => e.stopPropagation()}>
        <header>
          <h2>Typography</h2>
          <button type="button" onClick={() => setUi({ typeOpen: false })}>Close</button>
        </header>
        <label>
          Font family
          <select value={s.fontFamily} onChange={(e) => setSettings({ fontFamily: e.target.value as typeof s.fontFamily })}>
            <option value="serif">Serif</option>
            <option value="sans">Sans</option>
            <option value="dyslexic">Dyslexia-friendly spacing</option>
          </select>
        </label>
        <label>
          Font size {s.fontSize}px
          <input type="range" min={14} max={28} value={s.fontSize} onChange={(e) => setSettings({ fontSize: Number(e.target.value) })} />
        </label>
        <div className="seg">
          {(['compact', 'medium', 'relaxed'] as const).map((v) => (
            <button key={v} type="button" className={s.lineSpacing === v ? 'active' : ''} onClick={() => setSettings({ lineSpacing: v, lineHeight: v === 'compact' ? 1.4 : v === 'relaxed' ? 1.9 : 1.7 })}>
              {v}
            </button>
          ))}
        </div>
        <div className="seg">
          {(['compact', 'medium', 'wide'] as const).map((v) => (
            <button key={v} type="button" className={s.margin === v ? 'active' : ''} onClick={() => setSettings({ margin: v })}>
              {v} margins
            </button>
          ))}
        </div>
        <label>
          Column width {s.columnWidth}ch
          <input type="range" min={48} max={90} value={s.columnWidth} onChange={(e) => setSettings({ columnWidth: Number(e.target.value) })} />
        </label>
        <label>
          <input type="checkbox" checked={s.justify} onChange={(e) => setSettings({ justify: e.target.checked })} />
          Justified alignment
        </label>
        {s.theme === 'kindle' && (
          <div className="seg">
            {(['warm', 'cream', 'night'] as const).map((tone) => (
              <button key={tone} type="button" className={s.paperTone === tone ? 'active' : ''} onClick={() => setSettings({ paperTone: tone })}>
                {tone}
              </button>
            ))}
          </div>
        )}
        {s.theme === 'glass' && (
          <div className="seg">
            {(['twilight', 'sage', 'dusk'] as const).map((g) => (
              <button key={g} type="button" className={s.glassPreset === g ? 'active' : ''} onClick={() => setSettings({ glassPreset: g })}>
                {g}
              </button>
            ))}
          </div>
        )}
        <label>
          Zoom {s.zoom}%
          <input type="range" min={70} max={160} value={s.zoom} onChange={(e) => setSettings({ zoom: Number(e.target.value) })} />
        </label>
      </div>
    </div>
  )
}
