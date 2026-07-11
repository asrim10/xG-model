'use client'

import { useMemo } from 'react'
import type { XGResponse, PSxGResponse } from '@/lib/types'

interface ResultsPanelProps {
  result: XGResponse | null
  psxgResult: PSxGResponse | null
  error: string | null
  loading: boolean
}

// ─── HERO xG Scoreboard ───
function ScoreboardXG({ xg }: { xg: number }) {
  const pct = (xg * 100).toFixed(1)
  const getBg = () => {
    if (xg < 0.02) return '#6B7280'
    if (xg < 0.05) return '#EF4444'
    if (xg < 0.10) return '#F59E0B'
    if (xg < 0.25) return '#EAB308'
    if (xg < 0.50) return '#22C55E'
    return '#22C55E'
  }
  return (
    <div
      className="brutal flex flex-col items-center py-6 px-8"
      style={{ background: getBg() }}
    >
      <span className="text-6xl font-black leading-none text-black tracking-tighter tabular-nums">
        {pct}<span className="text-3xl">%</span>
      </span>
      <span className="text-xs font-bold text-black/70 uppercase tracking-widest mt-1">
        Expected Goals (xG)
      </span>
    </div>
  )
}

// ─── PSxG Scoreboard ───
function ScoreboardPSxG({ psxg }: { psxg: number }) {
  const pct = (psxg * 100).toFixed(1)
  const getBg = () => {
    if (psxg >= 0.85) return '#E91E63'
    if (psxg >= 0.70) return '#E91E63'
    if (psxg >= 0.50) return '#FF9800'
    if (psxg >= 0.35) return '#EAB308'
    if (psxg >= 0.20) return '#22C55E'
    return '#6B7280'
  }
  return (
    <div className="brutal flex flex-col items-center py-6 px-8" style={{ background: getBg() }}>
      <span className="text-6xl font-black leading-none text-black tracking-tighter tabular-nums">
        {pct}<span className="text-3xl">%</span>
      </span>
      <span className="text-xs font-bold text-black/70 uppercase tracking-widest mt-1">
        Post-Shot xG (PSxG)
      </span>
    </div>
  )
}

// ─── Tier Badge (blocky) ───
function TierBadge({ xg }: { xg: number }) {
  const tier = useMemo(() => {
    if (xg < 0.02) return { label: 'EXTREMELY UNLIKELY', bg: '#6B7280' }
    if (xg < 0.05) return { label: 'VERY UNLIKELY', bg: '#EF4444' }
    if (xg < 0.10) return { label: 'UNLIKELY', bg: '#F59E0B' }
    if (xg < 0.25) return { label: 'LOW CHANCE', bg: '#EAB308' }
    if (xg < 0.50) return { label: 'DECENT CHANCE', bg: '#22C55E' }
    if (xg < 0.75) return { label: 'GOOD CHANCE', bg: '#22C55E' }
    return { label: 'BIG CHANCE', bg: '#22C55E' }
  }, [xg])

  return (
    <span
      className="inline-block px-3 py-1 text-xs font-black text-black uppercase tracking-wider border-2 border-[#000]"
      style={{ background: tier.bg }}
    >
      {tier.label}
    </span>
  )
}

// ─── Stat Card (blocky) ───
function StatCard({ label, value, unit = '', icon, color }: {
  label: string; value: string | number; unit?: string; icon?: string; color: string
}) {
  const displayValue = typeof value === 'number' && value < 0.01
    ? value.toFixed(4) : typeof value === 'number' ? value.toFixed(1) : value

  return (
    <div className="border-2 p-3" style={{ borderColor: 'var(--clr-border)', background: 'var(--clr-surface-card)', boxShadow: '3px 3px 0px var(--clr-border)' }}>
      <div className="flex items-center gap-2 mb-1">
        {icon && <span className="text-sm">{icon}</span>}
        <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--clr-text-tertiary)' }}>{label}</span>
      </div>
      <span className="text-xl font-black font-mono tabular-nums" style={{ color }}>
        {displayValue}<span className="text-xs font-bold ml-0.5" style={{ color: 'var(--clr-text-tertiary)' }}>{unit}</span>
      </span>
    </div>
  )
}

// ─── Defender Bar (blocky segmented) ───
function DefenderBar({ label, count, max = 5 }: { label: string; count: number; max?: number }) {
  const pct = Math.min((count / max) * 100, 100)
  return (
    <div className="flex items-center gap-2">
      <span className="text-[11px] font-bold uppercase tracking-wider w-20 shrink-0" style={{ color: 'var(--clr-text-secondary)' }}>{label}</span>
      <div className="flex-1 h-4 border-2" style={{ borderColor: 'var(--clr-border)', background: 'var(--clr-surface-elevated)', boxShadow: '2px 2px 0px var(--clr-border)' }}>
        <div
          className="h-full border-r-2 border-[#000] transition-all duration-500"
          style={{
            width: `${Math.max(2, pct)}%`,
            background: count > 0 ? 'var(--clr-accent-orange)' : 'transparent',
          }}
        />
      </div>
      <span className="text-xs font-black font-mono tabular-nums w-4 text-right" style={{ color: 'var(--clr-text-primary)' }}>{count}</span>
    </div>
  )
}

// ─── Main Component ───
export default function ResultsPanel({ result, psxgResult, error, loading }: ResultsPanelProps) {
  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-16" style={{ color: 'var(--clr-text-tertiary)' }}>
        <svg className="animate-spin h-8 w-8 mb-4" viewBox="0 0 24 24" style={{ color: 'var(--clr-accent-green)' }}>
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
        </svg>
        <span className="text-sm font-bold uppercase tracking-wider">Calculating xG + PSxG...</span>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-16">
        <div className="border-2 p-4" style={{ borderColor: 'var(--clr-border)', background: 'var(--clr-accent-red)', boxShadow: '4px 4px 0px var(--clr-border)' }}>
          <p className="text-sm font-bold text-black uppercase tracking-wider">{error}</p>
        </div>
      </div>
    )
  }

  if (!result) {
    return (
      <div className="flex flex-col items-center justify-center py-16" style={{ color: 'var(--clr-text-tertiary)' }}>
        <div className="border-2 p-4" style={{ borderColor: 'var(--clr-border)', background: 'var(--clr-surface-card)', boxShadow: '4px 4px 0px var(--clr-border)' }}>
          <p className="text-sm font-bold uppercase tracking-wider">
            Adjust parameters and click <span style={{ color: 'var(--clr-accent-green)' }}>CALCULATE XG</span>
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4 animate-count-up">
      {/* Combined Scoreboard: xG + PSxG side by side */}
      <div className="grid grid-cols-2 gap-3">
        <ScoreboardXG xg={result.xg} />
        {psxgResult && <ScoreboardPSxG psxg={psxgResult.psxg} />}
      </div>

      {/* Shot Quality = PSxG - xG */}
      {psxgResult && (
        <div className="border-2 p-4" style={{ borderColor: 'var(--clr-border)', background: 'var(--clr-surface-card)', boxShadow: '3px 3px 0px var(--clr-border)' }}>
          <div className="text-center">
            <span className="text-xs font-black uppercase tracking-wider" style={{ color: 'var(--clr-text-secondary)' }}>⚡ EXECUTION QUALITY</span>
            <div className="mt-1 flex items-center justify-center gap-3">
              <span className="font-black text-lg" style={{ color: 'var(--clr-text-secondary)' }}>
                PSxG <span style={{ color: 'var(--clr-accent-purple)' }}>{(psxgResult.psxg * 100).toFixed(1)}%</span>
              </span>
              <span className="text-lg font-bold" style={{ color: 'var(--clr-text-tertiary)' }}>−</span>
              <span className="font-black text-lg" style={{ color: 'var(--clr-text-secondary)' }}>
                xG <span style={{ color: 'var(--clr-accent-green)' }}>{(result.xg * 100).toFixed(1)}%</span>
              </span>
              <span className="text-lg font-bold" style={{ color: 'var(--clr-text-tertiary)' }}>=</span>
              <span
                className="font-black text-2xl tabular-nums"
                style={{ color: psxgResult.psxg > result.xg ? 'var(--clr-accent-green)' : 'var(--clr-accent-red)' }}
              >
                {((psxgResult.psxg - result.xg) * 100) > 0 ? '+' : ''}
                {((psxgResult.psxg - result.xg) * 100).toFixed(1)}%
              </span>
            </div>
            <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--clr-text-tertiary)' }}>
              {psxgResult.psxg > result.xg
                ? 'Well executed — better than the average finish'
                : 'Below average execution for this chance'
              }
            </span>
          </div>
        </div>
      )}

      <div className="flex justify-center">
        <TierBadge xg={result.xg} />
      </div>

      {/* Key Metrics - xG + PSxG combined */}
      <div className="grid grid-cols-3 gap-3">
        <StatCard label="Distance" value={result.distance} unit="m" icon="📏" color="#3B82F6" />
        <StatCard label="Angle" value={result.angle} unit="°" icon="📐" color="#FF6B35" />
        <StatCard label="GK Distance" value={result.gk_distance} unit="m" icon="🧤" color="#FFD700" />
      </div>

      {/* PSxG Breakdown */}
      {psxgResult && (
        <div className="border-2 border-[#000] bg-[#1A1A1A] p-4" style={{ boxShadow: '3px 3px 0px #000' }}>
          <div className="flex items-center gap-2 mb-3">
            <span className="text-xs font-black uppercase tracking-wider" style={{ color: 'var(--clr-text-secondary)' }}>⚙️ PSxG Breakdown</span>
            <span className="text-[10px] font-bold uppercase" style={{ color: 'var(--clr-text-tertiary)' }}>Zone: {psxgResult.zone}</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <StatCard label="GK Dive" value={psxgResult.gk_dive_distance} unit="m" icon="🏃" color="#CE93D8" />
            <StatCard label="Ball Time" value={psxgResult.ball_travel_time} unit="s" icon="⏱" color="#CE93D8" />
            <StatCard label="GK Reach" value={psxgResult.gk_reach_time} unit="s" icon="🧤" color="#CE93D8" />
            <StatCard label="Margin" value={psxgResult.time_margin} unit="s" icon="📊" color="#CE93D8" />
          </div>
        </div>
      )}

      {/* Defender Impact */}
      {result.defender_impact && (
        <div className="border-2 border-[#000] bg-[#1A1A1A] p-4" style={{ boxShadow: '3px 3px 0px #000' }}>
          <div className="flex items-center gap-2 mb-3">
            <span className="text-xs font-black uppercase tracking-wider" style={{ color: 'var(--clr-text-secondary)' }}>🛡️ DEFENDER IMPACT</span>
            {(result.defender_impact.total_reduction ?? 0) > 0 && (
              <span className="inline-block px-2 py-0.5 text-[10px] font-black text-black border-2 tabular-nums" style={{ background: 'var(--clr-accent-red)', borderColor: 'var(--clr-border)' }}>
                -{(result.defender_impact.total_reduction * 100).toFixed(1)}%
              </span>
            )}
          </div>
          <div className="space-y-2">
            <DefenderBar label="Very Close" count={result.defender_impact.very_close ?? 0} />
            <DefenderBar label="Close" count={result.defender_impact.close ?? 0} />
            <DefenderBar label="Nearby" count={result.defender_impact.nearby ?? 0} />
            <DefenderBar label="Area" count={result.defender_impact.area ?? 0} />
          </div>
        </div>
      )}

      {result.message && (
        <p className="text-[10px] font-bold text-center uppercase tracking-wider" style={{ color: 'var(--clr-text-tertiary)' }}>{result.message}</p>
      )}
    </div>
  )
}
