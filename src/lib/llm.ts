// src/lib/llm.ts
// Unified LLM router for all providers

export type Provider = 'claude' | 'gpt4o' | 'gemini' | 'grok'

export interface LLMMessage {
  role: 'system' | 'user' | 'assistant'
  content: string | ContentPart[]
}

export interface ContentPart {
  type: 'text' | 'image_url' | 'image_base64'
  text?: string
  image_url?: { url: string }
  base64?: string
  mediaType?: string
}

export interface LLMOptions {
  provider: Provider
  apiKey: string
  model?: string
  messages: LLMMessage[]
  maxTokens?: number
  temperature?: number
  systemPrompt?: string
}

export async function callLLM(opts: LLMOptions): Promise<string> {
  switch (opts.provider) {
    case 'claude':
      return callClaude(opts)
    case 'gpt4o':
      return callOpenAI(opts)
    case 'gemini':
      return callGemini(opts)
    case 'grok':
      return callGrok(opts)
    default:
      throw new Error(`Unknown provider: ${opts.provider}`)
  }
}

// ─── Claude ──────────────────────────────────────────────────────────────────
async function callClaude(opts: LLMOptions): Promise<string> {
  const model = opts.model || 'claude-opus-4-5'
  const messages = opts.messages.filter(m => m.role !== 'system')
  const systemMsg = opts.messages.find(m => m.role === 'system')

  const formattedMessages = messages.map(m => ({
    role: m.role as 'user' | 'assistant',
    content: formatClaudeContent(m.content),
  }))

  const body: Record<string, unknown> = {
    model,
    max_tokens: opts.maxTokens || 2048,
    messages: formattedMessages,
  }
  if (systemMsg) body.system = typeof systemMsg.content === 'string' ? systemMsg.content : ''

  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'x-api-key': opts.apiKey,
      'anthropic-version': '2023-06-01',
      'content-type': 'application/json',
    },
    body: JSON.stringify(body),
  })
  if (!res.ok) {
    const err = await res.text()
    throw new Error(`Claude API error ${res.status}: ${err}`)
  }
  const data = await res.json()
  return data.content?.[0]?.text || ''
}

function formatClaudeContent(content: string | ContentPart[]) {
  if (typeof content === 'string') return content
  return content.map(part => {
    if (part.type === 'text') return { type: 'text', text: part.text }
    if (part.type === 'image_base64') {
      return {
        type: 'image',
        source: { type: 'base64', media_type: part.mediaType || 'image/jpeg', data: part.base64 },
      }
    }
    if (part.type === 'image_url') {
      return {
        type: 'image',
        source: { type: 'url', url: part.image_url?.url },
      }
    }
    return { type: 'text', text: '' }
  })
}

// ─── OpenAI (GPT-4o) ──────────────────────────────────────────────────────────
async function callOpenAI(opts: LLMOptions): Promise<string> {
  const model = opts.model || 'gpt-4o'
  const messages = opts.messages.map(m => ({
    role: m.role,
    content: formatOpenAIContent(m.content),
  }))

  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${opts.apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model,
      messages,
      max_tokens: opts.maxTokens || 2048,
      temperature: opts.temperature ?? 0.7,
    }),
  })
  if (!res.ok) {
    const err = await res.text()
    throw new Error(`OpenAI API error ${res.status}: ${err}`)
  }
  const data = await res.json()
  return data.choices?.[0]?.message?.content || ''
}

function formatOpenAIContent(content: string | ContentPart[]) {
  if (typeof content === 'string') return content
  return content.map(part => {
    if (part.type === 'text') return { type: 'text', text: part.text }
    if (part.type === 'image_base64') {
      return {
        type: 'image_url',
        image_url: { url: `data:${part.mediaType || 'image/jpeg'};base64,${part.base64}` },
      }
    }
    if (part.type === 'image_url') return { type: 'image_url', image_url: part.image_url }
    return { type: 'text', text: '' }
  })
}

// ─── Gemini ───────────────────────────────────────────────────────────────────
async function callGemini(opts: LLMOptions): Promise<string> {
  const model = opts.model || 'gemini-1.5-pro'
  const parts: unknown[] = []

  for (const msg of opts.messages) {
    if (typeof msg.content === 'string') {
      parts.push({ text: msg.content })
    } else {
      for (const part of msg.content) {
        if (part.type === 'text') parts.push({ text: part.text })
        else if (part.type === 'image_base64') {
          parts.push({
            inlineData: { mimeType: part.mediaType || 'image/jpeg', data: part.base64 },
          })
        }
      }
    }
  }

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${opts.apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts }],
        generationConfig: { maxOutputTokens: opts.maxTokens || 2048, temperature: opts.temperature ?? 0.7 },
      }),
    }
  )
  if (!res.ok) {
    const err = await res.text()
    throw new Error(`Gemini API error ${res.status}: ${err}`)
  }
  const data = await res.json()
  return data.candidates?.[0]?.content?.parts?.[0]?.text || ''
}

// ─── Grok (xAI) ───────────────────────────────────────────────────────────────
async function callGrok(opts: LLMOptions): Promise<string> {
  const model = opts.model || 'grok-2-vision-1212'
  const messages = opts.messages.map(m => ({
    role: m.role,
    content: formatOpenAIContent(m.content), // xAI uses OpenAI-compatible format
  }))

  const res = await fetch('https://api.x.ai/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${opts.apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model,
      messages,
      max_tokens: opts.maxTokens || 2048,
      temperature: opts.temperature ?? 0.7,
    }),
  })
  if (!res.ok) {
    const err = await res.text()
    throw new Error(`Grok API error ${res.status}: ${err}`)
  }
  const data = await res.json()
  return data.choices?.[0]?.message?.content || ''
}

// ─── Provider metadata ────────────────────────────────────────────────────────
export const PROVIDERS: {
  id: Provider
  name: string
  models: { id: string; name: string; vision: boolean }[]
}[] = [
  {
    id: 'claude',
    name: 'Claude (Anthropic)',
    models: [
      { id: 'claude-opus-4-5', name: 'Claude Opus 4.5', vision: true },
      { id: 'claude-sonnet-4-5', name: 'Claude Sonnet 4.5', vision: true },
      { id: 'claude-haiku-4-5-20251001', name: 'Claude Haiku 4.5', vision: true },
    ],
  },
  {
    id: 'gpt4o',
    name: 'GPT-4o (OpenAI)',
    models: [
      { id: 'gpt-4o', name: 'GPT-4o', vision: true },
      { id: 'gpt-4o-mini', name: 'GPT-4o Mini', vision: true },
      { id: 'o3', name: 'o3', vision: false },
    ],
  },
  {
    id: 'gemini',
    name: 'Gemini (Google)',
    models: [
      { id: 'gemini-2.0-flash', name: 'Gemini 2.0 Flash', vision: true },
      { id: 'gemini-1.5-pro', name: 'Gemini 1.5 Pro', vision: true },
      { id: 'gemini-1.5-flash', name: 'Gemini 1.5 Flash', vision: true },
    ],
  },
  {
    id: 'grok',
    name: 'Grok (xAI)',
    models: [
      { id: 'grok-2-vision-1212', name: 'Grok 2 Vision', vision: true },
      { id: 'grok-3', name: 'Grok 3', vision: false },
      { id: 'grok-3-mini', name: 'Grok 3 Mini', vision: false },
    ],
  },
]
