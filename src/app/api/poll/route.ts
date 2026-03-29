// src/app/api/poll/route.ts
import { NextRequest, NextResponse } from 'next/server'

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const predictionId = searchParams.get('id')
  const token = searchParams.get('token')

  if (!predictionId || !token) {
    return NextResponse.json({ error: 'id and token required' }, { status: 400 })
  }

  const res = await fetch(`https://api.replicate.com/v1/predictions/${predictionId}`, {
    headers: { Authorization: `Token ${token}` },
  })

  const data = await res.json()
  return NextResponse.json(data)
}
