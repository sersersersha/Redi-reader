import { CommandPalette } from './CommandPalette'
import { DropOverlay } from './DropOverlay'
import { ExportModal } from './ExportModal'
import { FileLibrary } from './FileLibrary'
import { FindReplace } from './FindReplace'
import { LargeFilePrompt } from './LargeFilePrompt'
import { NewFileModal } from './NewFileModal'
import { OverlaySheets } from './SideWidgets'
import { ThemeSwitcher } from './ThemeSwitcher'
import { Toasts } from './Toasts'
import { TypographySettings } from './TypographySettings'

export function AppChrome() {
  return (
    <>
      <FindReplace />
      <FileLibrary />
      <CommandPalette />
      <ThemeSwitcher />
      <ExportModal />
      <TypographySettings />
      <NewFileModal />
      <LargeFilePrompt />
      <OverlaySheets />
      <DropOverlay />
      <Toasts />
    </>
  )
}
