'use client'

import { useMemo, useRef, useState, useCallback } from 'react'
import { PITCH_WIDTH, PITCH_HEIGHT, GOAL_Y_CENTER } from '@/lib/types'

interface Position { x: number; y: number }

interface SoccerPitchProps {
  shot: Position
  gk: Position
  defenders: Position[]
  targetGoal: 'left' | 'right'
  width?: number
  height?: number
  onMoveShot?: (pos: Position) => void
  onMoveGk?: (pos: Position) => void
  onMoveDefender?: (index: number, pos: Position) => void
}

const SCALE = 5.5
type DragTarget = 'shot' | 'gk' | `defender-${number}` | null

export default function SoccerPitch({
  shot, gk, defenders, targetGoal,
  width = 820, height = 530,
  onMoveShot, onMoveGk, onMoveDefender,
}: SoccerPitchProps) {
  const svgRef = useRef<SVGSVGElement>(null)
  const [dragging, setDragging] = useState<DragTarget>(null)
  const [hovered, setHovered] = useState<DragTarget>(null)

  const viewBox = `0 0 ${PITCH_WIDTH * SCALE} ${PITCH_HEIGHT * SCALE}`
  const pw = PITCH_WIDTH * SCALE
  const ph = PITCH_HEIGHT * SCALE
  const gyc = GOAL_Y_CENTER * SCALE
  const targetGoalX = targetGoal === 'right' ? pw : 0
  const goalPost1Y = gyc - 3.66 * SCALE
  const goalPost2Y = gyc + 3.66 * SCALE

  const getPitchCoords = useCallback((clientX: number, clientY: number): Position | null => {
    const svg = svgRef.current
    if (!svg) return null
    const rect = svg.getBoundingClientRect()
    const svgX = ((clientX - rect.left) / rect.width) * (PITCH_WIDTH * SCALE)
    const svgY = ((clientY - rect.top) / rect.height) * (PITCH_HEIGHT * SCALE)
    return {
      x: Math.max(0, Math.min(PITCH_WIDTH, svgX / SCALE)),
      y: Math.max(0, Math.min(PITCH_HEIGHT, svgY / SCALE)),
    }
  }, [])

  const handlePointerDown = useCallback((target: DragTarget) => (e: React.PointerEvent) => {
    e.preventDefault()
    ;(e.target as SVGElement).setPointerCapture(e.pointerId)
    setDragging(target)
  }, [])

  const handlePointerMove = useCallback((e: React.PointerEvent) => {
    if (!dragging) return
    const coords = getPitchCoords(e.clientX, e.clientY)
    if (!coords) return
    if (dragging === 'shot' && onMoveShot) onMoveShot(coords)
    else if (dragging === 'gk' && onMoveGk) onMoveGk(coords)
    else if (dragging?.startsWith('defender-') && onMoveDefender) {
      const index = parseInt(dragging.split('-')[1], 10)
      if (!isNaN(index)) onMoveDefender(index, coords)
    }
  }, [dragging, getPitchCoords, onMoveShot, onMoveGk, onMoveDefender])

  const handlePointerUp = useCallback(() => setDragging(null), [])
  const handlePointerLeave = useCallback(() => setDragging(null), [])

  const isActive = (target: DragTarget) => dragging === target || hovered === target

  const shotDistance = useMemo(() => {
    const gx = targetGoal === 'right' ? 105 : 0, gy = 34
    return Math.sqrt((shot.x - gx) ** 2 + (shot.y - gy) ** 2)
  }, [shot, targetGoal])

  return (
    <div className="w-full flex justify-center select-none">
      <svg
        ref={svgRef}
        viewBox={viewBox}
        width={width}
        height={height}
        className="touch-none"
        style={{
          maxWidth: '100%', height: 'auto',
          cursor: dragging ? 'grabbing' : 'default',
          border: '3px solid #000',
          boxShadow: '6px 6px 0px #000',
        }}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerLeave}
      >
        {/* ── Pitch gradient + stripes ── */}
        <defs>
          <linearGradient id="pitchGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1a6b3a" />
            <stop offset="50%" stopColor="#20854a" />
            <stop offset="100%" stopColor="#1a6b3a" />
          </linearGradient>
          <pattern id="stripe" width={pw / 13} height={ph} patternUnits="userSpaceOnUse">
            <rect width={pw / 13} height={ph} fill="transparent" />
            <rect x={pw / 26} width={pw / 26} height={ph} fill="rgba(255,255,255,0.03)" />
          </pattern>
        </defs>
        <rect x={0} y={0} width={pw} height={ph} fill="url(#pitchGrad)" />
        <rect x={0} y={0} width={pw} height={ph} fill="url(#stripe)" />

        {/* ── Pitch markings (white, thicker for brutal) ── */}
        <rect x={SCALE} y={SCALE} width={pw - SCALE * 2} height={ph - SCALE * 2}
          fill="none" stroke="rgba(255,255,255,0.50)" strokeWidth={2} />
        <line x1={pw / 2} y1={SCALE} x2={pw / 2} y2={ph - SCALE}
          stroke="rgba(255,255,255,0.50)" strokeWidth={2} />
        <circle cx={pw / 2} cy={ph / 2} r={9.15 * SCALE}
          fill="none" stroke="rgba(255,255,255,0.50)" strokeWidth={2} />
        <circle cx={pw / 2} cy={ph / 2} r={4} fill="rgba(255,255,255,0.60)" stroke="#000" strokeWidth={1} />

        {/* Penalty areas */}
        <rect x={SCALE} y={gyc - 20.16 * SCALE} width={16.5 * SCALE} height={40.32 * SCALE}
          fill="none" stroke="rgba(255,255,255,0.50)" strokeWidth={2} />
        <rect x={pw - 16.5 * SCALE - SCALE} y={gyc - 20.16 * SCALE} width={16.5 * SCALE} height={40.32 * SCALE}
          fill="none" stroke="rgba(255,255,255,0.50)" strokeWidth={2} />
        {/* 6-yard boxes */}
        <rect x={SCALE} y={gyc - 9.16 * SCALE} width={5.5 * SCALE} height={18.32 * SCALE}
          fill="none" stroke="rgba(255,255,255,0.50)" strokeWidth={2} />
        <rect x={pw - 5.5 * SCALE - SCALE} y={gyc - 9.16 * SCALE} width={5.5 * SCALE} height={18.32 * SCALE}
          fill="none" stroke="rgba(255,255,255,0.50)" strokeWidth={2} />
        {/* Penalty spots */}
        <circle cx={11 * SCALE + SCALE} cy={ph / 2} r={4} fill="rgba(255,255,255,0.50)" />
        <circle cx={pw - 11 * SCALE - SCALE} cy={ph / 2} r={4} fill="rgba(255,255,255,0.50)" />

        {/* Goals */}
        {[0, pw - SCALE * 0.5].map((gx, i) => (
          <g key={i}>
            <rect x={gx} y={gyc - 3.66 * SCALE} width={SCALE * 0.5} height={7.32 * SCALE}
              fill="rgba(255,255,255,0.10)" stroke="rgba(255,255,255,0.80)" strokeWidth={3} />
          </g>
        ))}

        {/* ── Angle lines ── */}
        <g pointerEvents="none">
          <line x1={shot.x * SCALE} y1={shot.y * SCALE} x2={targetGoalX} y2={goalPost1Y}
            stroke="#000" strokeWidth={2} strokeDasharray="6 4" opacity={0.5} />
          <line x1={shot.x * SCALE} y1={shot.y * SCALE} x2={targetGoalX} y2={goalPost2Y}
            stroke="#000" strokeWidth={2} strokeDasharray="6 4" opacity={0.5} />
        </g>

        {/* ── Defenders (flat orange blocks) ── */}
        {defenders.map((def, i) => {
          const dx = def.x * SCALE, dy = def.y * SCALE
          const target: DragTarget = `defender-${i}`
          const active = isActive(target)
          const size = active ? 26 : 20
          return (
            <g key={`def-${i}`}
              style={{ cursor: 'grab' }}
              onPointerDown={handlePointerDown(target)}
              onPointerEnter={() => setHovered(target)}
              onPointerLeave={() => setHovered((h) => (h === target ? null : h))}
              opacity={dragging && dragging !== target ? 0.4 : 1}
            >
              <rect x={dx - size / 2} y={dy - size / 2} width={size} height={size}
                fill="#FF6B35" stroke="#000" strokeWidth={active ? 3 : 2} />
              <text x={dx} y={dy + 1} textAnchor="middle" dominantBaseline="central"
                fill="white" fontSize={active ? 12 : 10} fontWeight="900"
                fontFamily="Inter, sans-serif" pointerEvents="none">
                D{i + 1}
              </text>
            </g>
          )
        })}

        {/* ── GK influence zone (square, dashed) ── */}
        <rect x={gk.x * SCALE - 5 * SCALE} y={gk.y * SCALE - 5 * SCALE}
          width={10 * SCALE} height={10 * SCALE}
          fill="rgba(255,215,0,0.08)" stroke="rgba(255,215,0,0.4)" strokeWidth={2}
          strokeDasharray="6 4" pointerEvents="none" />

        {/* ── Goalkeeper (flat yellow block) ── */}
        <g style={{ cursor: 'grab' }}
          onPointerDown={handlePointerDown('gk')}
          onPointerEnter={() => setHovered('gk')}
          onPointerLeave={() => setHovered((h) => (h === 'gk' ? null : h))}
        >
          <rect x={gk.x * SCALE - 14} y={gk.y * SCALE - 14} width={28} height={28}
            fill="#FFD700" stroke="#000" strokeWidth={isActive('gk') ? 3 : 2}
            style={{ boxShadow: dragging === 'gk' ? 'none' : '3px 3px 0px #000' }} />
          <text x={gk.x * SCALE} y={gk.y * SCALE + 1} textAnchor="middle" dominantBaseline="central"
            fill="#000" fontSize={isActive('gk') ? 12 : 10} fontWeight="900"
            fontFamily="Inter, sans-serif" pointerEvents="none">
            GK
          </text>
        </g>

        {/* ── Shot marker (flat blue block) ── */}
        <g style={{ cursor: 'grab' }}
          onPointerDown={handlePointerDown('shot')}
          onPointerEnter={() => setHovered('shot')}
          onPointerLeave={() => setHovered((h) => (h === 'shot' ? null : h))}
        >
          <rect x={shot.x * SCALE - (isActive('shot') ? 18 : 14)}
                y={shot.y * SCALE - (isActive('shot') ? 18 : 14)}
                width={isActive('shot') ? 36 : 28}
                height={isActive('shot') ? 36 : 28}
            fill="#3B82F6" stroke="#000" strokeWidth={isActive('shot') ? 3 : 2.5}
            style={{ boxShadow: dragging === 'shot' ? 'none' : '4px 4px 0px #000' }} />
          <text x={shot.x * SCALE} y={shot.y * SCALE + 1} textAnchor="middle" dominantBaseline="central"
            fill="white" fontSize={isActive('shot') ? 18 : 14} fontWeight="900" fontFamily="Inter, sans-serif" pointerEvents="none">
            ⚽
          </text>
        </g>

        {/* ── Trajectory ── */}
        <path
          d={`M ${targetGoalX} ${gyc - 3.66 * SCALE} Q ${(shot.x * SCALE + targetGoalX) / 2} ${shot.y * SCALE} ${shot.x * SCALE} ${shot.y * SCALE}`}
          fill="none" stroke="#3B82F6" strokeWidth={2} strokeDasharray="6 4" opacity={0.5} pointerEvents="none" />

        {/* ── Coords badge ── */}
        <g pointerEvents="none">
          <rect x={8} y={ph - 28} width={120} height={20} fill="#000" />
          <text x={14} y={ph - 14} fill="#FFF" fontSize={9} fontFamily="Inter, sans-serif" fontWeight="bold">
            ({shot.x.toFixed(0)},{shot.y.toFixed(0)}) {shotDistance.toFixed(0)}m
          </text>
        </g>

        {/* ── Hint ── */}
        {!dragging && (
          <text x={pw / 2} y={ph - 12} textAnchor="middle"
            fill="rgba(255,255,255,0.20)" fontSize={9} fontFamily="Inter, sans-serif" fontWeight="bold" pointerEvents="none">
            DRAG ⚽ GK D1-D4 ON THE PITCH
          </text>
        )}
      </svg>
    </div>
  )
}
