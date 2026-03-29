'use client'
import { useState, useCallback, useRef } from 'react'
import { Settings } from '@/lib/settings'
import styles from './ARMscaler.module.css'

interface Props { settings: Settings }

const TASKS = [
  { id: 'superres', label: 'Super Resolution', desc: 'General AI upscaling (Real-ESRGAN)' },
  { id: 'face', label: 'Face Restore', desc: 'Restore & enhance facial features (GFPGAN)' },
  { id: 'denoise', label: 'Denoise', desc: 'Remove noise & grain (SwinIR)' },
]

const SCALES = [1, 2, 4]

const QUALITY_PRESETS = [
  { id: 'turbo', label: 'Turbo', desc: 'Fastest' },
  { id: 'fast', label: 'Fast', desc: 'Quick' },
  { id: 'balanced', label: 'Balanced', desc: 'Default' },
  { id: 'quality', label: 'Quality', desc: 'Best result' },
]

export default function ARMscaler({ settings }: Props) {
  const [imageBase64, setImageBase64] = useState<string | null>(null)
  const [imageDataUrl, setImageDataUrl] = useState<string | null>(null)
  const [mediaType, setMediaType] = useState('image/jpeg')
  const [task, setTask] = useState('superres')
  const [scale, setScale] = useState(2)
  const [quality, setQuality] = useState('balanced')
  const [loading, setLoading] = useState(false)
  const [progress, setProgress] = useState('')
  const [outputUrl, setOutputUrl] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [dragging, setDragging] = useState(false)
  const [comparing, setComparing] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const loadImage = useCallback((file: File) => {
    setMediaType(file.type || 'image/jpeg')
    setOutputUrl(null)
    setError('')
    const reader = new FileReader()
    reader.onload = e => {
      const dataUrl = e.target?.result as string
      setImageDataUrl(dataUrl)
      setImageBase64(dataUrl.split(',')[1])
    }
    reader.readAsDataURL(file)
  }, [])

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault(); setDragging(false)
    const f = e.dataTransfer.files[0]
    if (f?.type.startsWith('image/')) loadImage(f)
  }, [loadImage])

  async function pollReplicate(predictionId: string) {
    const token = settings.replicateToken
    const maxWait = 300000 // 5 min
    const start = Date.now()
    while (Date.now() - start < maxWait) {
      await new Promise(r => setTimeout(r, 3000))
      const res = await fetch(`/api/poll?id=${predictionId}&token=${encodeURIComponent(token)}`)
      const data = await res.json()
      if (data.status === 'succeeded') {
        const url = Array.isArray(data.output) ? data.output[0] : data.output
        return url as string
      }
      if (data.status === 'failed' || data.status === 'canceled') {
        throw new Error(`Processing ${data.status}: ${data.error || ''}`)
      }
      setProgress(`Processing… ${data.status}`)
    }
    throw new Error('Timeout — prediction took too long')
  }

  async function enhance() {
    if (!imageBase64) return
    if (!settings.replicateToken) { setError('Replicate token required — open Settings'); return }

    setLoading(true)
    setProgress('Sending to Replicate…')
    setError('')
    setOutputUrl(null)

    try {
      const res = await fetch('/api/upscale', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64,
          mediaType,
          replicateToken: settings.replicateToken,
          task,
          scale,
          quality,
        }),
      })
      const data = await res.json()
      if (data.error) throw new Error(data.error)

      if (data.outputUrl) {
        setOutputUrl(data.outputUrl)
        setProgress('')
      } else if (data.polling && data.predictionId) {
        setProgress('Queued — waiting for GPU…')
        const url = await pollReplicate(data.predictionId)
        setOutputUrl(url)
        setProgress('')
      }
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Enhancement failed')
      setProgress('')
    } finally {
      setLoading(false)
    }
  }

  async function downloadOutput() {
    if (!outputUrl) return
    const res = await fetch(outputUrl)
    const blob = await res.blob()
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `zarma-upscaled-${Date.now()}.png`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className={styles.root}>
      {/* Left config */}
      <div className={styles.left}>
        {/* Upload */}
        {!imageDataUrl ? (
          <div
            className={`${styles.dropzone} ${dragging ? styles.dragging : ''}`}
            onDragOver={e => { e.preventDefault(); setDragging(true) }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            onClick={() => inputRef.current?.click()}
          >
            <input ref={inputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={e => e.target.files?.[0] && loadImage(e.target.files[0])} />
            <div className={styles.dropIcon}>⬡</div>
            <p className={styles.dropText}>DROP IMAGE<br /><span className={styles.dropSub}>or click to browse</span></p>
          </div>
        ) : (
          <div className={styles.thumbWrap}>
            <img src={imageDataUrl} className={styles.thumb} alt="input" />
            <button className={styles.clearBtn} onClick={() => { setImageBase64(null); setImageDataUrl(null); setOutputUrl(null) }}>↩ NEW</button>
          </div>
        )}

        {/* Task */}
        <div className={styles.group}>
          <div className={styles.groupLabel}>TASK</div>
          {TASKS.map(t => (
            <button key={t.id} className={`${styles.taskBtn} ${task === t.id ? styles.active : ''}`} onClick={() => setTask(t.id)}>
              <span className={styles.taskLabel}>{t.label}</span>
              <span className={styles.taskDesc}>{t.desc}</span>
            </button>
          ))}
        </div>

        {/* Scale */}
        <div className={styles.group}>
          <div className={styles.groupLabel}>UPSCALE FACTOR</div>
          <div className={styles.scaleRow}>
            {SCALES.map(s => (
              <button key={s} className={`${styles.scaleBtn} ${scale === s ? styles.active : ''}`} onClick={() => setScale(s)}>{s}×</button>
            ))}
          </div>
        </div>

        {/* Quality */}
        <div className={styles.group}>
          <div className={styles.groupLabel}>QUALITY PRESET</div>
          <div className={styles.qualityGrid}>
            {QUALITY_PRESETS.map(q => (
              <button key={q.id} className={`${styles.qualBtn} ${quality === q.id ? styles.active : ''}`} onClick={() => setQuality(q.id)}>
                <span>{q.label}</span>
                <span className={styles.qualDesc}>{q.desc}</span>
              </button>
            ))}
          </div>
        </div>

        <button className={styles.enhanceBtn} onClick={enhance} disabled={loading || !imageBase64}>
          {loading ? `${progress || 'Processing…'}` : '◎ ENHANCE'}
        </button>
      </div>

      {/* Right: before/after */}
      <div className={styles.right}>
        <div className={styles.previewHeader}>
          <span className={styles.label}>PREVIEW</span>
          {imageDataUrl && outputUrl && (
            <div style={{ display: 'flex', gap: 6 }}>
              <button className={`${styles.cmpBtn} ${comparing ? styles.active : ''}`} onClick={() => setComparing(p => !p)}>
                {comparing ? 'SHOWING: BEFORE' : 'COMPARE'}
              </button>
              <button className={styles.dlBtn} onClick={downloadOutput}>↓ DOWNLOAD</button>
            </div>
          )}
        </div>

        {error && <div className={styles.error}>{error}</div>}

        <div className={styles.previewArea}>
          {outputUrl && !comparing ? (
            <img src={outputUrl} className={styles.previewImg} alt="enhanced output" />
          ) : imageDataUrl ? (
            <img src={imageDataUrl} className={styles.previewImg} alt="original" />
          ) : (
            <div className={styles.emptyPreview}>
              <span>Upload an image and click ENHANCE</span>
              <span className={styles.emptyNote}>Powered by Replicate — Real-ESRGAN / GFPGAN / SwinIR</span>
            </div>
          )}
          {loading && (
            <div className={styles.loadingOverlay}>
              <div className={styles.spinner} />
              <span>{progress || 'Processing…'}</span>
              <span className={styles.loadNote}>GPU processing via Replicate</span>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
