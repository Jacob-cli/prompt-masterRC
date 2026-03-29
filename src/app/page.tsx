'use client'
import { useState, useEffect } from 'react'
import { Toaster } from 'react-hot-toast'
import { Settings, loadSettings } from '@/lib/settings'
import SettingsPanel from '@/components/SettingsPanel'
import ImageAnalysis from '@/components/ImageAnalysis'
import PromptGenerator from '@/components/PromptGenerator'
import ARMscaler from '@/components/ARMscaler'
import WatermarkRemover from '@/components/WatermarkRemover'
import styles from './page.module.css'

type Tab = 'analyze' | 'zimage' | 'nanobanana' | 'armscaler' | 'wmremover'

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'analyze',    label: 'Image Analysis',      icon: '◎' },
  { id: 'zimage',     label: 'Z-Image Turbo',        icon: '⚡' },
  { id: 'nanobanana', label: 'Nano Banana Pro 3',    icon: '🍌' },
  { id: 'armscaler',  label: 'ARMscaler',            icon: '⬡' },
  { id: 'wmremover',  label: 'WM Remover',           icon: '⊘' },
]

const PROVIDER_LABELS: Record<string, string> = {
  claude: 'Claude',
  gpt4o:  'GPT-4o',
  gemini: 'Gemini',
  grok:   'Grok',
}

export default function Home() {
  const [tab, setTab] = useState<Tab>('analyze')
  const [settings, setSettings] = useState<Settings | null>(null)
  const [showSettings, setShowSettings] = useState(false)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setSettings(loadSettings())
    setMounted(true)
  }, [])

  if (!mounted || !settings) return null

  const hasKey = (() => {
    switch (settings.activeProvider) {
      case 'claude':  return !!settings.claudeKey
      case 'gpt4o':   return !!settings.openaiKey
      case 'gemini':  return !!settings.geminiKey
      case 'grok':    return !!settings.grokKey
      default:        return false
    }
  })()

  return (
    <div className={styles.app}>
      <Toaster position="bottom-right" toastOptions={{ style: { background: 'var(--bg3)', color: 'var(--text)', border: '1px solid var(--border)' } }} />

      {/* Header */}
      <header className={styles.header}>
        <div className={styles.logo}>
          <span className={styles.logoZ}>z</span>
          <span className={styles.logoArma}>Arma</span>
          <span className={styles.logoStudio}>Studio</span>
        </div>

        <div className={styles.headerMid}>
          {/* Status indicators */}
          <div className={styles.statusRow}>
            <span className={`${styles.statusDot} ${hasKey ? styles.dotGreen : styles.dotRed}`} />
            <span className={styles.statusText}>
              {PROVIDER_LABELS[settings.activeProvider]} · {settings.activeModel}
            </span>
            {settings.replicateToken && (
              <>
                <span className={styles.statusSep}>|</span>
                <span className={`${styles.statusDot} ${styles.dotGreen}`} />
                <span className={styles.statusText}>Replicate</span>
              </>
            )}
            {settings.nsfwEnabled && (
              <>
                <span className={styles.statusSep}>|</span>
                <span className={styles.nsfwBadge}>NSFW</span>
              </>
            )}
          </div>
        </div>

        <div className={styles.headerRight}>
          {!hasKey && (
            <span className={styles.noKeyWarn}>⚠ No API key</span>
          )}
          <button className={styles.settingsBtn} onClick={() => setShowSettings(true)}>
            ⚙ SETTINGS
          </button>
        </div>
      </header>

      {/* Tab bar */}
      <nav className={styles.tabBar}>
        {TABS.map(t => (
          <button
            key={t.id}
            className={`${styles.tabBtn} ${tab === t.id ? styles.tabActive : ''}`}
            onClick={() => setTab(t.id)}
          >
            <span className={styles.tabIcon}>{t.icon}</span>
            <span className={styles.tabLabel}>{t.label}</span>
          </button>
        ))}
      </nav>

      {/* Content */}
      <main className={styles.main}>
        {tab === 'analyze'    && <ImageAnalysis    settings={settings} />}
        {tab === 'zimage'     && <PromptGenerator  settings={settings} generator="zimage" />}
        {tab === 'nanobanana' && <PromptGenerator  settings={settings} generator="nanobanana" />}
        {tab === 'armscaler'  && <ARMscaler         settings={settings} />}
        {tab === 'wmremover'  && <WatermarkRemover  settings={settings} />}
      </main>

      {showSettings && (
        <SettingsPanel
          onClose={() => setShowSettings(false)}
          onChange={next => { setSettings(next); setShowSettings(false) }}
        />
      )}
    </div>
  )
}
