'use client'
import { useState, useCallback, useRef } from 'react'
import { Settings, getActiveKey } from '@/lib/settings'
import { saveToHistory } from '@/lib/history'
import styles from './ImageAnalysis.module.css'

interface Props { settings: Settings }

export default function ImageAnalysis({ settings }: Props) {
  const [imageBase64, setImageBase64] = useState<string | null>(null)
  const [imageDataUrl, setImageDataUrl] = useState<string | null>(null)
  const [mediaType, setMediaType] = useState('image/jpeg')
  const [result, setResult] = useState('')
  const [format, setFormat] = useState<'prose' | 'json'>(settings.defaultOutputFormat)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [dragging, setDragging] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const loadImage = useCallback((file: File) => {
    const mt = file.type || 'image/jpeg'
    setMediaType(mt)
    setResult('')
    setError('')
    const reader = new FileReader()
    reader.onload = e => {
      const dataUrl = e.target?.result as string
      setImageDataUrl(dataUrl)
      const base64 = dataUrl.split(',')[1]
      setImageBase64(base64)
    }
    reader.readAsDataURL(file)
  }, [])

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer.files[0]
    if (file && file.type.startsWith('image/')) loadImage(file)
  }, [loadImage])

  async function analyze(targetFormat = format) {
    if (!imageBase64) return
    const apiKey = getActiveKey(settings)
    if (!apiKey) { setError('No API key set — open Settings'); return }

    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64,
          mediaType,
          provider: settings.activeProvider,
          apiKey,
          model: settings.activeModel,
          format: targetFormat,
          mode: 'analyze',
          jsonExample: settings.jsonExample || undefined,
        }),
      })
      const data = await res.json()
      if (data.error) throw new Error(data.error)
      setResult(data.result)
      saveToHistory({ generator: 'image-to-prompt', format: targetFormat, content: data.result })
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Analysis failed')
    } finally {
      setLoading(false)
    }
  }

  async function regen(targetFormat: 'prose' | 'json') {
    if (!result && !imageBase64) return
    const apiKey = getActiveKey(settings)
    if (!apiKey) { setError('No API key set — open Settings'); return }

    setFormat(targetFormat)
    setLoading(true)
    setError('')
    try {
      // If we have existing result, convert it; otherwise re-analyze image
      const mode = result ? 'convert' : 'analyze'
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: mode === 'analyze' ? imageBase64 : undefined,
          mediaType,
          provider: settings.activeProvider,
          apiKey,
          model: settings.activeModel,
          format: targetFormat,
          mode,
          existingDescription: mode === 'convert' ? result : undefined,
          jsonExample: settings.jsonExample || undefined,
        }),
      })
      const data = await res.json()
      if (data.error) throw new Error(data.error)
      setResult(data.result)
      saveToHistory({ generator: 'image-to-prompt', format: targetFormat, content: data.result })
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Conversion failed')
    } finally {
      setLoading(false)
    }
  }

  function copyResult() {
    navigator.clipboard.writeText(result)
  }

  function newImage() {
    setImageBase64(null)
    setImageDataUrl(null)
    setResult('')
    setError('')
  }

  return (
    <div className={styles.root}>
      {/* Left: Upload */}
      <div className={styles.left}>
        {!imageDataUrl ? (
          <div
            className={`${styles.dropzone} ${dragging ? styles.dragging : ''}`}
            onDragOver={e => { e.preventDefault(); setDragging(true) }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            onClick={() => inputRef.current?.click()}
          >
            <input ref={inputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={e => e.target.files?.[0] && loadImage(e.target.files[0])} />
            <div className={styles.dropIcon}>⊕</div>
            <p className={styles.dropText}>DROP IMAGE<br /><span className={styles.dropSub}>or click to browse</span></p>
          </div>
        ) : (
          <div className={styles.imagePreview}>
            <img src={imageDataUrl} alt="uploaded" className={styles.previewImg} />
            <button className={styles.newImageBtn} onClick={newImage}>↩ NEW IMAGE</button>
          </div>
        )}

        {imageBase64 && (
          <div className={styles.controls}>
            <div className={styles.formatRow}>
              <span className={styles.label}>FORMAT</span>
              <div className={styles.fmtBtns}>
                {(['prose', 'json'] as const).map(f => (
                  <button key={f} className={`${styles.fmtBtn} ${format === f ? styles.active : ''}`} onClick={() => { setFormat(f); if (result) regen(f) }}>
                    {f.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>
            <button className={styles.analyzeBtn} onClick={() => analyze(format)} disabled={loading}>
              {loading ? <span className="animate-spin" style={{ display: 'inline-block' }}>◌</span> : '◎'} ANALYZE IMAGE
            </button>
            {result && (
              <button className={styles.regenBtn} onClick={() => analyze(format)} disabled={loading}>
                ↻ REGEN
              </button>
            )}
          </div>
        )}
      </div>

      {/* Right: Result */}
      <div className={styles.right}>
        <div className={styles.resultHeader}>
          <span className={styles.label}>OUTPUT — {format.toUpperCase()}</span>
          {result && (
            <div style={{ display: 'flex', gap: 6 }}>
              <button className={styles.copyBtn} onClick={copyResult}>⎘ COPY</button>
            </div>
          )}
        </div>

        {error && <div className={styles.error}>{error}</div>}

        {loading && !result && (
          <div className={styles.loadingState}>
            <div className={styles.loadingDot} />
            <span>Analyzing with {settings.activeProvider}…</span>
          </div>
        )}

        {result ? (
          <textarea
            className={`${styles.resultArea} ${format === 'json' ? 'mono' : ''}`}
            value={result}
            onChange={e => setResult(e.target.value)}
            readOnly={false}
          />
        ) : (
          !loading && (
            <div className={styles.emptyState}>
              Upload an image and click ANALYZE IMAGE to generate a detailed prompt description.
              {'\n\n'}Toggle between PROSE and JSON format. Use REGEN to convert between formats.
            </div>
          )
        )}
      </div>
    </div>
  )
}
