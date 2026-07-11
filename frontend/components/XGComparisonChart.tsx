'use client'

import { useMemo } from 'react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts'
import type { XGResponse } from '@/lib/types'

interface ComparisonChartProps {
  result: XGResponse
}

/* ─── Blocky chart card ─── */
function BlockCard({ title, icon, children }: { title: string; icon: string; children: React.ReactNode }) {
  return (
    <div className="border-2 p-4" style={{ borderColor: 'var(--clr-border)', background: 'var(--clr-surface-card)', boxShadow: '4px 4px 0px var(--clr-border)' }}>
      <h4 className="text-xs font-black uppercase tracking-wider mb-3 flex items-center gap-1.5" style={{ color: 'var(--clr-text-secondary)' }}>
        <span>{icon}</span>
        {title}
      </h4>
      {children}
    </div>
  )
}

/* ─── Blocky progress bar ─── */
function BlockyBar({ label, value, unit, max, color }: {
  label: string; value: number; unit: string; max: number; color: string
}) {
  const pct = Math.min((value / max) * 100, 100)
  return (
    <div>
      <div className="flex justify-between text-[11px] mb-1.5">
        <span className="font-bold uppercase tracking-wider" style={{ color: 'var(--clr-text-secondary)' }}>{label}</span>
        <span className="font-black font-mono tabular-nums" style={{ color }}>{value.toFixed(1)}{unit}</span>
      </div>
      <div className="h-5 border-2" style={{ borderColor: 'var(--clr-border)', background: 'var(--clr-surface-elevated)', boxShadow: '2px 2px 0px var(--clr-border)' }}>
        <div
          className="h-full border-r-2 transition-all duration-500"
          style={{ width: `${Math.max(2, pct)}%`, background: color, borderColor: 'var(--clr-border)' }}
        />
      </div>
      <div className="flex justify-between text-[10px] font-bold mt-0.5" style={{ color: 'var(--clr-text-tertiary)' }}>
        <span>0{unit}</span>
        <span>{max}{unit}</span>
      </div>
    </div>
  )
}

const tooltipStyle = {
  background: 'var(--clr-surface-elevated)',
  border: '2px solid var(--clr-border)',
  borderRadius: 0,
  fontSize: 12,
  color: 'var(--clr-text-primary)',
  boxShadow: '3px 3px 0px var(--clr-border)',
}

export default function XGComparisonChart({ result }: ComparisonChartProps) {
  const probabilityData = useMemo(() => {
    const xgPct = +(result.xg * 100).toFixed(1)
    const noGoalPct = +((1 - result.xg) * 100).toFixed(1)
    return [
      { name: 'GOAL', probability: xgPct, fill: 'var(--clr-accent-green)' },
      { name: 'NO GOAL', probability: noGoalPct, fill: 'var(--clr-text-tertiary)' },
    ]
  }, [result])

  const comparisonData = useMemo(() => [
    { metric: 'xG', 'This Shot': +(result.xg * 100).toFixed(1), 'League Avg': 9.5 },
    { metric: 'CONV.', 'This Shot': +(result.xg * 100).toFixed(1), 'League Avg': 9.5 },
  ], [result])

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {/* Shot Probability */}
      <BlockCard title="SHOT PROBABILITY" icon="📊">
        <ResponsiveContainer width="100%" height={160}>
          <BarChart data={probabilityData} layout="vertical" barSize={28}>
            <CartesianGrid strokeDasharray="4 4" horizontal={false} stroke="var(--clr-border)" opacity={0.15} />
            <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 10, fill: '#606060', fontWeight: 'bold' }} unit="%" />
            <YAxis type="category" dataKey="name" tick={{ fontSize: 11, fill: '#A0A0A0', fontWeight: 'bold' }} width={80} />
            <Tooltip contentStyle={tooltipStyle} formatter={(value: any) => [`${Number(value).toFixed(1)}%`]} />
            <Bar dataKey="probability" radius={[0, 0, 0, 0]} stroke="var(--clr-border)" strokeWidth={2} />
          </BarChart>
        </ResponsiveContainer>
      </BlockCard>

      {/* Shot Geometry */}
      {result.distance > 0 && (
        <BlockCard title="SHOT GEOMETRY" icon="📐">
          <div className="space-y-5 pt-1">
            <BlockyBar label="Distance" value={result.distance} unit="m" max={50} color="var(--clr-accent-blue)" />
            <BlockyBar label="Angle" value={result.angle} unit="°" max={90} color="var(--clr-accent-orange)" />
          </div>
        </BlockCard>
      )}

      {/* vs League Average */}
      <BlockCard title="VS LEAGUE AVG" icon="⚡">
        <ResponsiveContainer width="100%" height={160}>
          <BarChart data={comparisonData} barSize={20} barGap={4}>
            <CartesianGrid strokeDasharray="4 4" horizontal={false} stroke="var(--clr-border)" opacity={0.15} />
            <XAxis dataKey="metric" tick={{ fontSize: 10, fill: '#606060', fontWeight: 'bold' }} />
            <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: '#606060', fontWeight: 'bold' }} unit="%" width={30} />
            <Tooltip contentStyle={tooltipStyle} formatter={(value: any) => [`${Number(value).toFixed(1)}%`]} />
            <Bar dataKey="This Shot" fill="var(--clr-accent-green)" radius={[0, 0, 0, 0]} stroke="var(--clr-border)" strokeWidth={2} />
            <Bar dataKey="League Avg" fill="var(--clr-text-tertiary)" radius={[0, 0, 0, 0]} stroke="var(--clr-border)" strokeWidth={2} />
          </BarChart>
        </ResponsiveContainer>
        <p className="text-[10px] font-bold mt-2 text-center uppercase tracking-wider" style={{ color: 'var(--clr-text-tertiary)' }}>
          League avg: ~9.5% (PL 2023-24)
        </p>
      </BlockCard>
    </div>
  )
}
