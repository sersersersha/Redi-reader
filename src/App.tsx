import { AppChrome } from './components/shared/AppChrome'
import { ShellRouter } from './components/shells/ShellRouter'
import { AppProvider } from './store/AppContext'

export default function App() {
  return (
    <AppProvider>
      <ShellRouter />
      <AppChrome />
    </AppProvider>
  )
}
