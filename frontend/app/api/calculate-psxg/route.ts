import { NextRequest, NextResponse } from 'next/server'
import type { PSxGRequest, PSxGResponse } from '@/lib/types'

const API_BASE = process.env.XG_API_URL || 'http://127.0.0.1:8000'

export async function POST(request: NextRequest) {
  try {
    const body: PSxGRequest = await request.json()

    const response = await fetch(`${API_BASE}/calculate_psxg`, {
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

    const data: PSxGResponse = await response.json()
    return NextResponse.json(data)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error'
    return NextResponse.json(
      {
        success: false,
        message: `Failed to reach PSxG API. Is the backend running on ${API_BASE}? ${message}`,
        psxg: 0,
        zone: '',
        gk_dive_distance: 0,
        ball_travel_time: 0,
        gk_reach_time: 0,
        time_margin: 0,
        save_difficulty: '',
        model_used: '',
        shot_speed: 0,
        dist_from_center: 0,
      },
      { status: 503 }
    )
  }
}
