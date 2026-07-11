'use client'

import { useState, useCallback, useRef, useEffect, useMemo } from 'react'
import ShotForm from '@/components/ShotForm'
import SoccerPitch from '@/components/SoccerPitch'
import GoalFrame from '@/components/GoalFrame'
import ResultsPanel from '@/components/ResultsPanel'
import XGComparisonChart from '@/components/XGComparisonChart'
import type { ShotRequest, XGResponse, PSxGRequest, PSxGResponse } from '@/lib/types'
import { DEFAULT_SHOT_REQUEST, DEFAULT_PSXG_REQUEST, PITCH_WIDTH } from '@/lib/types'

interface ShotPreset {
  label: string
  icon: string
  shot: { x: number; y: number }
  gk: { x: number; y: number }
  defenders: [number, number][]
  situation?: string
  color: string
}

const SHOT_PRESETS: ShotPreset[] = [
  {
    label: '6-yard tap-in',
    icon: '🎯',
    shot: { x: 99, y: 34 },
    gk: { x: 104, y: 34 },
    defenders: [[101, 32]],
    color: '#22C55E',
  },
  {
    label: 'Edge of box',
    icon: '📏',
    shot: { x: 82, y: 34 },
    gk: { x: 104, y: 34 },
    defenders: [[90, 32], [92, 36], [88, 34]],
    color: '#FF9800',
  },
  {
    label: 'Tight angle',
    icon: '📐',
    shot: { x: 78, y: 20 },
    gk: { x: 104, y: 34 },
    defenders: [[90, 28], [93, 32]],
    color: '#EF4444',
  },
  {
    label: 'Long range',
    icon: '🚀',
    shot: { x: 65, y: 34 },
    gk: { x: 104, y: 34 },
    defenders: [],
    color: '#9C27B0',
  },
  {
    label: 'GK off pos',
    icon: '🧤',
    shot: { x: 90, y: 34 },
    gk: { x: 70, y: 40 },
    defenders: [],
    color: '#00BCD4',
  },
  {
    label: 'Penalty',
    icon: '⬤',
    shot: { x: 94, y: 34 },
    gk: { x: 104, y: 34 },
    defenders: [],
    situation: 'Penalty',
    color: '#EAB308',
  },
]

export default function Home() {
  const [shotParams, setShotParams] = useState<ShotRequest>(DEFAULT_SHOT_REQUEST)
  const [psxgParams, setPsxgParams] = useState<PSxGRequest>(DEFAULT_PSXG_REQUEST)
  const [result, setResult] = useState<XGResponse | null>(null)
  const [psxgResult, setPsxgResult] = useState<PSxGResponse | null>(null)
  const [zonePSxG, setZonePSxG] = useState<Record<string, number> | null>(null)
  const [zonesLoading, setZonesLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [showVoronoi, setShowVoronoi] = useState(false)
  const [showXgGrid, setShowXgGrid] = useState(false)
  const [history, setHistory] = useState<{
    params: ShotRequest; psxgParams: PSxGRequest;
    result: XGResponse; psxgResult: PSxGResponse | null
  }[]>([])
  const zoneTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Debounced zone PSxG fetch — fires 400ms after GK position/speed changes
  const fetchZonePSxG = useCallback((gkX: number, gkY: number, speed: number, distance: number) => {
    if (zoneTimerRef.current) clearTimeout(zoneTimerRef.current)
    zoneTimerRef.current = setTimeout(async () => {
      setZonesLoading(true)
      try {
        const res = await fetch('/api/calculate-zone-psxg', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ gk_x: gkX, gk_y: gkY, shot_speed: speed, shot_distance: distance }),
        })
        if (res.ok) {
          const data = await res.json()
          if (data.success && data.zones) {
            const map: Record<string, number> = {}
            for (const z of data.zones) {
              // API row=0 = ground (bottom of goal), row=2 = crossbar (top)
              // GoalFrame key `2-*` = SVG top, `0-*` = SVG bottom
              map[`${z.row}-${z.col}`] = z.psxg
            }
            setZonePSxG(map)
          }
        }
      } catch { /* ignore */ }
      setZonesLoading(false)
    }, 400)
  }, [])

  // Fetch zone PSxG when GK goal position or shot speed changes
  useEffect(() => {
    fetchZonePSxG(psxgParams.gk_x, psxgParams.gk_y, psxgParams.shot_speed, psxgParams.shot_distance)
    return () => {
      if (zoneTimerRef.current) clearTimeout(zoneTimerRef.current)
    }
  }, [psxgParams.gk_x, psxgParams.gk_y, psxgParams.shot_speed, psxgParams.shot_distance, fetchZonePSxG])

  const calculateAll = useCallback(async () => {
    setLoading(true)
    setError(null)
    setResult(null)
    setPsxgResult(null)
    try {
      // Calculate xG
      const xgRes = await fetch('/api/calculate-xg', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(shotParams),
      })
      const xgData = await xgRes.json()
      if (!xgRes.ok || !xgData.success) {
        setError(xgData.message || 'Failed to calculate xG')
        setLoading(false)
        return
      }
      setResult(xgData)

      // Calculate PSxG using distance from xG result
      const psxgBody = {
        ...psxgParams,
        shot_distance: xgData.distance,
      }
      const psxgRes = await fetch('/api/calculate-psxg', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(psxgBody),
      })
      let psxgData: PSxGResponse | null = null
      if (psxgRes.ok) {
        const json = await psxgRes.json()
        if (json.success) {
          psxgData = json
          setPsxgResult(json)
        }
      }

      setHistory((prev) => [
        { params: shotParams, psxgParams, result: xgData, psxgResult: psxgData },
        ...prev,
      ].slice(0, 20))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error')
    } finally {
      setLoading(false)
    }
  }, [shotParams, psxgParams])

  const handleShotEndChange = useCallback((x: number, y: number) => {
    setPsxgParams((prev) => ({ ...prev, shot_end_x: x, shot_end_y: y }))
  }, [])

  const handleGkGoalChange = useCallback((x: number, y: number) => {
    setPsxgParams((prev) => ({ ...prev, gk_x: x, gk_y: y }))
  }, [])

  const handlePreset = useCallback((preset: ShotPreset) => {
    setShotParams((prev) => {
      const toRight = prev.target_goal === 'right'
      return {
        ...prev,
        shot_x: toRight ? preset.shot.x : PITCH_WIDTH - preset.shot.x,
        shot_y: preset.shot.y,
        gk_x: toRight ? preset.gk.x : PITCH_WIDTH - preset.gk.x,
        gk_y: preset.gk.y,
        defenders: preset.defenders,
        shot_params: {
          ...prev.shot_params,
          situation: preset.situation ?? 'Open Play',
          bodyPart: preset.situation === 'Penalty' && prev.shot_params.bodyPart === 'Head'
            ? 'Right Foot'
            : prev.shot_params.bodyPart,
        },
      }
    })
  }, [])

  // Determine which preset is active based on current params
  const activePresetIndex = useMemo(() => {
    return SHOT_PRESETS.findIndex((p) => {
      // Check both raw (right goal) and mirrored (left goal) coordinates
      const rawSx = p.shot.x
      const sx = Math.abs(shotParams.shot_x - rawSx) < 3 ||
                 Math.abs(shotParams.shot_x - (PITCH_WIDTH - rawSx)) < 3
      const rawGkx = p.gk.x
      const gkx = Math.abs(shotParams.gk_x - rawGkx) < 3 ||
                  Math.abs(shotParams.gk_x - (PITCH_WIDTH - rawGkx)) < 3
      const sit = p.situation
        ? shotParams.shot_params.situation === p.situation
        : true
      return sx && gkx && sit
    })
  }, [shotParams.shot_x, shotParams.gk_x, shotParams.shot_params.situation])

  // Keyboard shortcuts — use refs to avoid re-registering listener on every render
  const calculateRef = useRef(calculateAll)
  calculateRef.current = calculateAll

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't block browser shortcuts (Cmd/Ctrl+P = Print, Cmd/Ctrl+C = Copy, etc.)
      if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return
      // Don't trigger when typing in form controls
      const tag = (e.target as HTMLElement).tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return

      if (e.key === 'c' || e.key === 'C') {
        e.preventDefault()
        calculateRef.current()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, []) // Empty deps — refs keep the callbacks fresh

  const handleReset = () => {
    setShotParams(DEFAULT_SHOT_REQUEST)
    setPsxgParams(DEFAULT_PSXG_REQUEST)
    setResult(null)
    setPsxgResult(null)
    setZonePSxG(null)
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
              xG
            </span>
            <span className="text-[10px] font-black bg-[#CE93D8] text-black px-2 py-0.5 border-2 border-[#000] uppercase tracking-wider">
              PSxG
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
            {/* Shot Presets */}
            <div className="bg-[#1A1A1A] p-4 sm:p-5" style={{ border: '3px solid #000', boxShadow: '6px 6px 0px #000' }}>
              <div className="flex items-center gap-2 mb-3">
                <span className="w-5 h-5 bg-[#EAB308] flex items-center justify-center text-[10px] text-black font-bold border-2 border-[#000]">⚡</span>
                <h2 className="text-sm font-black text-[#F0F0F0] uppercase tracking-wider">Shot Presets</h2>
                <span className="text-[9px] font-bold text-[#606060] uppercase tracking-wider ml-auto">Click to set up instantly</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {SHOT_PRESETS.map((preset, i) => (
                  <button
                    key={preset.label}
                    onClick={() => handlePreset(preset)}
                    className={`text-[10px] font-black px-2.5 py-1.5 border-2 border-[#000] uppercase tracking-wider transition-none ${
                      activePresetIndex === i
                        ? 'text-black'
                        : 'bg-[#222] text-[#A0A0A0] hover:text-[#F0F0F0]'
                    }`}
                    style={{
                      boxShadow: '2px 2px 0px #000',
                      backgroundColor: activePresetIndex === i ? preset.color : undefined,
                    }}
                  >
                    {preset.icon} {preset.label}
                  </button>
                ))}
              </div>
            </div>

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
              {/* Display Toggles */}
              <div className="flex justify-end gap-2 mb-2">
                <button
                  onClick={() => setShowXgGrid(!showXgGrid)}
                  className={`text-[10px] font-black px-2 py-1 border-2 border-[#000] uppercase tracking-wider transition-none ${
                    showXgGrid ? 'bg-[#FF9800] text-black' : 'bg-[#222] text-[#A0A0A0] hover:text-[#F0F0F0]'
                  }`}
                  style={{ boxShadow: '2px 2px 0px #000' }}
                >
                  📊 xG Grid {showXgGrid ? 'ON' : 'OFF'}
                </button>
                <button
                  onClick={() => setShowVoronoi(!showVoronoi)}
                  className={`text-[10px] font-black px-2 py-1 border-2 border-[#000] uppercase tracking-wider transition-none ${
                    showVoronoi ? 'bg-[#00BCD4] text-black' : 'bg-[#222] text-[#A0A0A0] hover:text-[#F0F0F0]'
                  }`}
                  style={{ boxShadow: '2px 2px 0px #000' }}
                >
                  🔷 Voronoi {showVoronoi ? 'ON' : 'OFF'}
                </button>
              </div>
              <SoccerPitch
                shot={{ x: shotParams.shot_x, y: shotParams.shot_y }}
                gk={{ x: shotParams.gk_x, y: shotParams.gk_y }}
                defenders={shotParams.defenders.map(([x, y]) => ({ x, y }))}
                targetGoal={shotParams.target_goal}
                showVoronoi={showVoronoi}
                showXgGrid={showXgGrid}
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
            {(result || psxgResult) && (
              <div className="bg-[#1A1A1A] p-4 sm:p-5" style={{ border: '3px solid #000', boxShadow: '6px 6px 0px #000' }}>
                <h2 className="text-sm font-black text-[#F0F0F0] uppercase tracking-wider flex items-center gap-2 mb-4">
                  <span className="w-5 h-5 bg-[#22C55E] flex items-center justify-center text-[10px] text-black font-bold border-2 border-[#000]">📊</span>
                  Prediction Results
                </h2>
                <ResultsPanel result={result} psxgResult={psxgResult} error={null} loading={false} />
              </div>
            )}

            {/* Goal Frame — PSxG view */}
            {(result || psxgResult) && (
              <div className="bg-[#1A1A1A] p-4 sm:p-5" style={{ border: '3px solid #000', boxShadow: '6px 6px 0px #000' }}>
                <GoalFrame
                  shotEndX={psxgParams.shot_end_x}
                  shotEndY={psxgParams.shot_end_y}
                  gkX={psxgParams.gk_x}
                  gkY={psxgParams.gk_y}
                  shotSpeed={psxgParams.shot_speed}
                  zoneValues={zonePSxG}
                  zonesLoading={zonesLoading}
                  psxgResult={psxgResult}
                  onShotEndChange={handleShotEndChange}
                  onGkChange={handleGkGoalChange}
                />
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
            {history.length > 0 && result && (
              <div className="bg-[#1A1A1A] p-4 sm:p-5" style={{ border: '3px solid #000', boxShadow: '6px 6px 0px #000' }}>
                <h2 className="text-sm font-black text-[#F0F0F0] uppercase tracking-wider flex items-center gap-2 mb-3">
                  <span className="w-5 h-5 bg-[#22C55E] flex items-center justify-center text-[10px] text-black font-bold border-2 border-[#000]">📋</span>
                  Shot History
                </h2>
                <div className="space-y-1.5 max-h-48 overflow-y-auto">
                  {history.map((h, i) => (
                    <button
                      key={i}
                      onClick={() => {
                        setShotParams(h.params)
                        setPsxgParams(h.psxgParams)
                        setResult(h.result)
                        setPsxgResult(h.psxgResult)
                        setError(null)
                      }}
                      className="w-full text-left text-xs px-3 py-2 bg-[#222] border-2 border-[#000] hover:bg-[#2A2A2A] transition-none flex items-center gap-3 group"
                      style={{ boxShadow: '2px 2px 0px #000' }}
                    >
                      <span className="font-bold text-[#606060] w-6 shrink-0">#{history.length - i}</span>
                      <span className="font-bold font-mono tabular-nums text-[#A0A0A0] w-14 shrink-0">
                        ({h.params.shot_x.toFixed(0)},{h.params.shot_y.toFixed(0)})
                      </span>
                      <div className="flex items-center gap-2 ml-auto">
                        <span className="text-[10px] font-bold text-[#606060] uppercase">xG</span>
                        <span className="font-black text-[#22C55E] tabular-nums" style={{ minWidth: '3.5ch' }}>
                          {(h.result.xg * 100).toFixed(1)}%
                        </span>
                        {h.psxgResult && (
                          <>
                            <span className="text-[10px] font-bold text-[#606060] uppercase">PSxG</span>
                            <span className="font-black text-[#CE93D8] tabular-nums" style={{ minWidth: '3.5ch' }}>
                              {(h.psxgResult.psxg * 100).toFixed(1)}%
                            </span>
                            <span
                              className={`text-[10px] font-black tabular-nums ${
                                h.psxgResult.psxg > h.result.xg ? 'text-[#22C55E]' : 'text-[#EF4444]'
                              }`}
                              style={{ minWidth: '3ch' }}
                            >
                              {h.psxgResult.psxg > h.result.xg ? '▲' : '▼'}
                            </span>
                          </>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Error */}
            {error && !loading && (
              <div className="bg-[#1A1A1A] p-4 sm:p-5" style={{ border: '3px solid #EF4444', boxShadow: '6px 6px 0px #000' }}>
                <ResultsPanel result={null} psxgResult={null} error={error} loading={false} />
              </div>
            )}

            {/* Loading */}
            {loading && !result && (
              <div className="bg-[#1A1A1A] p-4 sm:p-5" style={{ border: '3px solid #000', boxShadow: '6px 6px 0px #000' }}>
                <ResultsPanel result={null} psxgResult={null} error={null} loading={true} />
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
                <ShotForm
              params={shotParams}
              psxgParams={psxgParams}
              onChange={setShotParams}
              onPsxgChange={setPsxgParams}
              onCalculate={calculateAll}
              loading={loading}
            />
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
