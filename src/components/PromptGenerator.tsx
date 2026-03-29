'use client'
import { useState } from 'react'
import { Settings, getActiveKey } from '@/lib/settings'
import { PromptConfig } from '@/lib/prompts'
import { saveToHistory, loadHistory, toggleFavorite, deleteEntry, exportHistory, HistoryEntry } from '@/lib/history'
import styles from './PromptGenerator.module.css'

interface Props {
  settings: Settings
  generator: 'zimage' | 'nanobanana'
}

const ETHNICITIES = ['any', 'caucasian', 'latina', 'asian', 'black', 'middle eastern', 'indian', 'mixed', 'slavic', 'mediterranean', 'nordic', 'east asian', 'southeast asian']
const AGES = ['18', '19', '20', '21', '22', '23', '24', '25', '26', '27', '28', '29', '30', '32', '35', '38', '40', '45']
const HAIR_COLORS = ['black', 'dark brown', 'brown', 'light brown', 'auburn', 'red', 'strawberry blonde', 'dirty blonde', 'blonde', 'platinum blonde', 'white', 'gray', 'pink', 'blue', 'green', 'purple', 'orange', 'ombre']
const HAIR_LENGTHS = ['shaved', 'very short', 'short', 'ear length', 'chin length', 'shoulder length', 'medium', 'long', 'very long', 'waist length']
const HAIR_STYLES = ['straight', 'wavy', 'curly', 'kinky', 'coily', 'braided', 'ponytail', 'bun', 'updo', 'loose', 'messy', 'sleek', 'layered', 'bangs', 'pixie', 'bob', 'lob']
const EYE_COLORS = ['brown', 'dark brown', 'hazel', 'green', 'blue', 'gray', 'amber', 'light blue', 'teal', 'violet']
const BODY_TYPES = ['slim', 'slender', 'petite', 'athletic', 'fit', 'toned', 'curvy', 'hourglass', 'plus size', 'voluptuous', 'lean', 'muscular']
const BREAST_SIZES = ['flat', 'small', 'medium', 'large', 'very large', 'huge']
const POSES = ['standing', 'sitting', 'lying down', 'kneeling', 'crouching', 'walking', 'leaning against wall', 'seated on chair', 'on bed', 'over shoulder look', 'facing away', 'side profile', 'three-quarter view']
const SETTINGS_LIST = ['studio', 'bedroom', 'living room', 'kitchen', 'bathroom', 'outdoor park', 'urban street', 'beach', 'pool', 'forest', 'rooftop', 'gym', 'office', 'hotel room', 'luxury apartment', 'industrial warehouse']
const LIGHTINGS = ['natural soft', 'golden hour', 'blue hour', 'studio lighting', 'ring light', 'dramatic side light', 'window light', 'backlit', 'neon', 'moody low key', 'high key', 'candlelight', 'sunset']
const CAMERA_ANGLES = ['eye level', 'low angle', 'high angle', 'overhead', 'three-quarter', 'side profile', 'front facing', 'over shoulder', 'close up face', 'full body', 'half body', 'dutch angle']
const CLOTHING_STYLES = ['casual', 'bikini', 'lingerie', 'dress', 'tight dress', 'jeans and top', 'athletic wear', 'swimsuit', 'business attire', 'evening gown', 'crop top', 'shorts', 'skirt', 'nude', 'underwear', 'bra and panties', 'see-through', 'leather outfit', 'lace', 'sundress']
const EXPRESSIONS = ['neutral', 'smile', 'smiling', 'laughing', 'serious', 'sultry', 'seductive', 'surprised', 'shy', 'confident', 'playful', 'mysterious', 'pouty', 'biting lip', 'mouth open']
const MOODS = ['confident', 'playful', 'sensual', 'alluring', 'innocent', 'mysterious', 'dominant', 'submissive', 'candid', 'editorial', 'artistic', 'dreamy', 'intense']

const DEFAULT_CONFIG: PromptConfig = {
  ethnicity: 'caucasian',
  age: '24',
  hairColor: 'brown',
  hairLength: 'long',
  hairStyle: 'wavy',
  eyeColor: 'green',
  bodyType: 'athletic',
  breastSize: 'medium',
  pose: 'standing',
  setting: 'studio',
  lighting: 'natural soft',
  cameraAngle: 'three-quarter',
  clothingStyle: 'casual',
  expression: 'neutral',
  mood: 'confident',
  nsfw: false,
  outputFormat: 'prose',
  extraDetails: '',
}

export default function PromptGenerator({ settings, generator }: Props) {
  const [config, setConfig] = useState<PromptConfig>({
    ...DEFAULT_CONFIG,
    nsfw: settings.nsfwEnabled,
    outputFormat: settings.defaultOutputFormat,
  })
  const [result, setResult] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [history, setHistory] = useState<HistoryEntry[]>(loadHistory)
  const [showHistory, setShowHistory] = useState(false)
  const [historyFilter, setHistoryFilter] = useState<'all' | 'favorites'>('all')

  function upd(patch: Partial<PromptConfig>) {
    setConfig(p => ({ ...p, ...patch }))
  }

  async function generate() {
    const apiKey = getActiveKey(settings)
    if (!apiKey) { setError('No API key — open Settings'); return }

    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/generate-prompt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          generator,
          provider: settings.activeProvider,
          apiKey,
          model: settings.activeModel,
          config: { ...config, nsfw: config.nsfw ?? settings.nsfwEnabled },
        }),
      })
      const data = await res.json()
      if (data.error) throw new Error(data.error)
      setResult(data.result)
      const entry = saveToHistory({ generator, format: config.outputFormat || 'prose', content: data.result })
      setHistory(h => [entry, ...h])
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Generation failed')
    } finally {
      setLoading(false)
    }
  }

  function copyResult() { navigator.clipboard.writeText(result) }

  function handleToggleFav(id: string) { setHistory(toggleFavorite(id)) }
  function handleDelete(id: string) { setHistory(deleteEntry(id)) }
  function handleExport() { exportHistory(history) }

  const filteredHistory = history.filter(h =>
    h.generator === generator && (historyFilter === 'all' || h.favorite)
  )

  return (
    <div className={styles.root}>
      {/* Config panel */}
      <div className={styles.config}>
        <div className={styles.configScroll}>
          <div className={styles.configHeader}>
            <span className={styles.genLabel}>{generator === 'zimage' ? '⚡ Z-IMAGE TURBO' : '🍌 NANO BANANA PRO 3'}</span>
            <button
              className={`${styles.nsfwBadge} ${config.nsfw ? styles.nsfwOn : ''}`}
              onClick={() => upd({ nsfw: !config.nsfw })}
            >{config.nsfw ? '🔴 NSFW' : '⚪ SFW'}</button>
          </div>

          <div className={styles.fields}>
            <Field label="Output Format">
              <div className={styles.btnRow}>
                {(['prose', 'json'] as const).map(f => (
                  <button key={f} className={`${styles.optBtn} ${config.outputFormat === f ? styles.active : ''}`} onClick={() => upd({ outputFormat: f })}>{f.toUpperCase()}</button>
                ))}
              </div>
            </Field>

            <SelectField label="Ethnicity" value={config.ethnicity || ''} options={ETHNICITIES} onChange={v => upd({ ethnicity: v })} />
            <SelectField label="Age" value={config.age || ''} options={AGES} onChange={v => upd({ age: v })} />
            <SelectField label="Hair Color" value={config.hairColor || ''} options={HAIR_COLORS} onChange={v => upd({ hairColor: v })} />
            <SelectField label="Hair Length" value={config.hairLength || ''} options={HAIR_LENGTHS} onChange={v => upd({ hairLength: v })} />
            <SelectField label="Hair Style" value={config.hairStyle || ''} options={HAIR_STYLES} onChange={v => upd({ hairStyle: v })} />
            <SelectField label="Eye Color" value={config.eyeColor || ''} options={EYE_COLORS} onChange={v => upd({ eyeColor: v })} />
            <SelectField label="Body Type" value={config.bodyType || ''} options={BODY_TYPES} onChange={v => upd({ bodyType: v })} />
            {config.nsfw && (
              <SelectField label="Breast Size" value={config.breastSize || ''} options={BREAST_SIZES} onChange={v => upd({ breastSize: v })} />
            )}
            <SelectField label="Clothing" value={config.clothingStyle || ''} options={CLOTHING_STYLES} onChange={v => upd({ clothingStyle: v })} />
            <SelectField label="Pose" value={config.pose || ''} options={POSES} onChange={v => upd({ pose: v })} />
            <SelectField label="Setting" value={config.setting || ''} options={SETTINGS_LIST} onChange={v => upd({ setting: v })} />
            <SelectField label="Lighting" value={config.lighting || ''} options={LIGHTINGS} onChange={v => upd({ lighting: v })} />
            <SelectField label="Camera Angle" value={config.cameraAngle || ''} options={CAMERA_ANGLES} onChange={v => upd({ cameraAngle: v })} />
            <SelectField label="Expression" value={config.expression || ''} options={EXPRESSIONS} onChange={v => upd({ expression: v })} />
            <SelectField label="Mood" value={config.mood || ''} options={MOODS} onChange={v => upd({ mood: v })} />

            <Field label="Extra Details">
              <textarea
                className={styles.extraTextarea}
                value={config.extraDetails || ''}
                onChange={e => upd({ extraDetails: e.target.value })}
                placeholder="Tattoos, accessories, specific details..."
                rows={3}
              />
            </Field>
          </div>
        </div>

        <button className={styles.generateBtn} onClick={generate} disabled={loading}>
          {loading
            ? <><span className="animate-spin" style={{ display: 'inline-block' }}>◌</span> GENERATING…</>
            : '◎ GENERATE NEW'
          }
        </button>
      </div>

      {/* Result + History */}
      <div className={styles.output}>
        <div className={styles.outputHeader}>
          <div className={styles.tabs}>
            <button className={`${styles.tab} ${!showHistory ? styles.tabActive : ''}`} onClick={() => setShowHistory(false)}>OUTPUT</button>
            <button className={`${styles.tab} ${showHistory ? styles.tabActive : ''}`} onClick={() => setShowHistory(true)}>
              HISTORY {filteredHistory.length > 0 && <span className={styles.badge}>{filteredHistory.length}</span>}
            </button>
          </div>
          {result && !showHistory && (
            <button className={styles.copyBtn} onClick={copyResult}>⎘ COPY</button>
          )}
          {showHistory && (
            <div style={{ display: 'flex', gap: 6 }}>
              <button className={`${styles.filterBtn} ${historyFilter === 'all' ? styles.active : ''}`} onClick={() => setHistoryFilter('all')}>ALL</button>
              <button className={`${styles.filterBtn} ${historyFilter === 'favorites' ? styles.active : ''}`} onClick={() => setHistoryFilter('favorites')}>★ FAV</button>
              <button className={styles.exportBtn} onClick={handleExport}>↓ EXPORT</button>
            </div>
          )}
        </div>

        {error && <div className={styles.error}>{error}</div>}

        {!showHistory ? (
          result ? (
            <textarea
              className={`${styles.resultArea} ${config.outputFormat === 'json' ? 'mono' : ''}`}
              value={result}
              onChange={e => setResult(e.target.value)}
            />
          ) : (
            <div className={styles.empty}>
              Configure parameters and click GENERATE NEW
            </div>
          )
        ) : (
          <div className={styles.historyList}>
            {filteredHistory.length === 0 ? (
              <div className={styles.empty}>No history yet</div>
            ) : filteredHistory.map(entry => (
              <div key={entry.id} className={styles.historyItem}>
                <div className={styles.historyMeta}>
                  <span className={styles.historyFormat}>{entry.format.toUpperCase()}</span>
                  <span className={styles.historyTime}>{new Date(entry.timestamp).toLocaleString()}</span>
                  <div style={{ display: 'flex', gap: 4, marginLeft: 'auto' }}>
                    <button
                      className={`${styles.favBtn} ${entry.favorite ? styles.favOn : ''}`}
                      onClick={() => handleToggleFav(entry.id)}
                    >★</button>
                    <button className={styles.useBtn} onClick={() => { setResult(entry.content); setShowHistory(false) }}>USE</button>
                    <button className={styles.delBtn} onClick={() => handleDelete(entry.id)}>✕</button>
                  </div>
                </div>
                <p className={`${styles.historyContent} ${entry.format === 'json' ? 'mono' : ''}`}>
                  {entry.content.slice(0, 200)}{entry.content.length > 200 ? '…' : ''}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className={styles.field}>
      <label className={styles.fieldLabel}>{label}</label>
      {children}
    </div>
  )
}

function SelectField({ label, value, options, onChange }: { label: string; value: string; options: string[]; onChange: (v: string) => void }) {
  return (
    <Field label={label}>
      <select value={value} onChange={e => onChange(e.target.value)}>
        {options.map(o => <option key={o} value={o}>{o}</option>)}
      </select>
    </Field>
  )
}
