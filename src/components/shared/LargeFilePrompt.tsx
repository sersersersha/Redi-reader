import { useApp } from '../../store/AppContext'

export function LargeFilePrompt() {
  const { state, setUi, importFiles } = useApp()
  const prompt = state.ui.largeFilePrompt
  if (!prompt) return null
  return (
    <div className="modal-backdrop">
      <div className="modal">
        <h2>Large file</h2>
        <p>One or more files are over 5 MB. Open a fast text preview to keep this browser snappy?</p>
        <div className="export-grid">
          <button
            type="button"
            onClick={() => {
              const files = prompt.files
              setUi({ largeFilePrompt: null })
              void importFiles(files, true, true)
            }}
          >
            Fast text preview
          </button>
          <button
            type="button"
            onClick={() => {
              const files = prompt.files
              setUi({ largeFilePrompt: null })
              void importFiles(files, false, true)
            }}
          >
            Open fully anyway
          </button>
          <button type="button" onClick={() => setUi({ largeFilePrompt: null })}>Cancel</button>
        </div>
      </div>
    </div>
  )
}
