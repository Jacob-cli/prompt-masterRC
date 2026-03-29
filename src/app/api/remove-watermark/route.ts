// src/app/api/remove-watermark/route.ts
import { NextRequest, NextResponse } from 'next/server'

export const maxDuration = 60

// LaMa inpainting model on Replicate
const LAMA_MODEL = 'andreasjansson/lama-inpainting:e441a8af7b06dcb364fd9f9de32d204fd9b4556f4e05a2e37e7e547af38f2ea6'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const {
      imageBase64,
      maskBase64,
      mediaType = 'image/jpeg',
      replicateToken,
    } = body

    if (!replicateToken) {
      return NextResponse.json({ error: 'Replicate API token required' }, { status: 400 })
    }
    if (!imageBase64 || !maskBase64) {
      return NextResponse.json({ error: 'Image and mask required' }, { status: 400 })
    }

    const imageDataUrl = `data:${mediaType};base64,${imageBase64}`
    const maskDataUrl = `data:image/png;base64,${maskBase64}`

    const startRes = await fetch('https://api.replicate.com/v1/predictions', {
      method: 'POST',
      headers: {
        Authorization: `Token ${replicateToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        version: LAMA_MODEL.split(':')[1],
        input: {
          image: imageDataUrl,
          mask: maskDataUrl,
        },
      }),
    })

    if (!startRes.ok) {
      const err = await startRes.text()
      throw new Error(`Replicate error ${startRes.status}: ${err}`)
    }

    const prediction = await startRes.json()

    // Poll
    const startTime = Date.now()
    while (Date.now() - startTime < 55000) {
      await new Promise(r => setTimeout(r, 2000))

      const pollRes = await fetch(`https://api.replicate.com/v1/predictions/${prediction.id}`, {
        headers: { Authorization: `Token ${replicateToken}` },
      })
      const pollData = await pollRes.json()

      if (pollData.status === 'succeeded') {
        const outputUrl = Array.isArray(pollData.output) ? pollData.output[0] : pollData.output
        return NextResponse.json({ outputUrl })
      }

      if (pollData.status === 'failed' || pollData.status === 'canceled') {
        throw new Error(`Prediction ${pollData.status}: ${pollData.error || 'Unknown'}`)
      }
    }

    return NextResponse.json({
      predictionId: prediction.id,
      polling: true,
    })
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    console.error('Watermark removal error:', message)
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
