import { NextRequest, NextResponse } from 'next/server'
import type { ShotRequest, XGResponse } from '@/lib/types'

const API_BASE = process.env.XG_API_URL || 'http://127.0.0.1:8000'

export async function POST(request: NextRequest) {
  try {
    const body: ShotRequest = await request.json()

    const response = await fetch(`${API_BASE}/calculate_xg`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })

    if (!response.ok) {
      const errorText = await response.text()
      return NextResponse.json(
        { success: false, message: `API error: ${errorText}` },
        { status: response.status }
      )
    }

    const data: XGResponse = await response.json()
    return NextResponse.json(data)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error'
    return NextResponse.json(
      {
        success: false,
        message: `Failed to reach xG API server. Is it running on ${API_BASE}? ${message}`,
        xg: 0,
        distance: 0,
        angle: 0,
        defender_impact: { very_close: 0, close: 0, nearby: 0, area: 0, total_reduction: 0, closest_impact: 0 },
        gk_distance: 0,
        shot_params_impact: 1,
      },
      { status: 503 }
    )
  }
}
