'use client'
import { useState, useEffect } from 'react'
import { Settings, loadSettings, saveSettings, DEFAULTS } from '@/lib/settings'
import { PROVIDERS } from '@/lib/llm'
import styles from './SettingsPanel.module.css'

interface Props {
  onClose: () => void
  onChange: (s: Settings) => void
}

export default function SettingsPanel({ onClose, onChange }: Props) {
  const [s, setS] = useState<Settings>(DEFAULTS)
  const [saved, setSaved] = useState(false)

  useEffect(() => { setS(loadSettings()) }, [])

  function update(patch: Partial<Settings>) {
    setS(prev => ({ ...prev, ...patch }))
    setSaved(false)
  }

  function handleSave() {
    const next = saveSettings(s)
    onChange(next)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  return (
    <div className={styles.overlay} onClick={e => e.target === e.currentTarget && onClose()}>
      <div className={styles.panel}>
        <div className={styles.header}>
          <span className={styles.title}>⚙ SETTINGS</span>
          <button className={styles.close} onClick={onClose}>✕</button>
        </div>

        <div className={styles.body}>
          {/* Active Provider */}
          <section className={styles.section}>
            <h3 className={styles.sectionTitle}>Active LLM Provider</h3>
            <div className={styles.providerGrid}>
              {PROVIDERS.map(p => (
                <button
                  key={p.id}
                  className={`${styles.providerBtn} ${s.activeProvider === p.id ? styles.active : ''}`}
                  onClick={() => {
                    const firstModel = p.models[0].id
                    update({ activeProvider: p.id as Settings['activeProvider'], activeModel: firstModel })
                  }}
                >
                  {p.name}
                </button>
              ))}
            </div>
          </section>

          {/* Model selector */}
          <section className={styles.section}>
            <h3 className={styles.sectionTitle}>Model</h3>
            <select
              value={s.activeModel}
              onChange={e => update({ activeModel: e.target.value })}
            >
              {PROVIDERS.find(p => p.id === s.activeProvider)?.models.map(m => (
                <option key={m.id} value={m.id}>{m.name}{!m.vision ? ' (text only)' : ''}</option>
              ))}
            </select>
          </section>

          {/* API Keys */}
          <section className={styles.section}>
            <h3 className={styles.sectionTitle}>API Keys — stored in your browser only</h3>
            <div className={styles.keyGrid}>
              <KeyField label="Anthropic (Claude)" value={s.claudeKey} onChange={v => update({ claudeKey: v })} placeholder="sk-ant-..." />
              <KeyField label="OpenAI (GPT-4o)" value={s.openaiKey} onChange={v => update({ openaiKey: v })} placeholder="sk-..." />
              <KeyField label="Google (Gemini)" value={s.geminiKey} onChange={v => update({ geminiKey: v })} placeholder="AIza..." />
              <KeyField label="xAI (Grok)" value={s.grokKey} onChange={v => update({ grokKey: v })} placeholder="xai-..." />
              <KeyField label="Replicate (Upscale + WM Removal)" value={s.replicateToken} onChange={v => update({ replicateToken: v })} placeholder="r8_..." />
            </div>
          </section>

          {/* Preferences */}
          <section className={styles.section}>
            <h3 className={styles.sectionTitle}>Preferences</h3>
            <div className={styles.prefRow}>
              <label>Default Output Format</label>
              <div className={styles.toggle2}>
                {(['prose', 'json'] as const).map(f => (
                  <button
                    key={f}
                    className={`${styles.toggleBtn} ${s.defaultOutputFormat === f ? styles.active : ''}`}
                    onClick={() => update({ defaultOutputFormat: f })}
                  >{f.toUpperCase()}</button>
                ))}
              </div>
            </div>
            <div className={styles.prefRow}>
              <label>NSFW Mode</label>
              <button
                className={`${styles.nsfwToggle} ${s.nsfwEnabled ? styles.nsfwOn : ''}`}
                onClick={() => update({ nsfwEnabled: !s.nsfwEnabled })}
              >
                {s.nsfwEnabled ? '🔴 ENABLED' : '⚪ DISABLED'}
              </button>
            </div>
          </section>

          {/* JSON Example */}
          <section className={styles.section}>
            <h3 className={styles.sectionTitle}>Custom JSON Example (optional)</h3>
            <p className={styles.hint}>Paste your desired JSON structure — the LLM will follow this format for all JSON outputs. Equivalent to the original json_examples.txt.</p>
            <textarea
              className={styles.jsonArea}
              value={s.jsonExample}
              onChange={e => update({ jsonExample: e.target.value })}
              placeholder={`{\n  "subject": { "age": "22", "hair": "blonde" },\n  "pose": "standing",\n  "background": "studio"\n}`}
              rows={8}
            />
          </section>
        </div>

        <div className={styles.footer}>
          <button className={styles.saveBtn} onClick={handleSave}>
            {saved ? '✓ SAVED' : 'SAVE SETTINGS'}
          </button>
          <p className={styles.hint}>Keys never leave your browser — sent directly to provider APIs via Next.js edge functions.</p>
        </div>
      </div>
    </div>
  )
}

function KeyField({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (v: string) => void; placeholder: string }) {
  const [show, setShow] = useState(false)
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      <label>{label}</label>
      <div style={{ display: 'flex', gap: 6 }}>
        <input
          type={show ? 'text' : 'password'}
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder={placeholder}
          style={{ flex: 1 }}
        />
        <button
          onClick={() => setShow(p => !p)}
          style={{ background: 'var(--bg4)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '0 10px', color: 'var(--text2)', fontSize: 11 }}
        >{show ? 'HIDE' : 'SHOW'}</button>
      </div>
    </div>
  )
}
