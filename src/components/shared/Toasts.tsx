import { useApp } from '../../store/AppContext'

export function Toasts() {
  const { state } = useApp()
  return (
    <div className="toast-stack" aria-live="polite">
      {state.toasts.map((t) => (
        <div key={t.id} className={`toast toast-${t.tone}`}>
          {t.message}
        </div>
      ))}
    </div>
  )
}
