import { useMemo } from 'react'
import { useApp } from '../../store/AppContext'

export function CodeEditor({ value, lineNumbers }: { value: string; lineNumbers: boolean }) {
  const { updateText, state, patchTab } = useApp()
  const lines = useMemo(() => value.split('\n'), [value])

  return (
    <div className={`code-editor ${state.settings.wrap ? 'wrap' : 'nowrap'}`}>
      {lineNumbers && !state.settings.wrap && (
        <pre className="gutter" aria-hidden>
          {lines.map((_, i) => (
            <div key={i}>{String(i + 1).padStart(3, '0')}</div>
          ))}
        </pre>
      )}
      <textarea
        spellCheck={false}
        value={value}
        wrap={state.settings.wrap ? 'soft' : 'off'}
        onChange={(e) => updateText(e.target.value)}
        onSelect={(e) => patchTab({ cursor: e.currentTarget.selectionStart })}
        onKeyDown={(e) => {
          if (e.key === 'Tab') {
            e.preventDefault()
            const el = e.currentTarget
            const start = el.selectionStart
            const end = el.selectionEnd
            const next = `${value.slice(0, start)}  ${value.slice(end)}`
            updateText(next)
            requestAnimationFrame(() => {
              el.selectionStart = el.selectionEnd = start + 2
            })
          }
        }}
      />
    </div>
  )
}
