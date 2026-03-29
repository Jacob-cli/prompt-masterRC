'use client'
import { useState, useCallback, useRef, useEffect } from 'react'
import { Settings } from '@/lib/settings'
import styles from './WatermarkRemover.module.css'

interface Props { settings: Settings }

export default function WatermarkRemover({ settings }: Props) {
  const [imageBase64, setImageBase64] = useState<string | null>(null)
  const [imageDataUrl, setImageDataUrl] = useState<string | null>(null)
  const [mediaType, setMediaType] = useState('image/jpeg')
  const [outputUrl, setOutputUrl] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [progress, setProgress] = useState('')
  const [error, setError] = useState('')
  const [dragging, setDragging] = useState(false)
  const [brushSize, setBrushSize] = useState(30)
  const [isPainting, setIsPainting] = useState(false)
  const [hasMask, setHasMask] = useState(false)

  const canvasRef = useRef<HTMLCanvasElement>(null)
  const maskCanvasRef = useRef<HTMLCanvasElement>(null)
  const imgRef = useRef<HTMLImageElement | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  const loadImage = useCallback((file: File) => {
    setMediaType(file.type || 'image/jpeg')
    setOutputUrl(null)
    setError('')
    setHasMask(false)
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

  // Draw image on canvas and setup mask canvas
  useEffect(() => {
    if (!imageDataUrl || !canvasRef.current || !maskCanvasRef.current) return
    const img = new Image()
    img.onload = () => {
      imgRef.current = img
      const canvas = canvasRef.current!
      const mask = maskCanvasRef.current!
      // Fit to container
      const maxW = containerRef.current?.clientWidth || 800
      const maxH = 500
      const ratio = Math.min(maxW / img.width, maxH / img.height, 1)
      const w = Math.floor(img.width * ratio)
      const h = Math.floor(img.height * ratio)
      canvas.width = w; canvas.height = h
      mask.width = w; mask.height = h
      const ctx = canvas.getContext('2d')!
      ctx.drawImage(img, 0, 0, w, h)
      // Clear mask
      const mctx = mask.getContext('2d')!
      mctx.clearRect(0, 0, w, h)
    }
    img.src = imageDataUrl
  }, [imageDataUrl])

  function getPos(e: React.MouseEvent | React.TouchEvent, canvas: HTMLCanvasElement) {
    const rect = canvas.getBoundingClientRect()
    const scaleX = canvas.width / rect.width
    const scaleY = canvas.height / rect.height
    if ('touches' in e) {
      const touch = e.touches[0]
      return {
        x: (touch.clientX - rect.left) * scaleX,
        y: (touch.clientY - rect.top) * scaleY,
      }
    }
    return {
      x: ((e as React.MouseEvent).clientX - rect.left) * scaleX,
      y: ((e as React.MouseEvent).clientY - rect.top) * scaleY,
    }
  }

  function paint(e: React.MouseEvent | React.TouchEvent) {
    if (!isPainting || !maskCanvasRef.current || !canvasRef.current) return
    const mask = maskCanvasRef.current
    const mctx = mask.getContext('2d')!
    const pos = getPos(e, mask)

    mctx.globalCompositeOperation = 'source-over'
    mctx.fillStyle = 'rgba(255, 107, 53, 0.7)'
    mctx.beginPath()
    mctx.arc(pos.x, pos.y, brushSize / 2, 0, Math.PI * 2)
    mctx.fill()

    // Composite image + mask on display canvas
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')!
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    if (imgRef.current) ctx.drawImage(imgRef.current, 0, 0, canvas.width, canvas.height)
    ctx.drawImage(mask, 0, 0)
    setHasMask(true)
  }

  function clearMask() {
    if (!maskCanvasRef.current || !canvasRef.current || !imgRef.current) return
    const mask = maskCanvasRef.current
    const mctx = mask.getContext('2d')!
    mctx.clearRect(0, 0, mask.width, mask.height)
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')!
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(imgRef.current, 0, 0, canvas.width, canvas.height)
    setHasMask(false)
  }

  function getMaskBase64(): string {
    if (!maskCanvasRef.current) return ''
    const mask = maskCanvasRef.current
    const tmp = document.createElement('canvas')
    tmp.width = mask.width; tmp.height = mask.height
    const ctx = tmp.getContext('2d')!
    // White mask on black background (LaMa format)
    ctx.fillStyle = '#000'
    ctx.fillRect(0, 0, tmp.width, tmp.height)
    ctx.drawImage(mask, 0, 0)
    // Make painted area white
    const imageData = ctx.getImageData(0, 0, tmp.width, tmp.height)
    for (let i = 0; i < imageData.data.length; i += 4) {
      const r = imageData.data[i]
      const a = imageData.data[i + 3]
      if (a > 20 && r > 50) {
        imageData.data[i] = 255
        imageData.data[i + 1] = 255
        imageData.data[i + 2] = 255
        imageData.data[i + 3] = 255
      } else {
        imageData.data[i] = 0
        imageData.data[i + 1] = 0
        imageData.data[i + 2] = 0
        imageData.data[i + 3] = 255
      }
    }
    ctx.putImageData(imageData, 0, 0)
    return tmp.toDataURL('image/png').split(',')[1]
  }

  async function pollReplicate(predictionId: string) {
    const token = settings.replicateToken
    const start = Date.now()
    while (Date.now() - start < 300000) {
      await new Promise(r => setTimeout(r, 3000))
      const res = await fetch(`/api/poll?id=${predictionId}&token=${encodeURIComponent(token)}`)
      const data = await res.json()
      if (data.status === 'succeeded') {
        const url = Array.isArray(data.output) ? data.output[0] : data.output
        return url as string
      }
      if (data.status === 'failed' || data.status === 'canceled') throw new Error(`Prediction ${data.status}`)
      setProgress(`Processing… ${data.status}`)
    }
    throw new Error('Timeout')
  }

  async function removeWatermark() {
    if (!imageBase64 || !hasMask) return
    if (!settings.replicateToken) { setError('Replicate token required — open Settings'); return }

    setLoading(true)
    setProgress('Sending to LaMa…')
    setError('')

    try {
      const maskBase64 = getMaskBase64()
      const res = await fetch('/api/remove-watermark', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64,
          maskBase64,
          mediaType,
          replicateToken: settings.replicateToken,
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
      setError(e instanceof Error ? e.message : 'Removal failed')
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
    a.href = url; a.download = `zarma-cleaned-${Date.now()}.png`; a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className={styles.root}>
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
            <div className={styles.dropIcon}>⊘</div>
            <p className={styles.dropText}>DROP IMAGE<br /><span className={styles.dropSub}>or click to browse</span></p>
          </div>
        ) : (
          <button className={styles.newBtn} onClick={() => { setImageBase64(null); setImageDataUrl(null); setOutputUrl(null); setHasMask(false) }}>↩ NEW IMAGE</button>
        )}

        {imageDataUrl && (
          <>
            <div className={styles.brushGroup}>
              <label className={styles.groupLabel}>BRUSH SIZE — {brushSize}px</label>
              <input type="range" min={5} max={120} value={brushSize} onChange={e => setBrushSize(Number(e.target.value))} />
            </div>

            <div className={styles.instructions}>
              <span className={styles.instrTitle}>HOW TO USE</span>
              <p>Paint over watermarks/text with your brush. The orange overlay shows what will be removed. Then click REMOVE.</p>
            </div>

            <div style={{ display: 'flex', gap: 6 }}>
              <button className={styles.clearBtn} onClick={clearMask} disabled={!hasMask}>CLEAR MASK</button>
              <button
                className={styles.removeBtn}
                onClick={removeWatermark}
                disabled={loading || !hasMask}
              >
                {loading ? progress || 'Processing…' : '◎ REMOVE'}
              </button>
            </div>

            {outputUrl && (
              <button className={styles.dlBtn} onClick={downloadOutput}>↓ DOWNLOAD RESULT</button>
            )}
          </>
        )}

        {error && <div className={styles.error}>{error}</div>}
      </div>

      {/* Canvas area */}
      <div className={styles.right} ref={containerRef}>
        <div className={styles.canvasHeader}>
          <span className={styles.label}>{outputUrl ? 'RESULT' : 'PAINT MASK'}</span>
          {imageDataUrl && outputUrl && (
            <div style={{ display: 'flex', gap: 6 }}>
              <button className={styles.switchBtn} onClick={() => setOutputUrl(null)}>EDIT AGAIN</button>
            </div>
          )}
        </div>

        <div className={styles.canvasWrap}>
          {outputUrl ? (
            <img src={outputUrl} className={styles.outputImg} alt="cleaned" />
          ) : imageDataUrl ? (
            <>
              <canvas
                ref={canvasRef}
                className={styles.canvas}
                style={{ cursor: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='${brushSize}' height='${brushSize}'%3E%3Ccircle cx='${brushSize/2}' cy='${brushSize/2}' r='${brushSize/2-1}' fill='rgba(255,107,53,0.5)' stroke='%23ff6b35' stroke-width='1'/%3E%3C/svg%3E") ${brushSize/2} ${brushSize/2}, crosshair` }}
                onMouseDown={e => { setIsPainting(true); paint(e) }}
                onMouseMove={paint}
                onMouseUp={() => setIsPainting(false)}
                onMouseLeave={() => setIsPainting(false)}
                onTouchStart={e => { setIsPainting(true); paint(e) }}
                onTouchMove={paint}
                onTouchEnd={() => setIsPainting(false)}
              />
              <canvas ref={maskCanvasRef} style={{ display: 'none' }} />
              {loading && (
                <div className={styles.loadingOverlay}>
                  <div className={styles.spinner} />
                  <span>{progress || 'Processing…'}</span>
                  <span className={styles.loadNote}>AI inpainting via LaMa on Replicate</span>
                </div>
              )}
            </>
          ) : (
            <div className={styles.emptyCanvas}>
              <span>Upload an image to begin</span>
              <span className={styles.emptyNote}>Draw over areas to remove, then click REMOVE</span>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
