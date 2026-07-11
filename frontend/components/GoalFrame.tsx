'use client'

import { useRef, useState, useCallback } from 'react'

const GOAL_WIDTH = 7.32
const GOAL_HEIGHT = 2.44

interface GoalFrameProps {
  shotEndX: number
  shotEndY: number
  gkX: number
  gkY: number
  shotSpeed: number
  zoneValues?: Record<string, number> | null
  zonesLoading?: boolean
  psxgResult?: { psxg: number; zone: string; save_difficulty: string } | null
  onShotEndChange: (x: number, y: number) => void
  onGkChange: (x: number, y: number) => void
}

function toSvgX(m: number) { return (m / GOAL_WIDTH) * 732 }
function toSvgY(m: number) { return (m / GOAL_HEIGHT) * 244 }
function fromSvgX(svgX: number) { return Math.max(0.05, Math.min(GOAL_WIDTH - 0.05, (svgX / 732) * GOAL_WIDTH)) }
function fromSvgY(svgY: number) { return Math.max(0.05, Math.min(GOAL_HEIGHT - 0.05, (svgY / 244) * GOAL_HEIGHT)) }

function zoneColor(psxg: number): string {
  if (psxg >= 0.85) return 'rgba(233,30,99,0.55)'
  if (psxg >= 0.70) return 'rgba(233,30,99,0.40)'
  if (psxg >= 0.50) return 'rgba(255,152,0,0.45)'
  if (psxg >= 0.35) return 'rgba(255,193,7,0.45)'
  if (psxg >= 0.20) return 'rgba(76,175,80,0.45)'
  return 'rgba(76,175,80,0.30)'
}

/* ─── Default zone values (base PSxG without GK position) ─── */
const DEFAULT_ZONES: Record<string, number> = {
  '2-0': 0.92, '2-1': 0.58, '2-2': 0.58, '2-3': 0.92,
  '1-0': 0.65, '1-1': 0.28, '1-2': 0.28, '1-3': 0.65,
  '0-0': 0.48, '0-1': 0.18, '0-2': 0.18, '0-3': 0.48,
}

export default function GoalFrame({
  shotEndX, shotEndY, gkX, gkY, shotSpeed,
  zoneValues, zonesLoading, psxgResult,
  onShotEndChange, onGkChange,
}: GoalFrameProps) {
  const svgRef = useRef<SVGSVGElement>(null)
  const [dragging, setDragging] = useState<'ball' | 'gk' | null>(null)

  const getSVGPoint = useCallback((clientX: number, clientY: number) => {
    const rect = svgRef.current!.getBoundingClientRect()
    return {
      x: ((clientX - rect.left) / rect.width) * 732,
      y: ((clientY - rect.top) / rect.height) * 244,
    }
  }, [])

  const handlePointerDown = useCallback((type: 'ball' | 'gk') => (e: React.PointerEvent) => {
    e.preventDefault()
    ;(e.target as Element).setPointerCapture(e.pointerId)
    setDragging(type)
  }, [])

  const handlePointerMove = useCallback((e: React.PointerEvent) => {
    if (!dragging) return
    const pt = getSVGPoint(e.clientX, e.clientY)
    if (dragging === 'ball') {
      onShotEndChange(fromSvgX(pt.x), fromSvgY(pt.y))
    } else {
      onGkChange(fromSvgX(pt.x), fromSvgY(pt.y))
    }
  }, [dragging, getSVGPoint, onShotEndChange, onGkChange])

  const handlePointerUp = useCallback(() => setDragging(null), [])

  const ballSvgX = toSvgX(shotEndX)
  const ballSvgY = toSvgY(shotEndY)
  const gkSvgX = toSvgX(gkX)
  const gkSvgY = toSvgY(gkY)

  const rows = 3, cols = 4
  const cellW = 732 / cols, cellH = 244 / rows

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-black uppercase tracking-wider flex items-center gap-2" style={{ color: 'var(--clr-accent-purple)' }}>
          <span>🥅</span> Goal Frame — PSxG Zones
        </h3>
        <div className="flex items-center gap-3">
          <span className="text-[10px] font-bold font-mono tabular-nums" style={{ color: 'var(--clr-text-secondary)' }}>
            {shotSpeed} km/h
          </span>
          {psxgResult && (
            <span
              className="text-[10px] font-black px-2 py-0.5 text-black"
              style={{
                border: '2px solid var(--clr-border)',
                background: psxgResult.save_difficulty === 'Nearly Impossible' ? '#E91E63' :
                  psxgResult.save_difficulty === 'Very Hard' ? '#FF9800' :
                  psxgResult.save_difficulty === 'Hard' ? '#EAB308' : 'var(--clr-accent-green)'
              }}
            >
              {psxgResult.save_difficulty}
            </span>
          )}
        </div>
      </div>

      <svg
        ref={svgRef}
        viewBox="0 0 732 244"
        className="w-full touch-none select-none"
        style={{ aspectRatio: '732/244', border: '3px solid #000', boxShadow: '4px 4px 0px #000' }}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
      >
        <defs>
          <pattern id="net-psxg" width="24" height="24" patternUnits="userSpaceOnUse">
            <path d="M 0 0 L 24 24 M 24 0 L 0 24" stroke="rgba(255,255,255,0.08)" strokeWidth={1} fill="none" />
          </pattern>
        </defs>

        {/* Background + net */}
        <rect x="0" y="0" width="732" height="244" fill="#0a1f0a" />
        <rect x="10" y="10" width="712" height="224" fill="url(#net-psxg)" />

        {/* 12 PSxG zones */}
        {zonesLoading && (
          <rect x="0" y="0" width="732" height="244" fill="rgba(0,0,0,0.30)" pointerEvents="none">
            <animate attributeName="opacity" values="0.3;0.5;0.3" dur="1.5s" repeatCount="indefinite" />
          </rect>
        )}
        {Array.from({ length: rows * cols }, (_, i) => {
          const r = Math.floor(i / cols)
          const c = i % cols
          const key = `${rows - 1 - r}-${c}`
          const psxg = (zoneValues && zoneValues[key] != null) ? zoneValues[key] : (DEFAULT_ZONES[key] ?? 0)
          const cx = c * cellW + cellW / 2
          const cy = r * cellH + cellH / 2
          return (
            <g key={key}>
              <rect
                x={c * cellW + 4} y={r * cellH + 4}
                width={cellW - 8} height={cellH - 8} rx={3}
                fill={zoneColor(psxg)}
                stroke="rgba(255,255,255,0.20)" strokeWidth={1}
              />
              <text
                x={cx} y={cy - 4}
                textAnchor="middle" dominantBaseline="middle"
                fill={psxg >= 0.50 ? '#fff' : 'rgba(255,255,255,0.9)'}
                fontSize={16} fontWeight="bold"
                fontFamily="monospace"
              >
                {(psxg * 100).toFixed(0)}%
              </text>
            </g>
          )
        })}

        {/* Grid lines */}
        {[1, 2, 3].map(c => (
          <line key={`gv${c}`} x1={c * cellW} y1={0} x2={c * cellW} y2={244}
            stroke="rgba(255,255,255,0.25)" strokeWidth={1} />
        ))}
        {[1, 2].map(r => (
          <line key={`gh${r}`} x1={0} y1={r * cellH} x2={732} y2={r * cellH}
            stroke="rgba(255,255,255,0.25)" strokeWidth={1} />
        ))}

        {/* Posts & crossbar */}
        <rect x={0} y={0} width={10} height={244} fill="#e0e0e0" stroke="#bbb" strokeWidth={1} />
        <rect x={722} y={0} width={10} height={244} fill="#e0e0e0" stroke="#bbb" strokeWidth={1} />
        <rect x={0} y={0} width={732} height={10} fill="#e0e0e0" stroke="#bbb" strokeWidth={1} />

        {/* Ground */}
        <rect x={10} y={232} width={712} height={12} fill="rgba(76,175,80,0.20)" />
        <text x={366} y={242} fill="rgba(255,255,255,0.3)" fontSize={9} textAnchor="middle">GROUND LEVEL</text>

        {/* GK (draggable) — PSxG model style: red body, round head, green gloves */}
        <g
          style={{ cursor: dragging === 'gk' ? 'grabbing' : 'grab', touchAction: 'none' }}
          opacity={dragging && dragging !== 'gk' ? 0.5 : 1}
          onPointerDown={handlePointerDown('gk')}
        >
          {/* Shadow */}
          <ellipse cx={gkSvgX} cy={gkSvgY + 34} rx={22} ry={6} fill="rgba(0,0,0,0.35)" />

          {/* Gloves — green circles at sides */}
          <circle cx={gkSvgX - 20} cy={gkSvgY + 8} r={6} fill="#2ecc71" stroke="#27ae60" strokeWidth={1.5} />
          <circle cx={gkSvgX + 20} cy={gkSvgY + 8} r={6} fill="#2ecc71" stroke="#27ae60" strokeWidth={1.5} />

          {/* Body — red rounded rectangle (keeper jersey) */}
          <rect x={gkSvgX - 15} y={gkSvgY - 8} width={30} height={42} rx={4} fill="#e74c3c" stroke="#c0392b" strokeWidth={2} />

          {/* Head — skin-toned circle */}
          <circle cx={gkSvgX} cy={gkSvgY - 18} r={10} fill="#f5d0c5" stroke="#d4a999" strokeWidth={1.5} />

          {/* GK label */}
          <text x={gkSvgX} y={gkSvgY + 52} fill="#e74c3c" fontSize={10} textAnchor="middle" fontWeight="bold" fontFamily="monospace">GK</text>
        </g>

        {/* Ball (draggable) */}
        <g
          style={{ cursor: dragging === 'ball' ? 'grabbing' : 'grab', touchAction: 'none' }}
          opacity={dragging && dragging !== 'ball' ? 0.5 : 1}
          onPointerDown={handlePointerDown('ball')}
        >
          <circle cx={ballSvgX} cy={ballSvgY} r={14} fill="#fff" stroke="#333" strokeWidth={2.5} />
          <circle cx={ballSvgX} cy={ballSvgY} r={5} fill="none" stroke="#333" strokeWidth={1.5} />
          <text x={ballSvgX} y={ballSvgY + 26} fill="#4CAF50" fontSize={11} textAnchor="middle" fontWeight="bold">BALL</text>
        </g>
      </svg>

      {/* Position info */}
      <div className="grid grid-cols-2 gap-2 text-[11px] font-bold">
        <div className="flex items-center gap-2 px-3 py-2"
          style={{ background: 'var(--clr-surface-card)', border: '2px solid var(--clr-border)', boxShadow: '2px 2px 0px var(--clr-border)' }}>
          <span style={{ color: 'var(--clr-accent-green)' }}>🎯 Ball:</span>
          <span className="font-mono tabular-nums" style={{ color: 'var(--clr-text-primary)' }}>
            ({shotEndX.toFixed(2)}m, {shotEndY.toFixed(2)}m)
          </span>
        </div>
        <div className="flex items-center gap-2 px-3 py-2"
          style={{ background: 'var(--clr-surface-card)', border: '2px solid var(--clr-border)', boxShadow: '2px 2px 0px var(--clr-border)' }}>
          <span style={{ color: 'var(--clr-accent-red)' }}>🧤 GK:</span>
          <span className="font-mono tabular-nums" style={{ color: 'var(--clr-text-primary)' }}>
            ({gkX.toFixed(2)}m, {gkY.toFixed(2)}m)
          </span>
        </div>
      </div>
    </div>
  )
}
