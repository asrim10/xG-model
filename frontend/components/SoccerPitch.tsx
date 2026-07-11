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
  showVoronoi?: boolean
  showXgGrid?: boolean
  onMoveShot?: (pos: Position) => void
  onMoveGk?: (pos: Position) => void
  onMoveDefender?: (index: number, pos: Position) => void
}

const SCALE = 5.5
const GOAL_HALF = 3.66

type DragTarget = 'shot' | 'gk' | `defender-${number}` | null

// ─── Math helpers ───

function dist(ax: number, ay: number, bx: number, by: number) {
  return Math.sqrt((ax - bx) ** 2 + (ay - by) ** 2)
}

function pointToLineDist(px: number, py: number, x1: number, y1: number, x2: number, y2: number) {
  const A = px - x1, B = py - y1, C = x2 - x1, D = y2 - y1
  const dot = A * C + B * D
  const lenSq = C * C + D * D
  let param = lenSq !== 0 ? dot / lenSq : -1
  let xx: number, yy: number
  if (param < 0) { xx = x1; yy = y1 }
  else if (param > 1) { xx = x2; yy = y2 }
  else { xx = x1 + param * C; yy = y1 + param * D }
  return dist(px, py, xx, yy)
}

function isPointInCorridor(px: number, py: number, sx: number, sy: number, gx: number, gTop: number, gBot: number) {
  const cw = 4
  const poly = [
    { x: sx, y: sy - cw }, { x: gx, y: gTop },
    { x: gx, y: gBot }, { x: sx, y: sy + cw },
  ]
  let inside = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x, yi = poly[i].y, xj = poly[j].x, yj = poly[j].y
    if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}

interface DefenderAnalysis {
  index: number
  x: number
  y: number
  onShotLine: boolean
  blockingProbability: number
  priority: number
}

function analyzeDefenders(
  shot: Position, defenders: Position[], targetGoal: 'left' | 'right',
  gk: Position,
): DefenderAnalysis[] {
  const gx = targetGoal === 'right' ? 105 : 0
  const gTop = GOAL_Y_CENTER - GOAL_HALF
  const gBot = GOAL_Y_CENTER + GOAL_HALF
  const gcy = GOAL_Y_CENTER

  return defenders.map((d, i) => {
    const dToLine = pointToLineDist(d.x, d.y, shot.x, shot.y, gx, gcy)
    const inCorridor = isPointInCorridor(d.x, d.y, shot.x, shot.y, gx, gTop, gBot)
    const distFromShot = dist(d.x, d.y, shot.x, shot.y)
    const distFromGoal = dist(d.x, d.y, gx, gcy)
    const isBetween = gx > shot.x
      ? (d.x > shot.x && d.x < gx)
      : (d.x < shot.x && d.x > gx)
    const onShotLine = inCorridor && isBetween && distFromShot <= 20

    let bp = 0
    if (onShotLine) {
      const lineProb = Math.max(0, 50 - dToLine * 10)
      const distFactor = Math.max(0, 30 - distFromShot * 1.5)
      bp = lineProb + distFactor
    }
    return { index: i, x: d.x, y: d.y, onShotLine, blockingProbability: Math.min(100, bp), priority: 0 }
  })
}

function computeVoronoiCell(
  cx: number, cy: number, allPoints: { x: number; y: number }[],
  bounds: { minX: number; maxX: number; minY: number; maxY: number },
): { x: number; y: number }[] {
  const vertices: { x: number; y: number }[] = []
  const numSamples = 32
  const maxR = 200
  for (let i = 0; i < numSamples; i++) {
    const angle = (i * 2 * Math.PI) / numSamples
    const dx = Math.cos(angle), dy = Math.sin(angle)
    let lo = 0, hi = maxR
    for (let iter = 0; iter < 20; iter++) {
      const r = (lo + hi) / 2
      const tx = cx + dx * r, ty = cy + dy * r
      let closest = dist(tx, ty, cx, cy)
      let isClosest = true
      for (const other of allPoints) {
        if (other.x === cx && other.y === cy) continue
        const d = dist(tx, ty, other.x, other.y)
        if (d < closest - 0.5) { isClosest = false; break }
      }
      if (isClosest) lo = r; else hi = r
    }
    const fr = (lo + hi) / 2
    vertices.push({
      x: Math.max(bounds.minX, Math.min(bounds.maxX, cx + dx * fr)),
      y: Math.max(bounds.minY, Math.min(bounds.maxY, cy + dy * fr)),
    })
  }
  return vertices
}

function centroid(poly: { x: number; y: number }[]) {
  const s = poly.reduce((a, p) => ({ x: a.x + p.x, y: a.y + p.y }), { x: 0, y: 0 })
  return { x: s.x / poly.length, y: s.y / poly.length }
}

// ─── True viewing angle between the two goal posts ───

function calcTrueAngle(shot: Position, targetGoal: 'left' | 'right') {
  const gx = targetGoal === 'right' ? 105 : 0
  const vy1 = GOAL_Y_CENTER - GOAL_HALF - shot.y
  const vy2 = GOAL_Y_CENTER + GOAL_HALF - shot.y
  const vx = gx - shot.x
  const dot = vx * vx + vy1 * vy2
  const n1 = Math.sqrt(vx * vx + vy1 * vy1)
  const n2 = Math.sqrt(vx * vx + vy2 * vy2)
  return n1 * n2 > 0
    ? Math.acos(Math.max(-1, Math.min(1, dot / (n1 * n2)))) * (180 / Math.PI)
    : 0
}

// ─── Component ───

// ─── xG Grid zone definitions (historical ranges) ───

function buildXgGridZones(scale: number) {
  const zones: { x: number; y: number; w: number; h: number; label: string; color: string; opacity: number }[] = []
  const s = scale
  const add = (cx: number, w: number, y: number, h: number, label: string, color: string, opacity: number) => {
    zones.push({ x: (cx - w / 2) * s, y: y * s, w: w * s, h: h * s, label, color, opacity })
    // Mirror for left goal
    zones.push({ x: (PITCH_WIDTH - cx - w / 2) * s, y: y * s, w: w * s, h: h * s, label, color, opacity })
  }
  add(102, 4, 26.5, 15, '15-20%', '#00ff00', 0.25)
  add(96, 5, 26.5, 15, '8-12%', '#7CFC00', 0.20)
  add(89, 5, 29, 10, '4-6%', '#FFFF00', 0.18)
  add(89, 5, 21, 8, '3-4%', '#FFD700', 0.15)
  add(89, 5, 39, 8, '3-4%', '#FFD700', 0.15)
  add(82, 6, 29, 10, '3-5%', '#FFA500', 0.12)
  add(74, 9, 29, 10, '0-2%', '#FF6347', 0.08)
  add(62, 12, 27, 16, '0-1%', '#DC143C', 0.06)
  return zones
}

export default function SoccerPitch({
  shot, gk, defenders, targetGoal,
  width = 820, height = 530,
  showVoronoi = false,
  showXgGrid = false,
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
  const goalPost1Y = gyc - GOAL_HALF * SCALE
  const goalPost2Y = gyc + GOAL_HALF * SCALE

  const gx = targetGoal === 'right' ? PITCH_WIDTH : 0

  const getPitchCoords = useCallback((clientX: number, clientY: number): Position | null => {
    const svg = svgRef.current
    if (!svg) return null
    const rect = svg.getBoundingClientRect()
    return {
      x: Math.max(0, Math.min(PITCH_WIDTH, ((clientX - rect.left) / rect.width) * pw / SCALE)),
      y: Math.max(0, Math.min(PITCH_HEIGHT, ((clientY - rect.top) / rect.height) * ph / SCALE)),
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
  const isActive = (target: DragTarget) => dragging === target || hovered === target

  const shotDistance = useMemo(() => {
    const gy = GOAL_Y_CENTER
    return dist(shot.x, shot.y, gx, gy)
  }, [shot, gx])

  const trueAngle = useMemo(() => calcTrueAngle(shot, targetGoal), [shot, targetGoal])
  const gkDistance = useMemo(() => dist(shot.x, shot.y, gk.x, gk.y), [shot, gk])

  // Defender blocking analysis
  const blockingAnalysis = useMemo(
    () => analyzeDefenders(shot, defenders, targetGoal, gk),
    [shot, defenders, targetGoal, gk],
  )
  const defendersOnLine = useMemo(
    () => blockingAnalysis.filter(d => d.onShotLine && d.blockingProbability > 0).sort((a, b) => b.blockingProbability - a.blockingProbability)
      .map((d, i) => ({ ...d, priority: i + 1 })),
    [blockingAnalysis],
  )

  // xG Grid zones (memoized)
  const xgGridZones = useMemo(() => showXgGrid ? buildXgGridZones(SCALE) : null, [showXgGrid])

  // Voronoi data
  const voronoiData = useMemo(() => {
    if (!showVoronoi) return null
    const allPoints = [
      { x: shot.x, y: shot.y },
      { x: gk.x, y: gk.y },
      ...defenders.map(d => ({ x: d.x, y: d.y })),
    ]
    const bounds = { minX: 0, maxX: PITCH_WIDTH, minY: 0, maxY: PITCH_HEIGHT }
    return allPoints.map((p, i) => {
      const cell = computeVoronoiCell(p.x, p.y, allPoints, bounds)
      const cent = centroid(cell)
      let label: string, color: string, fill: string
      if (i === 0) { label = '⚽'; color = '#666'; fill = 'rgba(120,120,120,0.12)' }
      else if (i === 1) { label = 'GK'; color = '#FF5722'; fill = 'rgba(255,87,34,0.15)' }
      else { label = `D${i - 1}`; color = '#00BCD4'; fill = 'rgba(0,188,212,0.12)' }
      return { cell, centroid: cent, label, color, fill, stroke: color }
    })
  }, [showVoronoi, shot, gk, defenders])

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
          border: '3px solid var(--clr-border)',
          boxShadow: '6px 6px 0px var(--clr-border)',
        }}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
      >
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

        {/* ── Dimension label ── */}
        <text x={pw / 2} y={SCALE + 14}
          textAnchor="middle"
          fill="var(--clr-text-tertiary)" fontSize={10} fontWeight="bold" fontFamily="monospace"
          pointerEvents="none">
          105m × 68m
        </text>

        {/* ── Pitch markings ── */}
        <rect x={SCALE} y={SCALE} width={pw - SCALE * 2} height={ph - SCALE * 2}
          fill="none" stroke="rgba(255,255,255,0.50)" strokeWidth={2} />
        <line x1={pw / 2} y1={SCALE} x2={pw / 2} y2={ph - SCALE}
          stroke="rgba(255,255,255,0.50)" strokeWidth={2} />
        <circle cx={pw / 2} cy={ph / 2} r={9.15 * SCALE}
          fill="none" stroke="rgba(255,255,255,0.50)" strokeWidth={2} />
        <circle cx={pw / 2} cy={ph / 2} r={4} fill="rgba(255,255,255,0.60)" stroke="#000" strokeWidth={1} />
        <rect x={SCALE} y={gyc - 20.16 * SCALE} width={16.5 * SCALE} height={40.32 * SCALE}
          fill="none" stroke="rgba(255,255,255,0.50)" strokeWidth={2} />
        <rect x={pw - 16.5 * SCALE - SCALE} y={gyc - 20.16 * SCALE} width={16.5 * SCALE} height={40.32 * SCALE}
          fill="none" stroke="rgba(255,255,255,0.50)" strokeWidth={2} />
        <rect x={SCALE} y={gyc - 9.16 * SCALE} width={5.5 * SCALE} height={18.32 * SCALE}
          fill="none" stroke="rgba(255,255,255,0.50)" strokeWidth={2} />
        <rect x={pw - 5.5 * SCALE - SCALE} y={gyc - 9.16 * SCALE} width={5.5 * SCALE} height={18.32 * SCALE}
          fill="none" stroke="rgba(255,255,255,0.50)" strokeWidth={2} />
        <circle cx={11 * SCALE + SCALE} cy={ph / 2} r={4} fill="rgba(255,255,255,0.50)" />
        <circle cx={pw - 11 * SCALE - SCALE} cy={ph / 2} r={4} fill="rgba(255,255,255,0.50)" />
        {[0, pw - SCALE * 0.5].map((gx, i) => (
          <g key={i}>
            <rect x={gx} y={gyc - GOAL_HALF * SCALE} width={SCALE * 0.5} height={GOAL_HALF * 2 * SCALE}
              fill="rgba(255,255,255,0.10)" stroke="rgba(255,255,255,0.80)" strokeWidth={3} />
          </g>
        ))}

        {/* ── xG Grid overlay ── */}
        {showXgGrid && xgGridZones && (
          <g pointerEvents="none">
            {xgGridZones.map((z, i) => (
                <g key={i}>
                  <rect x={z.x} y={z.y} width={z.w} height={z.h}
                    fill={z.color} opacity={z.opacity} stroke="#333" strokeWidth={1} />
                  <text x={z.x + z.w / 2} y={z.y + z.h / 2 - 3}
                    textAnchor="middle" dominantBaseline="middle"
                    fill="#000" fontSize={7} fontWeight="bold" pointerEvents="none">
                    {z.label}
                  </text>
                  <text x={z.x + z.w / 2} y={z.y + z.h / 2 + 7}
                    textAnchor="middle" dominantBaseline="middle"
                    fill="#333" fontSize={5} fontStyle="italic" pointerEvents="none">
                    hist
                  </text>
                </g>
              ))}
            </g>
          )
        }

        {/* ── Voronoi overlay ── */}
        {showVoronoi && voronoiData && (
          <g pointerEvents="none">
            {voronoiData.map((v, i) => (
              <g key={i}>
                <polygon
                  points={v.cell.map(p => `${p.x * SCALE},${p.y * SCALE}`).join(' ')}
                  fill={v.fill} stroke={v.stroke} strokeWidth={1.5}
                />
                <text
                  x={v.centroid.x * SCALE} y={v.centroid.y * SCALE}
                  textAnchor="middle" dominantBaseline="middle"
                  fill={v.color} fontSize={14} fontWeight="bold"
                >
                  {v.label}
                </text>
              </g>
            ))}
          </g>
        )}

        {/* ── Shot corridor (shaded cone from shooter to goal) ── */}
        <g pointerEvents="none">
          <path
            d={`M ${shot.x * SCALE} ${(shot.y - 4) * SCALE} L ${targetGoalX} ${goalPost1Y} L ${targetGoalX} ${goalPost2Y} L ${shot.x * SCALE} ${(shot.y + 4) * SCALE} Z`}
            fill="rgba(255,20,147,0.12)" stroke="rgba(255,0,255,0.5)" strokeWidth={1.5} strokeDasharray="8 4"
          />
        </g>

        {/* ── Angle lines ── */}
        <g pointerEvents="none">
          <line x1={shot.x * SCALE} y1={shot.y * SCALE} x2={targetGoalX} y2={goalPost1Y}
            stroke="rgba(255,0,0,0.5)" strokeWidth={2} strokeDasharray="6 4" />
          <line x1={shot.x * SCALE} y1={shot.y * SCALE} x2={targetGoalX} y2={goalPost2Y}
            stroke="rgba(255,0,0,0.5)" strokeWidth={2} strokeDasharray="6 4" />
        </g>

        {/* ── Trajectory line to goal center ── */}
        <g pointerEvents="none">
          <line x1={shot.x * SCALE} y1={shot.y * SCALE}
            x2={targetGoalX} y2={gyc}
            stroke="rgba(255,0,0,0.6)" strokeWidth={2.5} strokeDasharray="10 5" />
        </g>

        {/* ── Angle value badge near shot ── */}
        <g pointerEvents="none">            <rect x={shot.x * SCALE + 10} y={shot.y * SCALE - 22} width={30} height={13} rx={3}
            fill="var(--clr-surface-elevated)" stroke="var(--clr-accent-red)" strokeWidth={0.5} />
          <text x={shot.x * SCALE + 25} y={shot.y * SCALE - 13}
            fill="var(--clr-accent-red)" fontSize={7} textAnchor="middle" fontWeight="bold" fontFamily="monospace">
            {trueAngle.toFixed(1)}°
          </text>
        </g>

        {/* ── Defender blocking highlights ── */}
        {defendersOnLine.map((d) => {
          const dx = d.x * SCALE, dy = d.y * SCALE
          const strokeClr = d.priority === 1 ? '#FF0000' : d.priority === 2 ? '#FF00FF' : '#00FFFF'
          const bgClr = d.priority === 1 ? 'rgba(255,0,0,0.25)' : d.priority === 2 ? 'rgba(255,0,255,0.2)' : 'rgba(0,255,255,0.2)'
          return (
            <g key={`highlight-${d.index}`} pointerEvents="none">
              <circle cx={dx} cy={dy} r={8} fill={bgClr} stroke={strokeClr} strokeWidth={2} opacity={0.9} />
              <rect x={dx - 14} y={dy - 20} width={28} height={14} rx={3} fill="var(--clr-surface-elevated)" stroke={strokeClr} strokeWidth={0.5} />
              <text x={dx} y={dy - 10} fill={strokeClr} fontSize={8} fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                {d.blockingProbability.toFixed(0)}%
              </text>
            </g>
          )
        })}

        {/* ── Blocking % legend ── */}
        {defendersOnLine.length > 0 && (
          <g pointerEvents="none">
            <rect x={8} y={8} width={130} height={44} rx={3} fill="var(--clr-surface-elevated)" stroke="var(--clr-border)" strokeWidth={1} />
            <text x={14} y={20} fill="var(--clr-accent-orange)" fontSize={8} fontWeight="bold" fontFamily="monospace">
              🛡️ Blocking %
            </text>
            <text x={14} y={32} fill="var(--clr-text-secondary)" fontSize={7} fontFamily="Inter, sans-serif">
              Likelihood to block the shot
            </text>
            <text x={14} y={42} fill="var(--clr-text-tertiary)" fontSize={6} fontFamily="Inter, sans-serif">
              Based on distance &amp; position
            </text>
          </g>
        )}

        {/* ── Defenders ── */}
        {defenders.map((def, i) => {
          const dx = def.x * SCALE, dy = def.y * SCALE
          const target: DragTarget = `defender-${i}`
          const active = isActive(target)
          const size = active ? 16 : 12
          return (
            <g key={`def-${i}`}
              style={{ cursor: 'grab' }}
              onPointerDown={handlePointerDown(target)}
              onPointerEnter={() => setHovered(target)}
              onPointerLeave={() => setHovered((h) => (h === target ? null : h))}
              opacity={dragging && dragging !== target ? 0.4 : 1}
            >
              <rect x={dx - size / 2} y={dy - size / 2} width={size} height={size} rx={2}
                fill="#FF6B35" stroke="#000" strokeWidth={active ? 2.5 : 1.5} />
              <text x={dx} y={dy + 1} textAnchor="middle" dominantBaseline="central"
                fill="white" fontSize={active ? 9 : 7} fontWeight="900"
                fontFamily="Inter, sans-serif" pointerEvents="none">
                D{i + 1}
              </text>
            </g>
          )
        })}

        {/* ── GK influence zone ── */}
        <rect x={gk.x * SCALE - 5 * SCALE} y={gk.y * SCALE - 5 * SCALE}
          width={10 * SCALE} height={10 * SCALE}
          fill="rgba(255,215,0,0.08)" stroke="rgba(255,215,0,0.4)" strokeWidth={2}
          strokeDasharray="6 4" pointerEvents="none" />

        {/* ── GK ── */}
        <g style={{ cursor: 'grab' }}
          onPointerDown={handlePointerDown('gk')}
          onPointerEnter={() => setHovered('gk')}
          onPointerLeave={() => setHovered((h) => (h === 'gk' ? null : h))}
        >
          <rect x={gk.x * SCALE - 8} y={gk.y * SCALE - 8} width={16} height={16}
            fill="#FFD700" stroke="#000" strokeWidth={isActive('gk') ? 2.5 : 1.5} rx={2} />
          <text x={gk.x * SCALE} y={gk.y * SCALE + 1} textAnchor="middle" dominantBaseline="central"
            fill="#000" fontSize={isActive('gk') ? 9 : 7} fontWeight="900"
            fontFamily="Inter, sans-serif" pointerEvents="none">
            GK
          </text>
        </g>

        {/* ── Shot marker ── */}
        <g style={{ cursor: 'grab' }}
          onPointerDown={handlePointerDown('shot')}
          onPointerEnter={() => setHovered('shot')}
          onPointerLeave={() => setHovered((h) => (h === 'shot' ? null : h))}
        >
          <circle cx={shot.x * SCALE} cy={shot.y * SCALE}
                 r={isActive('shot') ? 11 : 8}
            fill="#3B82F6" stroke="#000" strokeWidth={isActive('shot') ? 2.5 : 2} />
          <text x={shot.x * SCALE} y={shot.y * SCALE + 1} textAnchor="middle" dominantBaseline="central"
            fill="white" fontSize={isActive('shot') ? 13 : 10} fontWeight="900" fontFamily="Inter, sans-serif" pointerEvents="none">
            ⚽
          </text>
        </g>

        {/* ── Coords badge ── */}
        <g pointerEvents="none">
          <rect x={8} y={ph - 46} width={140} height={38} rx={3} fill="var(--clr-border)" stroke="var(--clr-border)" strokeWidth={1} />
          <text x={14} y={ph - 32} fill="var(--clr-text-primary)" fontSize={9} fontFamily="Inter, sans-serif" fontWeight="bold">
            ({shot.x.toFixed(0)},{shot.y.toFixed(0)}) {shotDistance.toFixed(1)}m
          </text>
          <text x={14} y={ph - 18} fill="var(--clr-accent-red)" fontSize={9} fontFamily="monospace" fontWeight="bold">
            {trueAngle.toFixed(1)}° | GK {gkDistance.toFixed(1)}m
          </text>
        </g>

        {/* ── xG Grid legend ── */}
        {showXgGrid && (
          <g pointerEvents="none">
            <rect x={pw - 136} y={8} width={130} height={60} rx={3} fill="var(--clr-surface-elevated)" stroke="var(--clr-border)" strokeWidth={1} />
            <text x={pw - 132} y={22} fill="var(--clr-accent-orange)" fontSize={9} fontWeight="bold" fontFamily="monospace">
              📊 xG Grid ON
            </text>
            <text x={pw - 132} y={34} fill="var(--clr-text-secondary)" fontSize={8} fontFamily="Inter, sans-serif">
              🟢 15%+ | 🟡 4-15% | 🔴 &lt;4%
            </text>
            <text x={pw - 132} y={48} fill="var(--clr-text-secondary)" fontSize={8} fontFamily="Inter, sans-serif">
              (historical averages)
            </text>
            <text x={pw - 132} y={60} fill="var(--clr-text-tertiary)" fontSize={7} fontFamily="Inter, sans-serif">
              Toggle in toolbar
            </text>
          </g>
        )}

        {/* ── Voronoi legend ── */}
        {showVoronoi && (
          <g pointerEvents="none">
            <rect x={pw - 140} y={8} width={132} height={52} rx={3} fill="var(--clr-surface-elevated)" stroke="var(--clr-border)" strokeWidth={1} />
            <text x={pw - 136} y={22} fill="var(--clr-accent-cyan)" fontSize={9} fontWeight="bold" fontFamily="monospace">
              🔷 Voronoi ON
            </text>
            <text x={pw - 136} y={34} fill="var(--clr-text-secondary)" fontSize={8} fontFamily="Inter, sans-serif">
              Zones show space control
            </text>
            <text x={pw - 136} y={48} fill="var(--clr-text-secondary)" fontSize={8} fontFamily="Inter, sans-serif">
              Toggle in pitch toolbar
            </text>
          </g>
        )}

        {/* ── Hint ── */}
        {!dragging && (
          <text x={pw / 2} y={ph - 12} textAnchor="middle"
            fill="var(--clr-text-tertiary)" fontSize={9} fontFamily="Inter, sans-serif" fontWeight="bold" pointerEvents="none" opacity={0.4}>
            DRAG ⚽ GK D1-D4 ON THE PITCH
          </text>
        )}
      </svg>
    </div>
  )
}
