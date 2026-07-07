import { NextRequest, NextResponse } from 'next/server'

const API_BASE = process.env.XG_API_URL || 'http://127.0.0.1:8000'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const page = searchParams.get('page') || '1'
    const pageSize = searchParams.get('pageSize') || '25'
    const matchId = searchParams.get('matchId') || '0'

    const response = await fetch(
      `${API_BASE}/dataset_shots?page=${page}&page_size=${pageSize}&match_id=${matchId}`,
      { cache: 'no-store' }
    )

    if (!response.ok) {
      const errorText = await response.text()
      return NextResponse.json(
        { error: `API error: ${errorText}` },
        { status: response.status }
      )
    }

    const data = await response.json()
    return NextResponse.json(data)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error'
    return NextResponse.json(
      {
        error: `Failed to reach xG API server. Is it running on ${API_BASE}? ${message}`,
        shots: [],
        total_shots: 0,
        total_filtered: 0,
        total_pages: 0,
        page: 1,
        page_size: 25,
        match_ids: [],
      },
      { status: 503 }
    )
  }
}
