// src/app/api/upscale/route.ts
import { NextRequest, NextResponse } from 'next/server'

export const maxDuration = 60

// Replicate models mapping original zArma tasks to hosted equivalents
const REPLICATE_MODELS = {
  // Super resolution - closest to DiffBIR
  superres: 'nightmareai/real-esrgan:f121d640bd286e1fdc67f9799164c1d5be36ff74576ee2d209394e51e4ef28a6',
  // Face restoration - GFPGAN
  face: 'tencentarc/gfpgan:9283608cc6b7be6b65a8e44983db012355f829a539ad9f016a1a90399c9f73',
  // Denoise + upscale - SwinIR
  denoise: 'cjwbw/swinir:660d922d33153019e8c263a3bba265de882e7f4f70396546b6c9ce94b817b4f',
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const {
      imageBase64,
      mediaType = 'image/jpeg',
      replicateToken,
      task = 'superres', // 'superres' | 'face' | 'denoise'
      scale = 2,
      quality = 'balanced', // 'turbo' | 'fast' | 'balanced' | 'quality'
    } = body

    if (!replicateToken) {
      return NextResponse.json({ error: 'Replicate API token required' }, { status: 400 })
    }
    if (!imageBase64) {
      return NextResponse.json({ error: 'Image required' }, { status: 400 })
    }

    const dataUrl = `data:${mediaType};base64,${imageBase64}`
    const modelVersion = REPLICATE_MODELS[task as keyof typeof REPLICATE_MODELS] || REPLICATE_MODELS.superres

    // Quality → denoising strength mapping
    const denoiseStrengthMap: Record<string, number> = {
      turbo: 0.3,
      fast: 0.5,
      balanced: 0.7,
      quality: 0.9,
    }
    const denoiseStrength = denoiseStrengthMap[quality] ?? 0.7

    // Build input per model
    let input: Record<string, unknown>
    if (task === 'face') {
      input = { img: dataUrl, version: 'v1.4', scale }
    } else if (task === 'denoise') {
      input = {
        image: dataUrl,
        task_type: 'real_sr',
        scale,
        noise: 15,
      }
    } else {
      // real-esrgan
      input = {
        image: dataUrl,
        scale,
        face_enhance: false,
      }
    }

    // Start prediction
    const startRes = await fetch('https://api.replicate.com/v1/predictions', {
      method: 'POST',
      headers: {
        Authorization: `Token ${replicateToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ version: modelVersion.split(':')[1], input }),
    })

    if (!startRes.ok) {
      const err = await startRes.text()
      throw new Error(`Replicate start error ${startRes.status}: ${err}`)
    }

    const prediction = await startRes.json()

    // Poll for result (max 55s to stay under Vercel 60s limit)
    const startTime = Date.now()
    while (Date.now() - startTime < 55000) {
      await new Promise(r => setTimeout(r, 2000))

      const pollRes = await fetch(`https://api.replicate.com/v1/predictions/${prediction.id}`, {
        headers: { Authorization: `Token ${replicateToken}` },
      })
      const pollData = await pollRes.json()

      if (pollData.status === 'succeeded') {
        const outputUrl = Array.isArray(pollData.output) ? pollData.output[0] : pollData.output
        return NextResponse.json({ outputUrl, predictionId: prediction.id })
      }

      if (pollData.status === 'failed' || pollData.status === 'canceled') {
        throw new Error(`Replicate prediction ${pollData.status}: ${pollData.error || 'Unknown'}`)
      }
    }

    // Return prediction ID so client can poll independently if timeout
    return NextResponse.json({
      predictionId: prediction.id,
      polling: true,
      message: 'Processing - use predictionId to poll /api/upscale/status',
    })
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    console.error('Upscale error:', message)
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
