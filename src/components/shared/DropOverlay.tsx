import { useEffect } from 'react'
import { useApp } from '../../store/AppContext'

export function DropOverlay() {
  const { state, setUi, importFiles } = useApp()

  useEffect(() => {
    const onDrag = (e: DragEvent) => {
      e.preventDefault()
      if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy'
      setUi({ dropActive: true })
    }
    const onLeave = (e: DragEvent) => {
      if (e.relatedTarget === null) setUi({ dropActive: false })
    }
    const onDrop = (e: DragEvent) => {
      e.preventDefault()
      setUi({ dropActive: false })
      if (e.dataTransfer?.files?.length) void importFiles(e.dataTransfer.files)
    }
    window.addEventListener('dragover', onDrag)
    window.addEventListener('dragleave', onLeave)
    window.addEventListener('drop', onDrop)
    return () => {
      window.removeEventListener('dragover', onDrag)
      window.removeEventListener('dragleave', onLeave)
      window.removeEventListener('drop', onDrop)
    }
  }, [importFiles, setUi])

  if (!state.ui.dropActive) return null
  return (
    <div className="drop-overlay">
      <div className="drop-card">Drop files to open them in FolioShell</div>
    </div>
  )
}

export function FilePickerButton({ label = 'Import' }: { label?: string }) {
  const { importFiles } = useApp()
  return (
    <label className="file-picker">
      {label}
      <input
        type="file"
        accept="*/*"
        multiple
        hidden
        onChange={(e) => {
          if (e.target.files) void importFiles(e.target.files)
          e.target.value = ''
        }}
      />
    </label>
  )
}
