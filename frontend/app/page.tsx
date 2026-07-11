'use client'

import { useState, useCallback } from 'react'
import ShotForm from '@/components/ShotForm'
import SoccerPitch from '@/components/SoccerPitch'
import ResultsPanel from '@/components/ResultsPanel'
import XGComparisonChart from '@/components/XGComparisonChart'
import type { ShotRequest, XGResponse } from '@/lib/types'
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
      setHistory((prev) => [{ params: shotParams, result: data }, ...prev].slice(0, 20))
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
      {/* ── Brutal Top Bar ── */}
      <header className="sticky top-0 z-20 bg-[#0D0D0D] border-b-[3px] border-[#000]">
        <div className="px-4 sm:px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <span className="hidden sm:inline-flex items-center justify-center w-8 h-8 bg-[#22C55E] text-black font-bold text-base brutal-sm">
              ⚽
            </span>
            <h1 className="text-base font-black text-[#F0F0F0] uppercase tracking-widest">Model Dashboard</h1>
            <span className="text-[10px] font-black bg-[#22C55E] text-black px-2 py-0.5 border-2 border-[#000] uppercase tracking-wider">
              Ultimate xG
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleReset}
              className="brutal-sm brutal-active text-xs font-black text-[#F0F0F0] bg-[#1A1A1A] px-3 py-1.5 uppercase tracking-wider"
            >
              <span className="flex items-center gap-1.5">
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182" />
                </svg>
                RESET
              </span>
            </button>
            <a href="http://localhost:8000/docs" target="_blank" rel="noopener noreferrer"
              className="brutal-sm text-xs font-black text-[#606060] bg-[#1A1A1A] px-3 py-1.5 uppercase tracking-wider hover:text-[#F0F0F0]">
              API
            </a>
          </div>
        </div>
      </header>

      {/* ── Main Content ── */}
      <div className="px-4 sm:px-6 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 max-w-[1440px] mx-auto">
          {/* ── Left Column ── */}
          <div className="lg:col-span-2 space-y-6">
            {/* Pitch */}
            <div className="bg-[#1A1A1A] p-4 sm:p-5" style={{ border: '3px solid #000', boxShadow: '6px 6px 0px #000' }}>
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-black text-[#F0F0F0] uppercase tracking-wider flex items-center gap-2">
                  <span className="w-5 h-5 bg-[#22C55E] flex items-center justify-center text-[10px] text-black font-bold border-2 border-[#000]">🏟️</span>
                  Pitch View
                </h2>
                <span className="text-[10px] font-bold font-mono tabular-nums text-[#606060]">
                  ({shotParams.shot_x.toFixed(0)},{shotParams.shot_y.toFixed(0)}) → {shotParams.target_goal === 'right' ? 'RIGHT' : 'LEFT'}
                </span>
              </div>
              <SoccerPitch
                shot={{ x: shotParams.shot_x, y: shotParams.shot_y }}
                gk={{ x: shotParams.gk_x, y: shotParams.gk_y }}
                defenders={shotParams.defenders.map(([x, y]) => ({ x, y }))}
                targetGoal={shotParams.target_goal}
                onMoveShot={(pos) => setShotParams((prev) => ({ ...prev, shot_x: pos.x, shot_y: pos.y }))}
                onMoveGk={(pos) => setShotParams((prev) => ({ ...prev, gk_x: pos.x, gk_y: pos.y }))}
                onMoveDefender={(index, pos) => setShotParams((prev) => {
                  const defenders = [...prev.defenders]
                  defenders[index] = [pos.x, pos.y]
                  return { ...prev, defenders }
                })}
              />
            </div>

            {/* Results */}
            {result && (
              <div className="bg-[#1A1A1A] p-4 sm:p-5" style={{ border: '3px solid #000', boxShadow: '6px 6px 0px #000' }}>
                <h2 className="text-sm font-black text-[#F0F0F0] uppercase tracking-wider flex items-center gap-2 mb-4">
                  <span className="w-5 h-5 bg-[#22C55E] flex items-center justify-center text-[10px] text-black font-bold border-2 border-[#000]">📊</span>
                  Prediction Results
                </h2>
                <ResultsPanel result={result} error={null} loading={false} />
              </div>
            )}

            {/* Analysis */}
            {result && (
              <div className="bg-[#1A1A1A] p-4 sm:p-5" style={{ border: '3px solid #000', boxShadow: '6px 6px 0px #000' }}>
                <h2 className="text-sm font-black text-[#F0F0F0] uppercase tracking-wider flex items-center gap-2 mb-4">
                  <span className="w-5 h-5 bg-[#22C55E] flex items-center justify-center text-[10px] text-black font-bold border-2 border-[#000]">📈</span>
                  Analysis
                </h2>
                <XGComparisonChart result={result} />
              </div>
            )}

            {/* History */}
            {history.length > 1 && result && (
              <div className="bg-[#1A1A1A] p-4 sm:p-5" style={{ border: '3px solid #000', boxShadow: '6px 6px 0px #000' }}>
                <h2 className="text-sm font-black text-[#F0F0F0] uppercase tracking-wider flex items-center gap-2 mb-3">
                  <span className="w-5 h-5 bg-[#22C55E] flex items-center justify-center text-[10px] text-black font-bold border-2 border-[#000]">📋</span>
                  Shot History
                </h2>
                <div className="space-y-1.5 max-h-48 overflow-y-auto">
                  {history.map((h, i) => (
                    <button key={i} onClick={() => { setShotParams(h.params); setResult(h.result); setError(null); }}
                      className="w-full text-left text-xs px-3 py-2 bg-[#222] border-2 border-[#000] hover:bg-[#2A2A2A] transition-none flex items-center justify-between group"
                      style={{ boxShadow: '2px 2px 0px #000' }}>
                      <span className="font-bold text-[#606060] w-8">#{history.length - i}</span>
                      <span className="font-bold font-mono tabular-nums text-[#A0A0A0]">
                        ({h.params.shot_x.toFixed(0)},{h.params.shot_y.toFixed(0)})
                      </span>
                      <span className="font-black text-[#22C55E]">{(h.result.xg * 100).toFixed(1)}%</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Error */}
            {error && !loading && (
              <div className="bg-[#1A1A1A] p-4 sm:p-5" style={{ border: '3px solid #EF4444', boxShadow: '6px 6px 0px #000' }}>
                <ResultsPanel result={null} error={error} loading={false} />
              </div>
            )}

            {/* Loading */}
            {loading && !result && (
              <div className="bg-[#1A1A1A] p-4 sm:p-5" style={{ border: '3px solid #000', boxShadow: '6px 6px 0px #000' }}>
                <ResultsPanel result={null} error={null} loading={true} />
              </div>
            )}
          </div>

          {/* ── Right Column ── */}
          <div className="lg:col-span-1">
            <div className="sticky top-20 space-y-4">
              <div className="bg-[#1A1A1A] p-4 sm:p-5" style={{ border: '3px solid #000', boxShadow: '6px 6px 0px #000' }}>
                <div className="flex items-center gap-3 mb-4">
                  <span className="w-8 h-8 bg-[#22C55E] flex items-center justify-center text-sm font-black text-black border-2 border-[#000]">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                    </svg>
                  </span>
                  <div>
                    <h2 className="text-sm font-black text-[#F0F0F0] uppercase tracking-wider">Shot Config</h2>
                    <p className="text-[10px] font-bold text-[#606060] uppercase tracking-wider">Adjust all parameters</p>
                  </div>
                </div>
                <ShotForm params={shotParams} onChange={setShotParams} onCalculate={calculateXG} loading={loading} />
              </div>

              {/* Quick info */}
              <div className="border-2 border-[#000] bg-[#1A1A1A] p-3" style={{ boxShadow: '4px 4px 0px #000' }}>
                <div className="flex items-center gap-2 text-[10px] font-bold text-[#606060] uppercase tracking-wider">
                  <span className="w-3 h-3 bg-[#22C55E] border-2 border-[#000]" />
                  DRAG MARKERS ON PITCH
                </div>
                <div className="flex items-center gap-2 text-[10px] font-bold text-[#606060] uppercase tracking-wider mt-1">
                  <span className="w-3 h-3 bg-[#EF4444] border-2 border-[#000]" />
                  HEATMAP = SCORING ZONES
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Footer ── */}
      <footer className="border-t-[3px] border-[#000]">
        <div className="px-4 sm:px-6 py-3 flex items-center justify-between text-[10px] font-bold text-[#606060] uppercase tracking-wider max-w-[1440px] mx-auto">
          <span>xG Model — <span className="text-[#22C55E]">Ultimate</span> v1.0</span>
          <span>500K Premier League Shots</span>
        </div>
      </footer>
    </div>
  )
}
