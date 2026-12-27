import { useApp } from '../../store/AppContext'
import { formatBytes } from '../../lib/ids'

export function HexInspector() {
  const { activeMeta, forceOpenAsText } = useApp()
  if (!activeMeta) return null
  return (
    <div className="fallback-card inspector-card">
      <h2>File Inspector</h2>
      <dl>
        <div><dt>Name</dt><dd>{activeMeta.name}</dd></div>
        <div><dt>Size</dt><dd>{formatBytes(activeMeta.size)}</dd></div>
        <div><dt>MIME</dt><dd>{activeMeta.mime || 'unknown'}</dd></div>
        <div><dt>Signature</dt><dd>{activeMeta.magic || 'unknown'}</dd></div>
      </dl>
      <h3>Header hex</h3>
      <pre>{activeMeta.hexPreview || 'No bytes'}</pre>
      <h3>ASCII</h3>
      <pre>{activeMeta.asciiPreview || ''}</pre>
      <button type="button" onClick={() => void forceOpenAsText(activeMeta.id)}>
        Force Open as Text
      </button>
    </div>
  )
}
