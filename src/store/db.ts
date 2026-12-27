import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import type { DocumentContent, DocumentMeta } from '../types'

interface FolioDB extends DBSchema {
  documents: {
    key: string
    value: DocumentMeta
  }
  contents: {
    key: string
    value: DocumentContent
  }
  meta: {
    key: string
    value: { key: string; value: unknown }
  }
}

const DB_NAME = 'folioshell'
const DB_VERSION = 1

let dbPromise: Promise<IDBPDatabase<FolioDB>> | null = null

function getDb() {
  if (!dbPromise) {
    dbPromise = openDB<FolioDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('documents')) db.createObjectStore('documents', { keyPath: 'id' })
        if (!db.objectStoreNames.contains('contents')) db.createObjectStore('contents', { keyPath: 'id' })
        if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta', { keyPath: 'key' })
      },
    })
  }
  return dbPromise
}

export async function loadLibrary(): Promise<{ documents: DocumentMeta[]; contents: DocumentContent[] }> {
  const db = await getDb()
  const [documents, contents] = await Promise.all([db.getAll('documents'), db.getAll('contents')])
  return { documents, contents }
}

export async function saveDocument(meta: DocumentMeta, content: DocumentContent): Promise<void> {
  const db = await getDb()
  const tx = db.transaction(['documents', 'contents'], 'readwrite')
  await Promise.all([tx.objectStore('documents').put(meta), tx.objectStore('contents').put(content), tx.done])
}

export async function saveMeta(meta: DocumentMeta): Promise<void> {
  const db = await getDb()
  await db.put('documents', meta)
}

export async function saveContent(content: DocumentContent): Promise<void> {
  const db = await getDb()
  await db.put('contents', content)
}

export async function deleteDocumentRecord(id: string): Promise<void> {
  const db = await getDb()
  const tx = db.transaction(['documents', 'contents'], 'readwrite')
  await Promise.all([tx.objectStore('documents').delete(id), tx.objectStore('contents').delete(id), tx.done])
}

export async function getFlag(key: string): Promise<unknown> {
  const db = await getDb()
  const row = await db.get('meta', key)
  return row?.value
}

export async function setFlag(key: string, value: unknown): Promise<void> {
  const db = await getDb()
  await db.put('meta', { key, value })
}

const SETTINGS_KEY = 'folioshell.settings'
const TABS_KEY = 'folioshell.tabs'
const RECENT_KEY = 'folioshell.recent'
const SCRATCH_KEY = 'folioshell.scratch'

export function loadLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

export function saveLocal(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* quota or private mode */
  }
}

export const localKeys = {
  settings: SETTINGS_KEY,
  tabs: TABS_KEY,
  recent: RECENT_KEY,
  scratch: SCRATCH_KEY,
}
