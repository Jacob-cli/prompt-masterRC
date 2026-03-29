// src/app/api/analyze/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { callLLM, Provider } from '@/lib/llm'
import { buildImageAnalysisPrompt, buildConversionPrompt } from '@/lib/prompts'

export const maxDuration = 60

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const {
      imageBase64,
      mediaType = 'image/jpeg',
      provider,
      apiKey,
      model,
      format = 'prose',
      mode = 'analyze', // 'analyze' | 'convert'
      existingDescription,
      jsonExample,
    } = body

    if (!provider || !apiKey) {
      return NextResponse.json({ error: 'Provider and API key required' }, { status: 400 })
    }

    let messages

    if (mode === 'convert' && existingDescription) {
      // Format conversion - no image needed
      const conversionPrompt = buildConversionPrompt(existingDescription, format)
      messages = [{ role: 'user' as const, content: conversionPrompt }]
    } else {
      if (!imageBase64) {
        return NextResponse.json({ error: 'Image required for analysis' }, { status: 400 })
      }

      const systemPrompt = buildImageAnalysisPrompt(format, jsonExample)

      messages = [
        {
          role: 'user' as const,
          content: [
            {
              type: 'image_base64' as const,
              base64: imageBase64,
              mediaType,
            },
            {
              type: 'text' as const,
              text: systemPrompt,
            },
          ],
        },
      ]
    }

    const result = await callLLM({
      provider: provider as Provider,
      apiKey,
      model,
      messages,
      maxTokens: 2048,
      temperature: 0.3,
    })

    return NextResponse.json({ result })
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    console.error('Analyze error:', message)
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
