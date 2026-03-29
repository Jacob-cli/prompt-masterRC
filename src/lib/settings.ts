'use client'
// src/lib/settings.ts

export interface Settings {
  // LLM
  activeProvider: 'claude' | 'gpt4o' | 'gemini' | 'grok'
  activeModel: string
  claudeKey: string
  openaiKey: string
  geminiKey: string
  grokKey: string
  // Replicate
  replicateToken: string
  // Preferences
  defaultOutputFormat: 'prose' | 'json'
  jsonExample: string
  nsfwEnabled: boolean
}

export const DEFAULTS: Settings = {
  activeProvider: 'claude',
  activeModel: 'claude-opus-4-5',
  claudeKey: '',
  openaiKey: '',
  geminiKey: '',
  grokKey: '',
  replicateToken: '',
  defaultOutputFormat: 'prose',
  jsonExample: '',
  nsfwEnabled: false,
}

const KEY = 'zarma_settings'

export function loadSettings(): Settings {
  if (typeof window === 'undefined') return DEFAULTS
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return DEFAULTS
    return { ...DEFAULTS, ...JSON.parse(raw) }
  } catch {
    return DEFAULTS
  }
}

export function saveSettings(s: Partial<Settings>): Settings {
  const current = loadSettings()
  const next = { ...current, ...s }
  localStorage.setItem(KEY, JSON.stringify(next))
  return next
}

export function getActiveKey(settings: Settings): string {
  switch (settings.activeProvider) {
    case 'claude': return settings.claudeKey
    case 'gpt4o': return settings.openaiKey
    case 'gemini': return settings.geminiKey
    case 'grok': return settings.grokKey
    default: return ''
  }
}
