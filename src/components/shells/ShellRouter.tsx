import { useApp } from '../../store/AppContext'
import { GlassmorphicShell } from './GlassmorphicShell'
import { KindlePaperShell } from './KindlePaperShell'
import { MaximalistStudioShell } from './MaximalistStudioShell'
import { MinimalistDarkShell } from './MinimalistDarkShell'
import { MonochromeEinkShell } from './MonochromeEinkShell'
import { RetroTerminalShell } from './RetroTerminalShell'

export function ShellRouter() {
  const { state } = useApp()
  if (!state.ready) {
    return <div className="boot-screen">Opening FolioShell…</div>
  }
  switch (state.settings.theme) {
    case 'max':
      return <MaximalistStudioShell />
    case 'eink':
      return <MonochromeEinkShell />
    case 'kindle':
      return <KindlePaperShell />
    case 'glass':
      return <GlassmorphicShell />
    case 'term':
      return <RetroTerminalShell />
    default:
      return <MinimalistDarkShell />
  }
}
