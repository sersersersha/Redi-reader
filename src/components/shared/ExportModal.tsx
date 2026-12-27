import { useApp } from '../../store/AppContext'
import { backupLibrary, copyDocument, exportDocument, type ExportFormat } from '../../exporters'

const FORMATS: { id: ExportFormat; label: string }[] = [
  { id: 'original', label: 'Original' },
  { id: 'txt', label: '.txt' },
  { id: 'md', label: '.md' },
  { id: 'html', label: '.html' },
  { id: 'json', label: '.json' },
  { id: 'csv', label: '.csv' },
  { id: 'xlsx', label: '.xlsx' },
  { id: 'docx', label: '.docx' },
  { id: 'print', label: 'Print / PDF' },
]

export function ExportModal() {
  const { state, activeMeta, activeContent, setUi, toast } = useApp()
  if (!state.ui.exportOpen) return null
  return (
    <div className="modal-backdrop" onClick={() => setUi({ exportOpen: false })}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <header>
          <h2>Export & convert</h2>
          <button type="button" onClick={() => setUi({ exportOpen: false })}>Close</button>
        </header>
        {!activeMeta || !activeContent ? (
          <p>Open a document first.</p>
        ) : (
          <div className="export-grid">
            {FORMATS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => {
                  void exportDocument(activeMeta, activeContent, f.id).catch((err: unknown) =>
                    toast(err instanceof Error ? err.message : 'Export failed', 'error'),
                  )
                }}
              >
                {f.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                void copyDocument(activeContent).then(() => toast('Copied to clipboard', 'success'))
              }}
            >
              Copy to clipboard
            </button>
            <button type="button" onClick={() => backupLibrary(state.documents, state.contents)}>
              Backup library (.json)
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
