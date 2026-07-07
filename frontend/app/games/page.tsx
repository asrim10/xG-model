'use client'

import { useEffect, useState, useCallback } from 'react'
import Link from 'next/link'

interface ShotRow {
  shot_id: number
  match_id: number
  x_coord: number
  y_coord: number
  body_part: string
  shot_type: string
  situation: string
  goal_scored: boolean
  xg: number
  distance: number
  angle: number
  gk_distance: number
  error?: string
}

interface DatasetResponse {
  shots: ShotRow[]
  page: number
  page_size: number
  total_shots: number
  total_filtered: number
  total_pages: number
  match_ids: number[]
}

const PAGE_SIZES = [10, 25, 50, 100]

export default function GamesPage() {
  const [data, setData] = useState<DatasetResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(25)
  const [matchId, setMatchId] = useState(0)

  const fetchData = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(
        `/api/dataset-shots?page=${page}&pageSize=${pageSize}&matchId=${matchId}`
      )
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Request failed' }))
        throw new Error(err.error || `HTTP ${res.status}`)
      }
      const json: DatasetResponse = await res.json()
      setData(json)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load dataset')
    } finally {
      setLoading(false)
    }
  }, [page, pageSize, matchId])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  return (
    <div className="min-h-full">
      {/* Top bar */}
      <div className="border-b border-zinc-200 dark:border-zinc-800 bg-white/80 dark:bg-zinc-900/80 backdrop-blur-md sticky top-0 z-20">
        <div className="px-4 sm:px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <h1 className="text-lg font-bold text-zinc-800 dark:text-zinc-100">
              Game Analysis
            </h1>
            <span className="text-xs bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-400 px-2 py-0.5 rounded-full font-medium">
              {data ? `${data.total_filtered.toLocaleString()} shots` : 'Dataset'}
            </span>
          </div>
        </div>
      </div>

      <div className="px-4 sm:px-6 py-6 space-y-4">
        {/* Summary Cards */}
        {data && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-white dark:bg-zinc-800/60 rounded-xl p-4 border border-zinc-200 dark:border-zinc-700 shadow-sm">
              <div className="text-xs text-zinc-500 dark:text-zinc-400">Total Shots</div>
              <div className="text-xl font-bold text-zinc-800 dark:text-zinc-100">
                {data.total_shots.toLocaleString()}
              </div>
            </div>
            <div className="bg-white dark:bg-zinc-800/60 rounded-xl p-4 border border-zinc-200 dark:border-zinc-700 shadow-sm">
              <div className="text-xs text-zinc-500 dark:text-zinc-400">Goals Scored</div>
              <div className="text-xl font-bold text-emerald-600 dark:text-emerald-400">
                {data.shots.filter((s) => s.goal_scored).length}
              </div>
            </div>
            <div className="bg-white dark:bg-zinc-800/60 rounded-xl p-4 border border-zinc-200 dark:border-zinc-700 shadow-sm">
              <div className="text-xs text-zinc-500 dark:text-zinc-400">Avg xG</div>
              <div className="text-xl font-bold text-blue-600 dark:text-blue-400">
                {data.shots.length > 0
                  ? (data.shots.reduce((a, s) => a + s.xg, 0) / data.shots.length).toFixed(3)
                  : '—'}
              </div>
            </div>
            <div className="bg-white dark:bg-zinc-800/60 rounded-xl p-4 border border-zinc-200 dark:border-zinc-700 shadow-sm">
              <div className="text-xs text-zinc-500 dark:text-zinc-400">Matches</div>
              <div className="text-xl font-bold text-purple-600 dark:text-purple-400">
                {data.match_ids.length}
              </div>
            </div>
          </div>
        )}

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <label className="text-xs text-zinc-500 dark:text-zinc-400">Match ID:</label>
            <select
              value={matchId}
              onChange={(e) => {
                setMatchId(parseInt(e.target.value))
                setPage(1)
              }}
              className="text-xs rounded-lg border border-zinc-300 dark:border-zinc-600 bg-white dark:bg-zinc-800 px-2.5 py-1.5 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value={0}>All Matches</option>
              {data?.match_ids.map((id) => (
                <option key={id} value={id}>
                  Match #{id}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <label className="text-xs text-zinc-500 dark:text-zinc-400">Per page:</label>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(parseInt(e.target.value))
                setPage(1)
              }}
              className="text-xs rounded-lg border border-zinc-300 dark:border-zinc-600 bg-white dark:bg-zinc-800 px-2.5 py-1.5 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {PAGE_SIZES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={fetchData}
            disabled={loading}
            className="text-xs font-medium px-3 py-1.5 rounded-lg bg-blue-500 hover:bg-blue-600 disabled:bg-zinc-400 text-white transition-colors"
          >
            {loading ? 'Loading...' : 'Refresh'}
          </button>
        </div>

        {/* Table */}
        {loading ? (
          <div className="flex items-center justify-center py-20 text-zinc-400">
            <svg className="animate-spin h-6 w-6 mr-2 text-blue-500" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
            </svg>
            Processing {pageSize} shots through the xG model...
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center py-20 text-red-500">
            <svg className="w-10 h-10 mb-3 opacity-80" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
            </svg>
            <p className="text-sm">{error}</p>
          </div>
        ) : (
          <div className="bg-white dark:bg-zinc-800/40 rounded-xl border border-zinc-200 dark:border-zinc-700 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/80">
                    <th className="px-3 py-3 text-left font-semibold text-zinc-500 dark:text-zinc-400">ID</th>
                    <th className="px-3 py-3 text-left font-semibold text-zinc-500 dark:text-zinc-400">Match</th>
                    <th className="px-3 py-3 text-left font-semibold text-zinc-500 dark:text-zinc-400">Position</th>
                    <th className="px-3 py-3 text-left font-semibold text-zinc-500 dark:text-zinc-400">Body</th>
                    <th className="px-3 py-3 text-left font-semibold text-zinc-500 dark:text-zinc-400">Type</th>
                    <th className="px-3 py-3 text-left font-semibold text-zinc-500 dark:text-zinc-400">Situation</th>
                    <th className="px-3 py-3 text-right font-semibold text-zinc-500 dark:text-zinc-400">Distance</th>
                    <th className="px-3 py-3 text-right font-semibold text-zinc-500 dark:text-zinc-400">Angle</th>
                    <th className="px-3 py-3 text-right font-semibold text-zinc-500 dark:text-zinc-400">xG</th>
                    <th className="px-3 py-3 text-center font-semibold text-zinc-500 dark:text-zinc-400">Goal</th>
                  </tr>
                </thead>
                <tbody>
                  {data?.shots.map((shot) => (
                    <tr
                      key={shot.shot_id}
                      className="border-b border-zinc-100 dark:border-zinc-700/50 hover:bg-zinc-50 dark:hover:bg-zinc-800/60 transition-colors"
                    >
                      <td className="px-3 py-2.5 font-mono text-zinc-600 dark:text-zinc-400">
                        {shot.shot_id}
                      </td>
                      <td className="px-3 py-2.5">
                        <span className="font-mono text-zinc-700 dark:text-zinc-300">
                          #{shot.match_id}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 font-mono text-zinc-600 dark:text-zinc-400">
                        ({shot.x_coord.toFixed(1)}, {shot.y_coord.toFixed(1)})
                      </td>
                      <td className="px-3 py-2.5 text-zinc-700 dark:text-zinc-300">
                        {shot.body_part === 'Head' ? '🅗' : '🦶'}{' '}
                        {shot.body_part.replace(' Foot', '')}
                      </td>
                      <td className="px-3 py-2.5 text-zinc-700 dark:text-zinc-300">
                        {shot.shot_type}
                      </td>
                      <td className="px-3 py-2.5 text-zinc-700 dark:text-zinc-300">
                        <span
                          className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-medium ${
                            shot.situation === 'Penalty'
                              ? 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400'
                              : shot.situation === 'Counter Attack'
                              ? 'bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-400'
                              : shot.situation === 'Set Piece'
                              ? 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400'
                              : 'bg-zinc-100 dark:bg-zinc-700/50 text-zinc-600 dark:text-zinc-400'
                          }`}
                        >
                          {shot.situation}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono text-zinc-600 dark:text-zinc-400">
                        {shot.distance.toFixed(1)}m
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono text-zinc-600 dark:text-zinc-400">
                        {shot.angle.toFixed(1)}°
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        <span
                          className={`font-mono font-semibold ${
                            shot.xg > 0.3
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : shot.xg > 0.1
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-zinc-600 dark:text-zinc-400'
                          }`}
                        >
                          {(shot.xg * 100).toFixed(1)}%
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-center">
                        {shot.error ? (
                          <span className="text-[10px] text-red-400" title={shot.error}>
                            ⚠️
                          </span>
                        ) : shot.goal_scored ? (
                          <span className="text-green-500 font-bold">⚽</span>
                        ) : (
                          <span className="text-zinc-300 dark:text-zinc-600">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {data && data.total_pages > 1 && (
              <div className="flex items-center justify-between px-4 py-3 border-t border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/80">
                <span className="text-[11px] text-zinc-500">
                  Page {data.page} of {data.total_pages} ({data.total_filtered.toLocaleString()} shots)
                </span>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page <= 1}
                    className="px-2.5 py-1 text-xs rounded-lg border border-zinc-300 dark:border-zinc-600 bg-white dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 disabled:opacity-40 hover:bg-zinc-100 dark:hover:bg-zinc-700 transition-colors"
                  >
                    ← Prev
                  </button>
                  <span className="text-xs text-zinc-400 mx-2">
                    {data.page} / {data.total_pages}
                  </span>
                  <button
                    onClick={() => setPage((p) => Math.min(data.total_pages, p + 1))}
                    disabled={page >= data.total_pages}
                    className="px-2.5 py-1 text-xs rounded-lg border border-zinc-300 dark:border-zinc-600 bg-white dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 disabled:opacity-40 hover:bg-zinc-100 dark:hover:bg-zinc-700 transition-colors"
                  >
                    Next →
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Navigation hint */}
        {data && (
          <p className="text-[11px] text-zinc-400 text-center">
            Click the <strong>Model Dashboard</strong> in the sidebar to test individual shots on the pitch.
            <Link href="/" className="text-blue-500 hover:text-blue-600 ml-1">
              Go there →
            </Link>
          </p>
        )}
      </div>
    </div>
  )
}
