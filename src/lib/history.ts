'use client'
// src/lib/history.ts

export interface HistoryEntry {
  id: string
  timestamp: number
  generator: 'zimage' | 'nanobanana' | 'image-to-prompt'
  format: 'prose' | 'json'
  content: string
  favorite: boolean
  tags?: string[]
}

const KEY = 'zarma_history'
const MAX_ENTRIES = 500

export function loadHistory(): HistoryEntry[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return []
    return JSON.parse(raw) as HistoryEntry[]
  } catch {
    return []
  }
}

export function saveToHistory(entry: Omit<HistoryEntry, 'id' | 'timestamp' | 'favorite'>): HistoryEntry {
  const history = loadHistory()
  const newEntry: HistoryEntry = {
    ...entry,
    id: crypto.randomUUID(),
    timestamp: Date.now(),
    favorite: false,
  }
  const next = [newEntry, ...history].slice(0, MAX_ENTRIES)
  localStorage.setItem(KEY, JSON.stringify(next))
  return newEntry
}

export function toggleFavorite(id: string): HistoryEntry[] {
  const history = loadHistory()
  const next = history.map(h => h.id === id ? { ...h, favorite: !h.favorite } : h)
  localStorage.setItem(KEY, JSON.stringify(next))
  return next
}

export function deleteEntry(id: string): HistoryEntry[] {
  const history = loadHistory()
  const next = history.filter(h => h.id !== id)
  localStorage.setItem(KEY, JSON.stringify(next))
  return next
}

export function clearHistory(onlyNonFavorites = true): HistoryEntry[] {
  const history = loadHistory()
  const next = onlyNonFavorites ? history.filter(h => h.favorite) : []
  localStorage.setItem(KEY, JSON.stringify(next))
  return next
}

export function exportHistory(history: HistoryEntry[]): void {
  const blob = new Blob([JSON.stringify(history, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `zarma-history-${Date.now()}.json`
  a.click()
  URL.revokeObjectURL(url)
}
