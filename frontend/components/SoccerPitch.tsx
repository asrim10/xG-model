'use client'

import { useMemo, useRef, useState, useCallback } from 'react'
import { PITCH_WIDTH, PITCH_HEIGHT, GOAL_Y_CENTER } from '@/lib/types'

interface Position {
  x: number
  y: number
}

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

const SCALE = 5.5 // pixels per meter

type DragTarget = 'shot' | 'gk' | `defender-${number}` | null

export default function SoccerPitch({
  shot,
  gk,
  defenders,
  targetGoal,
  width = 580,
  height = 380,
  onMoveShot,
  onMoveGk,
  onMoveDefender,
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

  // Convert mouse/pointer event to pitch coordinates
  const getPitchCoords = useCallback(
    (clientX: number, clientY: number): Position | null => {
      const svg = svgRef.current
      if (!svg) return null
      const rect = svg.getBoundingClientRect()
      // Calculate SVG viewBox coordinates from mouse position
      const svgX = ((clientX - rect.left) / rect.width) * (PITCH_WIDTH * SCALE)
      const svgY = ((clientY - rect.top) / rect.height) * (PITCH_HEIGHT * SCALE)
      return {
        x: Math.max(0, Math.min(PITCH_WIDTH, svgX / SCALE)),
        y: Math.max(0, Math.min(PITCH_HEIGHT, svgY / SCALE)),
      }
    },
    []
  )

  const handlePointerDown = useCallback(
    (target: DragTarget) => (e: React.PointerEvent) => {
      e.preventDefault()
      ;(e.target as SVGElement).setPointerCapture(e.pointerId)
      setDragging(target)
    },
    []
  )

  const handlePointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (!dragging) return
      const coords = getPitchCoords(e.clientX, e.clientY)
      if (!coords) return

      if (dragging === 'shot' && onMoveShot) {
        onMoveShot(coords)
      } else if (dragging === 'gk' && onMoveGk) {
        onMoveGk(coords)
      } else if (dragging?.startsWith('defender-') && onMoveDefender) {
        const index = parseInt(dragging.split('-')[1], 10)
        if (!isNaN(index)) {
          onMoveDefender(index, coords)
        }
      }
    },
    [dragging, getPitchCoords, onMoveShot, onMoveGk, onMoveDefender]
  )

  const handlePointerUp = useCallback(() => {
    setDragging(null)
  }, [])

  const handlePointerLeave = useCallback(() => {
    setDragging(null)
  }, [])

  // Angle lines from shot to goal posts
  const angleLines = useMemo(() => {
    if (!shot) return null
    const sx = shot.x * SCALE
    const sy = shot.y * SCALE
    return (
      <>
        <line
          x1={sx}
          y1={sy}
          x2={targetGoalX}
          y2={goalPost1Y}
          stroke="rgba(34, 197, 94, 0.25)"
          strokeWidth={1.5}
          strokeDasharray="6 4"
        />
        <line
          x1={sx}
          y1={sy}
          x2={targetGoalX}
          y2={goalPost2Y}
          stroke="rgba(34, 197, 94, 0.25)"
          strokeWidth={1.5}
          strokeDasharray="6 4"
        />
      </>
    )
  }, [shot, targetGoalX, goalPost1Y, goalPost2Y])

  const isDraggingOrHovered = (target: DragTarget) =>
    dragging === target || hovered === target

  return (
    <div className="w-full flex justify-center select-none">
      <svg
        ref={svgRef}
        viewBox={viewBox}
        width={width}
        height={height}
        className="rounded-xl shadow-lg border border-zinc-200 dark:border-zinc-700 touch-none"
        style={{ maxWidth: '100%', height: 'auto', cursor: dragging ? 'grabbing' : 'default' }}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerLeave}
      >
        {/* Pitch background */}
        <defs>
          <linearGradient id="pitchGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2d8a4e" />
            <stop offset="50%" stopColor="#3ba35d" />
            <stop offset="100%" stopColor="#2d8a4e" />
          </linearGradient>
          <pattern id="stripe" width={pw / 13} height={ph} patternUnits="userSpaceOnUse">
            <rect width={pw / 13} height={ph} fill="transparent" />
            <rect x={pw / 26} width={pw / 26} height={ph} fill="rgba(255,255,255,0.03)" />
          </pattern>
          <filter id="shadow1" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="1" stdDeviation="2" floodOpacity="0.3" />
          </filter>
          <filter id="glow">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id="dragGlow">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Grass */}
        <rect x={0} y={0} width={pw} height={ph} fill="url(#pitchGrad)" />
        <rect x={0} y={0} width={pw} height={ph} fill="url(#stripe)" />

        {/* Pitch outline */}
        <rect
          x={SCALE}
          y={SCALE}
          width={pw - SCALE * 2}
          height={ph - SCALE * 2}
          fill="none"
          stroke="rgba(255,255,255,0.4)"
          strokeWidth={1.5}
        />

        {/* Center line */}
        <line
          x1={pw / 2}
          y1={SCALE}
          x2={pw / 2}
          y2={ph - SCALE}
          stroke="rgba(255,255,255,0.4)"
          strokeWidth={1.5}
        />

        {/* Center circle */}
        <circle
          cx={pw / 2}
          cy={ph / 2}
          r={9.15 * SCALE}
          fill="none"
          stroke="rgba(255,255,255,0.4)"
          strokeWidth={1.5}
        />

        {/* Center spot */}
        <circle cx={pw / 2} cy={ph / 2} r={3} fill="rgba(255,255,255,0.5)" />

        {/* Left penalty area */}
        <rect
          x={SCALE}
          y={gyc - 20.16 * SCALE}
          width={16.5 * SCALE}
          height={40.32 * SCALE}
          fill="none"
          stroke="rgba(255,255,255,0.4)"
          strokeWidth={1.5}
        />

        {/* Right penalty area */}
        <rect
          x={pw - 16.5 * SCALE - SCALE}
          y={gyc - 20.16 * SCALE}
          width={16.5 * SCALE}
          height={40.32 * SCALE}
          fill="none"
          stroke="rgba(255,255,255,0.4)"
          strokeWidth={1.5}
        />

        {/* Left goal area (6-yard box) */}
        <rect
          x={SCALE}
          y={gyc - 9.16 * SCALE}
          width={5.5 * SCALE}
          height={18.32 * SCALE}
          fill="none"
          stroke="rgba(255,255,255,0.4)"
          strokeWidth={1.5}
        />

        {/* Right goal area (6-yard box) */}
        <rect
          x={pw - 5.5 * SCALE - SCALE}
          y={gyc - 9.16 * SCALE}
          width={5.5 * SCALE}
          height={18.32 * SCALE}
          fill="none"
          stroke="rgba(255,255,255,0.4)"
          strokeWidth={1.5}
        />

        {/* Left goal */}
        <rect
          x={0}
          y={gyc - 3.66 * SCALE}
          width={SCALE * 0.5}
          height={7.32 * SCALE}
          fill="none"
          stroke="rgba(255,255,255,0.7)"
          strokeWidth={2.5}
          rx={1}
        />
        <rect
          x={0}
          y={gyc - 3.66 * SCALE}
          width={SCALE * 0.5}
          height={7.32 * SCALE}
          fill="rgba(255,255,255,0.08)"
          stroke="rgba(255,255,255,0.3)"
          strokeWidth={0.5}
        />

        {/* Right goal */}
        <rect
          x={pw - SCALE * 0.5}
          y={gyc - 3.66 * SCALE}
          width={SCALE * 0.5}
          height={7.32 * SCALE}
          fill="none"
          stroke="rgba(255,255,255,0.7)"
          strokeWidth={2.5}
          rx={1}
        />
        <rect
          x={pw - SCALE * 0.5}
          y={gyc - 3.66 * SCALE}
          width={SCALE * 0.5}
          height={7.32 * SCALE}
          fill="rgba(255,255,255,0.08)"
          stroke="rgba(255,255,255,0.3)"
          strokeWidth={0.5}
        />

        {/* Penalty spots */}
        <circle cx={11 * SCALE + SCALE} cy={ph / 2} r={3} fill="rgba(255,255,255,0.4)" />
        <circle cx={pw - 11 * SCALE - SCALE} cy={ph / 2} r={3} fill="rgba(255,255,255,0.4)" />

        {/* Shot-to-goal angle lines */}
        {angleLines}

        {/* Defenders */}
        {defenders.map((def, i) => {
          const dx = def.x * SCALE
          const dy = def.y * SCALE
          const target: DragTarget = `defender-${i}`
          const active = isDraggingOrHovered(target)
          return (
            <g
              key={`def-${i}`}
              filter={dragging === target ? 'url(#dragGlow)' : 'url(#shadow1)'}
              style={{ cursor: 'grab' }}
              onPointerDown={handlePointerDown(target)}
              onPointerEnter={() => setHovered(target)}
              onPointerLeave={() => setHovered((h) => (h === target ? null : h))}
              opacity={dragging && dragging !== target ? 0.5 : 1}
            >
              <circle
                cx={dx}
                cy={dy}
                r={active ? 14 : 10}
                fill="#f97316"
                stroke="#ea580c"
                strokeWidth={active ? 3 : 2}
                opacity={0.9}
              />
              <text
                x={dx}
                y={dy + 1}
                textAnchor="middle"
                dominantBaseline="central"
                fill="white"
                fontSize={9}
                fontWeight="bold"
                fontFamily="sans-serif"
                pointerEvents="none"
              >
                D{i + 1}
              </text>
            </g>
          )
        })}

        {/* Goalkeeper */}
        <g
          filter={dragging === 'gk' ? 'url(#dragGlow)' : 'url(#glow)'}
          style={{ cursor: 'grab' }}
          onPointerDown={handlePointerDown('gk')}
          onPointerEnter={() => setHovered('gk')}
          onPointerLeave={() => setHovered((h) => (h === 'gk' ? null : h))}
        >
          <circle
            cx={gk.x * SCALE}
            cy={gk.y * SCALE}
            r={isDraggingOrHovered('gk') ? 18 : 14}
            fill="#eab308"
            stroke="#ca8a04"
            strokeWidth={isDraggingOrHovered('gk') ? 3 : 2.5}
          />
          <text
            x={gk.x * SCALE}
            y={gk.y * SCALE + 1}
            textAnchor="middle"
            dominantBaseline="central"
            fill="white"
            fontSize={9}
            fontWeight="bold"
            fontFamily="sans-serif"
            pointerEvents="none"
          >
            GK
          </text>
        </g>
        {/* GK influence zone */}
        <circle
          cx={gk.x * SCALE}
          cy={gk.y * SCALE}
          r={5 * SCALE}
          fill="rgba(234, 179, 8, 0.08)"
          stroke="rgba(234, 179, 8, 0.2)"
          strokeWidth={1}
          strokeDasharray="4 3"
          pointerEvents="none"
        />

        {/* Shot position */}
        <g
          filter={dragging === 'shot' ? 'url(#dragGlow)' : 'url(#glow)'}
          style={{ cursor: 'grab' }}
          onPointerDown={handlePointerDown('shot')}
          onPointerEnter={() => setHovered('shot')}
          onPointerLeave={() => setHovered((h) => (h === 'shot' ? null : h))}
        >
          <circle
            cx={shot.x * SCALE}
            cy={shot.y * SCALE}
            r={isDraggingOrHovered('shot') ? 20 : 16}
            fill="#3b82f6"
            stroke="#2563eb"
            strokeWidth={isDraggingOrHovered('shot') ? 3.5 : 3}
          />
          <text
            x={shot.x * SCALE}
            y={shot.y * SCALE + 1}
            textAnchor="middle"
            dominantBaseline="central"
            fill="white"
            fontSize={10}
            fontWeight="bold"
            fontFamily="sans-serif"
            pointerEvents="none"
          >
            ⚽
          </text>
        </g>
        {/* Shot trajectory arc */}
        <path
          d={`M ${targetGoalX} ${gyc - 3.66 * SCALE} Q ${(shot.x * SCALE + targetGoalX) / 2} ${shot.y * SCALE} ${shot.x * SCALE} ${shot.y * SCALE}`}
          fill="none"
          stroke="rgba(59, 130, 246, 0.3)"
          strokeWidth={1.5}
          strokeDasharray="5 3"
          pointerEvents="none"
        />

        {/* Coordinate labels */}
        <text x={8} y={ph - 8} fill="rgba(255,255,255,0.5)" fontSize={9} fontFamily="sans-serif" pointerEvents="none">
          {shot.x.toFixed(1)}m, {shot.y.toFixed(1)}m
        </text>

        {/* Drag instruction hint */}
        {!dragging && (
          <text
            x={pw / 2}
            y={ph - 12}
            textAnchor="middle"
            fill="rgba(255,255,255,0.2)"
            fontSize={9}
            fontFamily="sans-serif"
            pointerEvents="none"
          >
            Drag ⚽ GK and D1-D4 directly on the pitch
          </text>
        )}
      </svg>
    </div>
  )
}
