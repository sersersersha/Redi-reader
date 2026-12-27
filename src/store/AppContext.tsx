import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  type ReactNode,
} from 'react'
import type {
  AppSettings,
  AppState,
  DocumentContent,
  DocumentMeta,
  EditorMode,
  OpenTab,
  ThemeId,
  ToastItem,
  UiState,
} from '../types'
import { now, uid } from '../lib/ids'
import { contentPlainText, findMatches, replaceAll, replaceOnce } from '../lib/stats'
import { parseFile, createBlank, type ParseResult } from '../parsers'
import { buildSampleLibrary } from '../samples'
import {
  deleteDocumentRecord,
  getFlag,
  loadLibrary,
  loadLocal,
  localKeys,
  saveDocument,
  saveLocal,
  saveMeta,
  setFlag,
} from './db'
import { defaultSettings, defaultUi, emptyState } from './defaults'

let bootLibraryPromise: Promise<{ documents: DocumentMeta[]; contents: DocumentContent[] }> | null = null

async function bootLibrary(): Promise<{ documents: DocumentMeta[]; contents: DocumentContent[] }> {
  if (!bootLibraryPromise) {
    bootLibraryPromise = (async () => {
      const seeded = await getFlag('seeded')
      let { documents, contents } = await loadLibrary()
      if (!seeded && documents.length === 0) {
        const samples = buildSampleLibrary()
        for (const item of samples) await saveDocument(item.meta, item.content)
        await setFlag('seeded', true)
        documents = samples.map((s) => s.meta)
        contents = samples.map((s) => s.content)
      }
      const seen = new Set<string>()
      const drop: string[] = []
      documents = documents.filter((doc) => {
        if (!doc.sample) return true
        if (seen.has(doc.name)) {
          drop.push(doc.id)
          return false
        }
        seen.add(doc.name)
        return true
      })
      for (const id of drop) await deleteDocumentRecord(id)
      contents = contents.filter((c) => documents.some((d) => d.id === c.id))
      return { documents, contents }
    })()
  }
  return bootLibraryPromise
}

type Action =
  | { type: 'hydrate'; payload: Partial<AppState> }
  | { type: 'set'; payload: Partial<AppState> }
  | { type: 'ui'; payload: Partial<UiState> }
  | { type: 'settings'; payload: Partial<AppSettings> }
  | { type: 'toast'; payload: ToastItem }
  | { type: 'dismissToast'; id: string }

function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'hydrate':
      return { ...state, ...action.payload, ready: true }
    case 'set':
      return { ...state, ...action.payload }
    case 'ui':
      return { ...state, ui: { ...state.ui, ...action.payload } }
    case 'settings':
      return { ...state, settings: { ...state.settings, ...action.payload } }
    case 'toast':
      return { ...state, toasts: [...state.toasts.slice(-4), action.payload] }
    case 'dismissToast':
      return { ...state, toasts: state.toasts.filter((t) => t.id !== action.id) }
    default:
      return state
  }
}

interface AppApi {
  state: AppState
  activeMeta: DocumentMeta | null
  activeContent: DocumentContent | null
  activeTab: OpenTab | null
  toast: (message: string, tone?: ToastItem['tone']) => void
  setUi: (payload: Partial<UiState>) => void
  setSettings: (payload: Partial<AppSettings>) => void
  setTheme: (theme: ThemeId) => void
  setMode: (mode: EditorMode) => void
  openDocument: (id: string) => void
  closeTab: (id: string) => void
  importFiles: (files: FileList | File[], forceText?: boolean, skipSizeCheck?: boolean) => Promise<void>
  createNew: (kind: 'txt' | 'md' | 'rich' | 'csv', name?: string) => Promise<void>
  createFromText: (text: string, name?: string) => Promise<void>
  updateText: (text: string, record?: boolean) => void
  updateHtml: (html: string, text: string) => void
  updateSheets: (sheets: DocumentContent['sheets']) => void
  updateSlides: (slides: DocumentContent['slides']) => void
  undo: () => void
  redo: () => void
  renameDocument: (id: string, name: string) => Promise<void>
  duplicateDocument: (id: string) => Promise<void>
  deleteDocument: (id: string) => Promise<void>
  togglePin: (id: string) => Promise<void>
  extractEditableCopy: () => Promise<void>
  forceOpenAsText: (id: string) => Promise<void>
  patchTab: (patch: Partial<OpenTab>) => void
  findNext: (dir?: 1 | -1) => void
  replaceCurrent: () => void
  replaceEvery: () => void
  restoreBackup: (json: string) => Promise<void>
}

const Ctx = createContext<AppApi | null>(null)

function tabFor(id: string): OpenTab {
  return {
    docId: id,
    dirty: false,
    scrollTop: 0,
    page: 0,
    chapterIndex: 0,
    slideIndex: 0,
    sheetIndex: 0,
    cursor: 0,
    progress: 0,
  }
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, emptyState)
  const stateRef = useRef(state)
  stateRef.current = state
  const saveTimer = useRef<number | undefined>(undefined)
  const historyTimer = useRef<number | undefined>(undefined)

  const toast = useCallback((message: string, tone: ToastItem['tone'] = 'info') => {
    const id = uid('toast')
    dispatch({ type: 'toast', payload: { id, message, tone } })
    window.setTimeout(() => dispatch({ type: 'dismissToast', id }), 3800)
  }, [])

  const persistUi = useCallback((next: AppState) => {
    saveLocal(localKeys.settings, next.settings)
    saveLocal(localKeys.tabs, { tabs: next.tabs, activeId: next.activeId, mode: next.mode })
    saveLocal(localKeys.recent, next.recentIds)
    saveLocal(localKeys.scratch, next.ui.scratchpad)
  }, [])

  const scheduleSave = useCallback((id: string) => {
    dispatch({ type: 'set', payload: { saveState: 'unsaved' } })
    window.clearTimeout(saveTimer.current)
    saveTimer.current = window.setTimeout(async () => {
      const snap = stateRef.current
      const meta = snap.documents.find((d) => d.id === id)
      const content = snap.contents[id]
      if (!meta || !content) return
      dispatch({ type: 'set', payload: { saveState: 'saving' } })
      try {
        await saveDocument({ ...meta, updatedAt: now(), size: contentPlainText(content).length }, content)
        const tabs = stateRef.current.tabs.map((t) => (t.docId === id ? { ...t, dirty: false } : t))
        dispatch({ type: 'set', payload: { tabs, saveState: 'saved' } })
      } catch {
        dispatch({ type: 'set', payload: { saveState: 'unsaved' } })
        toast('Could not save to IndexedDB', 'error')
      }
    }, 500)
  }, [toast])

  const ingest = useCallback(async (parsed: ParseResult, open = true) => {
    const snap = stateRef.current
    const documents = [parsed.meta, ...snap.documents.filter((d) => d.id !== parsed.meta.id)]
    const contents = { ...snap.contents, [parsed.meta.id]: parsed.content }
    let tabs = snap.tabs
    if (open && !tabs.some((t) => t.docId === parsed.meta.id)) tabs = [...tabs, tabFor(parsed.meta.id)]
    const recentIds = [parsed.meta.id, ...snap.recentIds.filter((id) => id !== parsed.meta.id)].slice(0, 24)
    dispatch({
      type: 'set',
      payload: {
        documents,
        contents,
        tabs,
        activeId: open ? parsed.meta.id : snap.activeId,
        recentIds,
      },
    })
    await saveDocument(parsed.meta, parsed.content)
  }, [])

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const { documents, contents } = await bootLibrary()
        const contentMap: Record<string, DocumentContent> = {}
        contents.forEach((c) => {
          contentMap[c.id] = c
        })
        const settings = { ...defaultSettings, ...loadLocal(localKeys.settings, defaultSettings) }
        const tabState = loadLocal<{ tabs: OpenTab[]; activeId: string | null; mode: EditorMode }>(localKeys.tabs, {
          tabs: [],
          activeId: null,
          mode: settings.lastMode || 'read',
        })
        const validTabs = tabState.tabs.filter((t) => documents.some((d) => d.id === t.docId))
        const fallbackId = validTabs[0]?.docId || documents[0]?.id || null
        const tabs = validTabs.length ? validTabs : fallbackId ? [tabFor(fallbackId)] : []
        const activeId = tabState.activeId && documents.some((d) => d.id === tabState.activeId) ? tabState.activeId : fallbackId
        if (cancelled) return
        dispatch({
          type: 'hydrate',
          payload: {
            documents,
            contents: contentMap,
            tabs,
            activeId,
            mode: tabState.mode || 'read',
            settings,
            recentIds: loadLocal(localKeys.recent, documents.map((d) => d.id)),
            ui: { ...defaultUi, scratchpad: loadLocal(localKeys.scratch, '') },
          },
        })
      } catch (err) {
        toast(err instanceof Error ? err.message : 'Failed to load library', 'error')
        dispatch({ type: 'hydrate', payload: {} })
      }
    })()
    return () => {
      cancelled = true
    }
  }, [toast])

  useEffect(() => {
    if (!state.ready) return
    persistUi(state)
    document.documentElement.dataset.theme = state.settings.theme
    document.documentElement.dataset.einkInvert = state.settings.einkInvert ? '1' : '0'
    document.documentElement.dataset.paper = state.settings.paperTone
    document.documentElement.dataset.glass = state.settings.glassPreset
    document.documentElement.dataset.term = state.settings.termColor
    document.documentElement.dataset.crt = state.settings.termCrt ? '1' : '0'
    document.documentElement.style.setProperty('--folio-font-size', `${state.settings.fontSize}px`)
    document.documentElement.style.setProperty('--folio-line-height', String(state.settings.lineHeight))
    document.documentElement.style.setProperty('--folio-col', `${state.settings.columnWidth}ch`)
  }, [state, persistUi])

  const activeMeta = state.documents.find((d) => d.id === state.activeId) || null
  const activeContent = state.activeId ? state.contents[state.activeId] || null : null
  const activeTab = state.tabs.find((t) => t.docId === state.activeId) || null

  const api = useMemo<AppApi>(() => {
    const setUi = (payload: Partial<UiState>) => dispatch({ type: 'ui', payload })
    const setSettings = (payload: Partial<AppSettings>) => dispatch({ type: 'settings', payload })

    const pushHistory = (id: string, previous: string) => {
      const hist = stateRef.current.history[id] || { past: [], future: [] }
      const past = [...hist.past, previous].slice(-80)
      dispatch({
        type: 'set',
        payload: { history: { ...stateRef.current.history, [id]: { past, future: [] } } },
      })
    }

    const updateContent = (id: string, patch: Partial<DocumentContent>, previousText?: string) => {
      const snap = stateRef.current
      const current = snap.contents[id]
      if (!current) return
      if (previousText !== undefined) {
        window.clearTimeout(historyTimer.current)
        historyTimer.current = window.setTimeout(() => pushHistory(id, previousText), 350)
      }
      const contents = { ...snap.contents, [id]: { ...current, ...patch } }
      const tabs = snap.tabs.map((t) => (t.docId === id ? { ...t, dirty: true } : t))
      const documents = snap.documents.map((d) => (d.id === id ? { ...d, updatedAt: now() } : d))
      dispatch({ type: 'set', payload: { contents, tabs, documents } })
      scheduleSave(id)
    }

    return {
      state,
      activeMeta,
      activeContent,
      activeTab,
      toast,
      setUi,
      setSettings,
      setTheme: (theme) => {
        dispatch({ type: 'settings', payload: { theme } })
      },
      setMode: (mode) => {
        dispatch({ type: 'set', payload: { mode } })
        dispatch({ type: 'settings', payload: { lastMode: mode } })
      },
      openDocument: (id) => {
        const snap = stateRef.current
        const tabs = snap.tabs.some((t) => t.docId === id) ? snap.tabs : [...snap.tabs, tabFor(id)]
        const recentIds = [id, ...snap.recentIds.filter((x) => x !== id)].slice(0, 24)
        dispatch({ type: 'set', payload: { tabs, activeId: id, recentIds } })
        dispatch({ type: 'ui', payload: { libraryOpen: false, tabsOpen: false, mobilePane: 'document' } })
      },
      closeTab: (id) => {
        const snap = stateRef.current
        const tabs = snap.tabs.filter((t) => t.docId !== id)
        const activeId = snap.activeId === id ? tabs[tabs.length - 1]?.docId || null : snap.activeId
        dispatch({ type: 'set', payload: { tabs, activeId } })
      },
      importFiles: async (files, forceText = false, skipSizeCheck = false) => {
        const list = [...files]
        if (!list.length) return
        const huge = list.filter((f) => f.size > 5 * 1024 * 1024)
        if (huge.length && !forceText && !skipSizeCheck) {
          dispatch({ type: 'ui', payload: { largeFilePrompt: { files: list } } })
          return
        }
        for (const file of list) {
          try {
            const parsed = await parseFile(file, forceText)
            await ingest(parsed, true)
            toast(`Opened ${file.name}`, 'success')
          } catch (err) {
            toast(err instanceof Error ? err.message : `Could not open ${file.name}`, 'error')
          }
        }
      },
      createNew: async (kind, name) => {
        const parsed = createBlank(kind, name)
        await ingest(parsed, true)
        dispatch({ type: 'set', payload: { mode: 'edit' } })
        dispatch({ type: 'ui', payload: { newOpen: false } })
      },
      createFromText: async (text, name) => {
        const parsed = createBlank('md', name || 'Clipboard.md')
        parsed.content.text = text
        parsed.meta.size = text.length
        await ingest(parsed, true)
        toast('Created document from clipboard', 'success')
      },
      updateText: (text, record = true) => {
        const id = stateRef.current.activeId
        if (!id) return
        const prev = stateRef.current.contents[id]?.text || ''
        if (prev === text) return
        updateContent(id, { text }, record ? prev : undefined)
      },
      updateHtml: (html, text) => {
        const id = stateRef.current.activeId
        if (!id) return
        const prev = stateRef.current.contents[id]?.text || ''
        updateContent(id, { html, text }, prev)
      },
      updateSheets: (sheets) => {
        const id = stateRef.current.activeId
        if (!id || !sheets) return
        const text = sheets.map((s) => s.rows.map((r) => r.join(',')).join('\n')).join('\n\n')
        updateContent(id, { sheets, text }, stateRef.current.contents[id]?.text)
      },
      updateSlides: (slides) => {
        const id = stateRef.current.activeId
        if (!id || !slides) return
        const text = slides.map((s, i) => `# ${s.title || `Slide ${i + 1}`}\n${s.bullets.join('\n')}\n${s.notes}`).join('\n\n')
        updateContent(id, { slides, text }, stateRef.current.contents[id]?.text)
      },
      undo: () => {
        const id = stateRef.current.activeId
        if (!id) return
        const hist = stateRef.current.history[id]
        const current = stateRef.current.contents[id]
        if (!hist?.past.length || !current) return
        const prev = hist.past[hist.past.length - 1]
        const past = hist.past.slice(0, -1)
        const future = [current.text, ...hist.future]
        dispatch({
          type: 'set',
          payload: {
            history: { ...stateRef.current.history, [id]: { past, future } },
            contents: { ...stateRef.current.contents, [id]: { ...current, text: prev } },
          },
        })
        scheduleSave(id)
      },
      redo: () => {
        const id = stateRef.current.activeId
        if (!id) return
        const hist = stateRef.current.history[id]
        const current = stateRef.current.contents[id]
        if (!hist?.future.length || !current) return
        const next = hist.future[0]
        dispatch({
          type: 'set',
          payload: {
            history: { ...stateRef.current.history, [id]: { past: [...hist.past, current.text], future: hist.future.slice(1) } },
            contents: { ...stateRef.current.contents, [id]: { ...current, text: next } },
          },
        })
        scheduleSave(id)
      },
      renameDocument: async (id, name) => {
        const meta = stateRef.current.documents.find((d) => d.id === id)
        if (!meta) return
        const next = { ...meta, name, updatedAt: now() }
        dispatch({ type: 'set', payload: { documents: stateRef.current.documents.map((d) => (d.id === id ? next : d)) } })
        await saveMeta(next)
      },
      duplicateDocument: async (id) => {
        const meta = stateRef.current.documents.find((d) => d.id === id)
        const content = stateRef.current.contents[id]
        if (!meta || !content) return
        const newId = uid()
        const copyMeta = { ...meta, id: newId, name: meta.name.replace(/(\.[^.]+)?$/, ' copy$1'), pinned: false, sample: false, createdAt: now(), updatedAt: now() }
        const copyContent = { ...content, id: newId }
        await ingest({ meta: copyMeta, content: copyContent }, true)
      },
      deleteDocument: async (id) => {
        await deleteDocumentRecord(id)
        const documents = stateRef.current.documents.filter((d) => d.id !== id)
        const contents = { ...stateRef.current.contents }
        delete contents[id]
        const tabs = stateRef.current.tabs.filter((t) => t.docId !== id)
        const activeId = stateRef.current.activeId === id ? tabs[0]?.docId || documents[0]?.id || null : stateRef.current.activeId
        dispatch({ type: 'set', payload: { documents, contents, tabs, activeId } })
        dispatch({ type: 'ui', payload: { confirmDeleteId: null } })
        toast('Document deleted', 'success')
      },
      togglePin: async (id) => {
        const meta = stateRef.current.documents.find((d) => d.id === id)
        if (!meta) return
        const next = { ...meta, pinned: !meta.pinned }
        dispatch({ type: 'set', payload: { documents: stateRef.current.documents.map((d) => (d.id === id ? next : d)) } })
        await saveMeta(next)
      },
      extractEditableCopy: async () => {
        const meta = stateRef.current.activeId ? stateRef.current.documents.find((d) => d.id === stateRef.current.activeId) : null
        const content = meta ? stateRef.current.contents[meta.id] : null
        if (!meta || !content) return
        let text = content.text
        if (meta.family === 'pdf' && content.pdfBytes) {
          text = await extractPdfText(content.pdfBytes)
        }
        if (meta.family === 'epub' || meta.family === 'fb2') {
          const ch = content.chapters?.[stateRef.current.tabs.find((t) => t.docId === meta.id)?.chapterIndex || 0]
          if (ch) text = `# ${ch.title}\n\n${ch.text}`
        }
        const parsed = createBlank('md', `${meta.name.replace(/\.[^.]+$/, '')} editable.md`)
        parsed.meta.sourceId = meta.id
        parsed.content.text = text || ''
        parsed.meta.size = parsed.content.text.length
        await ingest(parsed, true)
        dispatch({ type: 'set', payload: { mode: 'edit' } })
        toast('Created an editable copy. The original tab is unchanged.', 'success')
      },
      forceOpenAsText: async (id) => {
        const meta = stateRef.current.documents.find((d) => d.id === id)
        const content = stateRef.current.contents[id]
        if (!meta || !content?.binary) return
        const file = new File([content.binary], meta.name, { type: 'text/plain' })
        const parsed = await parseFile(file, true)
        parsed.meta.id = id
        parsed.content.id = id
        parsed.meta.warning = 'Forced open as text.'
        await ingest(parsed, true)
      },
      patchTab: (patch) => {
        const id = stateRef.current.activeId
        if (!id) return
        dispatch({
          type: 'set',
          payload: { tabs: stateRef.current.tabs.map((t) => (t.docId === id ? { ...t, ...patch } : t)) },
        })
      },
      findNext: (dir = 1) => {
        const snap = stateRef.current
        const text = contentPlainText(snap.activeId ? snap.contents[snap.activeId] : undefined)
        const hits = findMatches(text, snap.ui.find.query, snap.ui.find.caseSensitive)
        if (!hits.length) {
          dispatch({ type: 'ui', payload: { find: { ...snap.ui.find, matchCount: 0, matchIndex: 0 } } })
          return
        }
        const matchIndex = (snap.ui.find.matchIndex + dir + hits.length) % hits.length
        dispatch({ type: 'ui', payload: { find: { ...snap.ui.find, matchCount: hits.length, matchIndex } } })
      },
      replaceCurrent: () => {
        const snap = stateRef.current
        const id = snap.activeId
        if (!id) return
        const content = snap.contents[id]
        const hits = findMatches(content.text, snap.ui.find.query, snap.ui.find.caseSensitive)
        const at = hits[snap.ui.find.matchIndex] ?? 0
        const result = replaceOnce(content.text, snap.ui.find.query, snap.ui.find.replace, snap.ui.find.caseSensitive, at)
        updateContent(id, { text: result.text }, content.text)
      },
      replaceEvery: () => {
        const snap = stateRef.current
        const id = snap.activeId
        if (!id) return
        const content = snap.contents[id]
        const text = replaceAll(content.text, snap.ui.find.query, snap.ui.find.replace, snap.ui.find.caseSensitive)
        updateContent(id, { text }, content.text)
      },
      restoreBackup: async (json) => {
        const data = JSON.parse(json) as { items?: { meta: DocumentMeta; content: DocumentContent }[] }
        if (!data.items?.length) throw new Error('Backup has no documents')
        for (const item of data.items) {
          if (item.meta && item.content) await ingest({ meta: item.meta, content: item.content }, false)
        }
        toast('Library backup imported', 'success')
      },
    }
  }, [state, activeMeta, activeContent, activeTab, toast, ingest, scheduleSave])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const meta = e.metaKey || e.ctrlKey
      if (meta && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        dispatch({ type: 'ui', payload: { commandOpen: !stateRef.current.ui.commandOpen } })
      }
      if (meta && e.key.toLowerCase() === 's') {
        e.preventDefault()
        const id = stateRef.current.activeId
        if (id) scheduleSave(id)
      }
      if (meta && e.key.toLowerCase() === 'f') {
        e.preventDefault()
        dispatch({ type: 'ui', payload: { find: { ...stateRef.current.ui.find, open: true } } })
      }
      if (meta && e.key.toLowerCase() === 'z') {
        e.preventDefault()
        if (e.shiftKey) api.redo()
        else api.undo()
      }
      if (e.key === 'Escape') {
        dispatch({
          type: 'ui',
          payload: {
            commandOpen: false,
            themeOpen: false,
            exportOpen: false,
            typeOpen: false,
            newOpen: false,
            moreOpen: false,
            libraryOpen: false,
            outlineOpen: false,
            statsOpen: false,
            tabsOpen: false,
            find: { ...stateRef.current.ui.find, open: false },
          },
        })
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [api, scheduleSave])

  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const target = e.target as HTMLElement | null
      if (target && (target.closest('input,textarea,[contenteditable="true"]'))) return
      const text = e.clipboardData?.getData('text/plain')
      if (text && text.trim()) {
        e.preventDefault()
        void api.createFromText(text)
      }
    }
    window.addEventListener('paste', onPaste)
    return () => window.removeEventListener('paste', onPaste)
  }, [api])

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>
}

export function useApp(): AppApi {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useApp must be used within AppProvider')
  return ctx
}

async function extractPdfText(buffer: ArrayBuffer): Promise<string> {
  const pdfjs = await import('pdfjs-dist')
  const worker = await import('pdfjs-dist/build/pdf.worker.min.mjs?url')
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default
  const pdf = await pdfjs.getDocument({ data: buffer.slice(0) }).promise
  const pages: string[] = []
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i)
    const content = await page.getTextContent()
    const text = content.items.map((item) => ('str' in item ? item.str : '')).join(' ')
    pages.push(`## Page ${i}\n\n${text}`)
  }
  return pages.join('\n\n')
}
