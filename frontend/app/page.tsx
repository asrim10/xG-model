'use client'

import { useState, useCallback } from 'react'
import ShotForm from '@/components/ShotForm'
import SoccerPitch from '@/components/SoccerPitch'
import ResultsPanel from '@/components/ResultsPanel'
import XGComparisonChart from '@/components/XGComparisonChart'
import type {
  ShotRequest,
  XGResponse,
} from '@/lib/types'
import { DEFAULT_SHOT_REQUEST } from '@/lib/types'

export default function Home() {
  const [shotParams, setShotParams] = useState<ShotRequest>(DEFAULT_SHOT_REQUEST)
  const [result, setResult] = useState<XGResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [history, setHistory] = useState<{ params: ShotRequest; result: XGResponse }[]>([])

  const calculateXG = useCallback(async () => {
    setLoading(true)
    setError(null)
    setResult(null)

    try {
      const res = await fetch('/api/calculate-xg', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(shotParams),
      })

      const data = await res.json()

      if (!res.ok || !data.success) {
        setError(data.message || 'Failed to calculate xG')
        return
      }

      setResult(data)
      setHistory((prev) => {
        const next = [{ params: shotParams, result: data }, ...prev]
        return next.slice(0, 20)
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error')
    } finally {
      setLoading(false)
    }
  }, [shotParams])

  const handleReset = () => {
    setShotParams(DEFAULT_SHOT_REQUEST)
    setResult(null)
    setError(null)
  }

  return (
    <div className="min-h-full">
      {/* Top bar */}
      <div className="border-b border-zinc-200 dark:border-zinc-800 bg-white/80 dark:bg-zinc-900/80 backdrop-blur-md sticky top-0 z-20">
        <div className="px-4 sm:px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <h1 className="text-lg font-bold text-zinc-800 dark:text-zinc-100">
              Model Dashboard
            </h1>
            <span className="text-xs bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-400 px-2 py-0.5 rounded-full font-medium">
              Ultimate xG
            </span>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={handleReset}
              className="text-xs text-zinc-500 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-200 transition-colors px-3 py-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800"
            >
              Reset
            </button>
            <a
              href="http://localhost:8000/docs"
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300 transition-colors"
            >
              API
            </a>
          </div>
        </div>
      </div>

      <div className="px-4 sm:px-6 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left column — Pitch + Charts */}
          <div className="lg:col-span-2 space-y-6">
            {/* Pitch Visualization */}
            <div className="bg-white/50 dark:bg-zinc-800/30 rounded-2xl p-4 sm:p-6 border border-zinc-200 dark:border-zinc-800 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                  🏟️ Pitch View
                </h2>
                <span className="text-[10px] text-zinc-400">
                  {shotParams.shot_x.toFixed(1)}m, {shotParams.shot_y.toFixed(1)}m →{' '}
                  {shotParams.target_goal === 'right' ? 'Right' : 'Left'} goal
                </span>
              </div>
              <SoccerPitch
                shot={{ x: shotParams.shot_x, y: shotParams.shot_y }}
                gk={{ x: shotParams.gk_x, y: shotParams.gk_y }}
                defenders={shotParams.defenders.map(([x, y]) => ({ x, y }))}
                targetGoal={shotParams.target_goal}
                onMoveShot={(pos) =>
                  setShotParams((prev) => ({ ...prev, shot_x: pos.x, shot_y: pos.y }))
                }
                onMoveGk={(pos) =>
                  setShotParams((prev) => ({ ...prev, gk_x: pos.x, gk_y: pos.y }))
                }
                onMoveDefender={(index, pos) =>
                  setShotParams((prev) => {
                    const defenders = [...prev.defenders]
                    defenders[index] = [pos.x, pos.y]
                    return { ...prev, defenders }
                  })
                }
              />
            </div>

            {/* Results & Charts — shown when result exists */}
            {result && (
              <>
                {/* Results Panel */}
                <div className="bg-white/50 dark:bg-zinc-800/30 rounded-2xl p-4 sm:p-6 border border-zinc-200 dark:border-zinc-800 shadow-sm">
                  <h2 className="text-sm font-semibold text-zinc-700 dark:text-zinc-300 mb-4">
                    📊 Prediction Results
                  </h2>
                  <ResultsPanel result={result} error={null} loading={false} />
                </div>

                {/* Stats Charts */}
                <div className="bg-white/50 dark:bg-zinc-800/30 rounded-2xl p-4 sm:p-6 border border-zinc-200 dark:border-zinc-800 shadow-sm">
                  <h2 className="text-sm font-semibold text-zinc-700 dark:text-zinc-300 mb-4">
                    📈 Analysis
                  </h2>
                  <XGComparisonChart result={result} />
                </div>

                {/* Shot History */}
                {history.length > 1 && (
                  <div className="bg-white/50 dark:bg-zinc-800/30 rounded-2xl p-4 sm:p-6 border border-zinc-200 dark:border-zinc-800 shadow-sm">
                    <h2 className="text-sm font-semibold text-zinc-700 dark:text-zinc-300 mb-3">
                      📋 Shot History
                    </h2>
                    <div className="space-y-1.5 max-h-48 overflow-y-auto">
                      {history.map((h, i) => (
                        <button
                          key={i}
                          onClick={() => {
                            setShotParams(h.params)
                            setResult(h.result)
                            setError(null)
                          }}
                          className="w-full text-left text-xs px-3 py-2 rounded-lg bg-white dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 border border-zinc-200 dark:border-zinc-700 transition-colors flex items-center justify-between"
                        >
                          <span className="font-mono text-zinc-600 dark:text-zinc-400">
                            #{history.length - i}
                          </span>
                          <span className="text-zinc-500 dark:text-zinc-400">
                            ({h.params.shot_x.toFixed(0)},{h.params.shot_y.toFixed(0)}) →{' '}
                          </span>
                          <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                            {(h.result.xg * 100).toFixed(1)}%
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}

            {/* Error state */}
            {error && (
              <div className="bg-white/50 dark:bg-zinc-800/30 rounded-2xl p-4 sm:p-6 border border-zinc-200 dark:border-zinc-800 shadow-sm">
                <ResultsPanel result={null} error={error} loading={false} />
              </div>
            )}

            {/* Loading state */}
            {loading && !result && (
              <div className="bg-white/50 dark:bg-zinc-800/30 rounded-2xl p-4 sm:p-6 border border-zinc-200 dark:border-zinc-800 shadow-sm">
                <ResultsPanel result={null} error={null} loading={true} />
              </div>
            )}
          </div>

          {/* Right column — Form */}
          <div className="lg:col-span-1">
            <div className="bg-white/80 dark:bg-zinc-800/50 rounded-2xl p-4 sm:p-6 border border-zinc-200 dark:border-zinc-800 shadow-sm sticky top-20">
              <h2 className="text-sm font-semibold text-zinc-700 dark:text-zinc-300 mb-5 flex items-center gap-2">
                <span className="w-6 h-6 rounded-lg bg-gradient-to-br from-emerald-500 to-emerald-600 text-white text-xs flex items-center justify-center font-bold">
                  ✏️
                </span>
                Shot Configuration
              </h2>
              <ShotForm
                params={shotParams}
                onChange={setShotParams}
                onCalculate={calculateXG}
                loading={loading}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="border-t border-zinc-200 dark:border-zinc-800">
        <div className="px-4 sm:px-6 py-4 flex items-center justify-between text-[11px] text-zinc-400">
          <span>xG Model — Ultimate v1.0</span>
          <span>Trained on 500K Premier League shots</span>
        </div>
      </footer>
    </div>
  )
}
