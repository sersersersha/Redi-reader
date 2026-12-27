export type ThemeId =
  | 'minimal'
  | 'max'
  | 'eink'
  | 'glass'
  | 'kindle'
  | 'term'

export type EditorMode = 'read' | 'edit' | 'split'

export type FormatFamily =
  | 'text'
  | 'code'
  | 'markup'
  | 'markdown'
  | 'html'
  | 'json'
  | 'xml'
  | 'yaml'
  | 'docx'
  | 'rtf'
  | 'odt'
  | 'doc'
  | 'pdf'
  | 'epub'
  | 'fb2'
  | 'sheet'
  | 'slides'
  | 'binary'
  | 'plain'

export type LibraryCategory =
  | 'all'
  | 'docs'
  | 'text'
  | 'data'
  | 'books'
  | 'slides'
  | 'other'

export type LibrarySort = 'recent' | 'name' | 'size' | 'type'

export type FontFamilyPref = 'serif' | 'sans' | 'dyslexic'
export type LineSpacingPref = 'compact' | 'medium' | 'relaxed'
export type MarginPref = 'compact' | 'medium' | 'wide'
export type PaperTone = 'warm' | 'cream' | 'night'
export type GlassPreset = 'twilight' | 'sage' | 'dusk'
export type TermColor = 'green' | 'amber' | 'cyan'
export type SaveState = 'saved' | 'saving' | 'unsaved'

export interface SheetData {
  name: string
  rows: string[][]
}

export interface SlideData {
  title: string
  bullets: string[]
  notes: string
  tables: string[][][]
}

export interface ChapterData {
  id: string
  title: string
  html: string
  text: string
}

export interface OutlineItem {
  id: string
  level: number
  text: string
}

export interface DocumentMeta {
  id: string
  name: string
  mime: string
  extension: string
  family: FormatFamily
  size: number
  createdAt: number
  updatedAt: number
  pinned: boolean
  encoding: string
  sample?: boolean
  sourceId?: string
  warning?: string
  validationOk?: boolean
  validationMessage?: string
  binaryFallback?: boolean
  magic?: string
  hexPreview?: string
  asciiPreview?: string
}

export interface DocumentContent {
  id: string
  text: string
  html?: string
  rawSource?: string
  sheets?: SheetData[]
  slides?: SlideData[]
  chapters?: ChapterData[]
  pdfBytes?: ArrayBuffer
  binary?: ArrayBuffer
  pageCount?: number
  coverDataUrl?: string
  bookTitle?: string
  bookAuthor?: string
}

export interface OpenTab {
  docId: string
  dirty: boolean
  scrollTop: number
  page: number
  chapterIndex: number
  slideIndex: number
  sheetIndex: number
  cursor: number
  progress: number
}

export interface HistoryEntry {
  past: string[]
  future: string[]
}

export interface TypographySettings {
  fontSize: number
  lineHeight: number
  fontFamily: FontFamilyPref
  lineSpacing: LineSpacingPref
  margin: MarginPref
  justify: boolean
  wrap: boolean
  columnWidth: number
}

export interface ThemeExtras {
  einkInvert: boolean
  einkFlash: boolean
  paperTone: PaperTone
  glassPreset: GlassPreset
  termColor: TermColor
  termCrt: boolean
  kindleHintSeen: boolean
}

export interface AppSettings extends TypographySettings, ThemeExtras {
  theme: ThemeId
  zoom: number
  lastMode: EditorMode
}

export interface FindState {
  open: boolean
  query: string
  replace: string
  caseSensitive: boolean
  matchIndex: number
  matchCount: number
}

export interface ToastItem {
  id: string
  message: string
  tone: 'info' | 'success' | 'warn' | 'error'
}

export interface UiState {
  commandOpen: boolean
  libraryOpen: boolean
  themeOpen: boolean
  exportOpen: boolean
  typeOpen: boolean
  newOpen: boolean
  outlineOpen: boolean
  statsOpen: boolean
  tabsOpen: boolean
  moreOpen: boolean
  inspectorOpen: boolean
  leftDockOpen: boolean
  rightDockOpen: boolean
  dropActive: boolean
  largeFilePrompt: null | { files: File[] }
  confirmDeleteId: string | null
  scratchpad: string
  mobilePane: 'files' | 'document' | 'inspector'
  showRawSource: boolean
  pdfContinuous: boolean
  find: FindState
}

export interface AppState {
  ready: boolean
  documents: DocumentMeta[]
  contents: Record<string, DocumentContent>
  tabs: OpenTab[]
  activeId: string | null
  mode: EditorMode
  settings: AppSettings
  ui: UiState
  history: Record<string, HistoryEntry>
  saveState: SaveState
  toasts: ToastItem[]
  recentIds: string[]
}

export const THEME_META: Record<
  ThemeId,
  { name: string; blurb: string; command: string }
> = {
  minimal: {
    name: 'Minimalist Dark',
    blurb: 'Quiet OLED column with a floating bottom dock.',
    command: 'minimal',
  },
  max: {
    name: 'Maximalist Studio',
    blurb: 'Dense workbench with ribbon, tabs, and dual sidebars.',
    command: 'max',
  },
  eink: {
    name: 'Monochrome E-Ink',
    blurb: 'Stark pagination, sharp borders, zero motion.',
    command: 'eink',
  },
  kindle: {
    name: 'Kindle Paper',
    blurb: 'Warm book page with tap zones and hidden chrome.',
    command: 'kindle',
  },
  glass: {
    name: 'Glassmorphic',
    blurb: 'Floating frosted islands over a calm mesh gradient.',
    command: 'glass',
  },
  term: {
    name: 'Retro Terminal',
    blurb: 'Phosphor CRT buffer with a live command line.',
    command: 'term',
  },
}

export const THEME_ORDER: ThemeId[] = [
  'minimal',
  'max',
  'eink',
  'kindle',
  'glass',
  'term',
]
