// src/app/api/generate-prompt/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { callLLM, Provider } from '@/lib/llm'
import { buildZImageTurboPrompt, buildNanoBananaPrompt, PromptConfig } from '@/lib/prompts'

export const maxDuration = 60

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const {
      generator, // 'zimage' | 'nanobanana'
      provider,
      apiKey,
      model,
      config,
    }: {
      generator: 'zimage' | 'nanobanana'
      provider: Provider
      apiKey: string
      model?: string
      config: PromptConfig
    } = body

    if (!provider || !apiKey) {
      return NextResponse.json({ error: 'Provider and API key required' }, { status: 400 })
    }

    const systemPrompt =
      generator === 'nanobanana'
        ? buildNanoBananaPrompt(config)
        : buildZImageTurboPrompt(config)

    const result = await callLLM({
      provider,
      apiKey,
      model,
      messages: [{ role: 'user', content: systemPrompt }],
      maxTokens: 2048,
      temperature: 0.85,
    })

    return NextResponse.json({ result })
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    console.error('Generate prompt error:', message)
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
