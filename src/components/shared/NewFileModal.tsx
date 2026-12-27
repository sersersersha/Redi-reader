import { useApp } from '../../store/AppContext'

export function NewFileModal() {
  const { state, setUi, createNew } = useApp()
  if (!state.ui.newOpen) return null
  return (
    <div className="modal-backdrop" onClick={() => setUi({ newOpen: false })}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <header>
          <h2>New document</h2>
          <button type="button" onClick={() => setUi({ newOpen: false })}>Close</button>
        </header>
        <div className="export-grid">
          <button type="button" onClick={() => void createNew('txt')}>Plain Text</button>
          <button type="button" onClick={() => void createNew('md')}>Markdown</button>
          <button type="button" onClick={() => void createNew('rich')}>Rich Document</button>
          <button type="button" onClick={() => void createNew('csv')}>CSV Table</button>
        </div>
      </div>
    </div>
  )
}
