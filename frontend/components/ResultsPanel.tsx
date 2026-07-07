'use client'

import type { XGResponse } from '@/lib/types'

interface ResultsPanelProps {
  result: XGResponse | null
  error: string | null
  loading: boolean
}

function StatCard({
  label,
  value,
  unit = '',
  color = 'emerald',
  icon,
}: {
  label: string
  value: string | number
  unit?: string
  color?: string
  icon?: string
}) {
  const colors: Record<string, string> = {
    emerald: 'from-emerald-500 to-emerald-600',
    blue: 'from-blue-500 to-blue-600',
    orange: 'from-orange-500 to-orange-600',
    purple: 'from-purple-500 to-purple-600',
    red: 'from-red-500 to-red-600',
    amber: 'from-amber-500 to-amber-600',
    cyan: 'from-cyan-500 to-cyan-600',
  }

  return (
    <div className="flex flex-col items-center p-4 bg-white dark:bg-zinc-800/60 rounded-xl border border-zinc-200 dark:border-zinc-700 shadow-sm">
      {icon && <span className="text-lg mb-1">{icon}</span>}
      <span className={`text-2xl font-bold bg-gradient-to-r bg-clip-text text-transparent ${colors[color] || colors.emerald}`}>
        {typeof value === 'number' && value < 0.01 ? value.toFixed(4) : typeof value === 'number' ? value.toFixed(2) : value}
        <span className="text-sm font-normal ml-0.5 text-zinc-500 dark:text-zinc-400">{unit}</span>
      </span>
      <span className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">{label}</span>
    </div>
  )
}

function XGGauge({ xg }: { xg: number }) {
  const percentage = Math.min(xg * 100, 99)
  const getColor = () => {
    if (xg < 0.02) return 'bg-zinc-400'
    if (xg < 0.05) return 'bg-red-400'
    if (xg < 0.10) return 'bg-orange-400'
    if (xg < 0.25) return 'bg-amber-400'
    if (xg < 0.50) return 'bg-yellow-400'
    return 'bg-emerald-400'
  }

  const getLabel = () => {
    if (xg < 0.02) return 'Extremely Unlikely'
    if (xg < 0.05) return 'Very Unlikely'
    if (xg < 0.10) return 'Unlikely'
    if (xg < 0.25) return 'Low Chance'
    if (xg < 0.50) return 'Decent Chance'
    if (xg < 0.75) return 'Good Chance'
    return 'Big Chance'
  }

  return (
    <div className="flex flex-col items-center p-6 bg-white dark:bg-zinc-800/60 rounded-xl border border-zinc-200 dark:border-zinc-700 shadow-sm">
      <span className="text-4xl font-black tabular-nums bg-gradient-to-r from-emerald-500 to-emerald-600 bg-clip-text text-transparent">
        {(xg * 100).toFixed(1)}%
      </span>
      <span className="text-sm font-medium text-zinc-500 dark:text-zinc-400 mt-1">Expected Goals (xG)</span>
      <div className="w-full mt-3 h-2 bg-zinc-200 dark:bg-zinc-700 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-700 ease-out ${getColor()}`}
          style={{ width: `${Math.max(0.5, percentage)}%` }}
        />
      </div>
      <span className="text-xs font-medium mt-1.5 text-zinc-500 dark:text-zinc-400">{getLabel()}</span>
    </div>
  )
}

function DefenderImpactBar({
  label,
  count,
  max = 5,
}: {
  label: string
  count: number
  max?: number
}) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-xs text-zinc-500 dark:text-zinc-400 w-20 shrink-0">{label}</span>
      <div className="flex-1 h-2 bg-zinc-200 dark:bg-zinc-700 rounded-full overflow-hidden">
        <div
          className="h-full bg-orange-500 rounded-full transition-all duration-500"
          style={{ width: `${Math.min((count / max) * 100, 100)}%` }}
        />
      </div>
      <span className="text-xs font-mono tabular-nums text-zinc-600 dark:text-zinc-300 w-4 text-right">
        {count}
      </span>
    </div>
  )
}

export default function ResultsPanel({ result, error, loading }: ResultsPanelProps) {
  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-zinc-400">
        <svg className="animate-spin h-8 w-8 mb-4 text-emerald-500" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
        </svg>
        <span className="text-sm">Calculating xG...</span>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-red-500">
        <svg className="w-12 h-12 mb-3 opacity-80" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
        </svg>
        <p className="text-sm text-center max-w-xs">{error}</p>
      </div>
    )
  }

  if (!result) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-zinc-400">
        <svg className="w-12 h-12 mb-3 opacity-60" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
        </svg>
        <p className="text-sm">Adjust the shot parameters and click <strong>Calculate xG</strong></p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Main xG Gauge */}
      <XGGauge xg={result.xg} />

      {/* Key Metrics Grid */}
      <div className="grid grid-cols-3 gap-2">
        <StatCard label="Distance" value={result.distance} unit="m" color="blue" icon="📏" />
        <StatCard label="Angle" value={result.angle} unit="°" color="purple" icon="📐" />
        <StatCard label="GK Distance" value={result.gk_distance} unit="m" color="amber" icon="🧤" />
      </div>

      {/* Defender Impact */}
      {result.defender_impact && (
        <div className="p-4 bg-white dark:bg-zinc-800/60 rounded-xl border border-zinc-200 dark:border-zinc-700 shadow-sm">
          <h4 className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider mb-3">
            🛡️ Defender Impact
          </h4>
          <div className="space-y-2">
            <DefenderImpactBar label="Very Close" count={result.defender_impact.very_close ?? 0} />
            <DefenderImpactBar label="Close" count={result.defender_impact.close ?? 0} />
            <DefenderImpactBar label="Nearby" count={result.defender_impact.nearby ?? 0} />
            <DefenderImpactBar label="Area" count={result.defender_impact.area ?? 0} />
          </div>
          {(result.defender_impact.total_reduction ?? 0) > 0 && (
            <p className="text-xs text-zinc-400 mt-2">
              Total xG reduction: <span className="font-mono text-orange-500">-{(result.defender_impact.total_reduction * 100).toFixed(1)}%</span>
            </p>
          )}
        </div>
      )}

      {/* Response Message */}
      {result.message && (
        <p className="text-xs text-zinc-400 text-center">{result.message}</p>
      )}
    </div>
  )
}
