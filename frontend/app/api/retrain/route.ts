import { NextRequest, NextResponse } from 'next/server'

const API_BASE = process.env.XG_API_URL || 'http://127.0.0.1:8000'

export async function POST(request: NextRequest) {
  try {
    const { password } = await request.json()

    const response = await fetch(`${API_BASE}/retrain_model`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
      // Long timeout — retraining can take several minutes
      signal: AbortSignal.timeout(300_000),
    })

    if (!response.ok) {
      if (response.status === 401) {
        return NextResponse.json(
          { success: false, message: 'Incorrect password' },
          { status: 401 }
        )
      }
      const errorText = await response.text()
      return NextResponse.json(
        { success: false, message: `API error: ${errorText}` },
        { status: response.status }
      )
    }

    const data = await response.json()
    return NextResponse.json(data)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error'
    return NextResponse.json(
      {
        success: false,
        message: `Failed to reach xG API server. Is it running on ${API_BASE}? ${message}`,
      },
      { status: 503 }
    )
  }
}
