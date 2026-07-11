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
    <div className="border-2 border-[#000] bg-[#1A1A1A] p-4" style={{ boxShadow: '4px 4px 0px #000' }}>
      <h4 className="text-xs font-black text-[#A0A0A0] uppercase tracking-wider mb-3 flex items-center gap-1.5">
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
        <span className="font-bold text-[#A0A0A0] uppercase tracking-wider">{label}</span>
        <span className="font-black font-mono tabular-nums" style={{ color }}>{value.toFixed(1)}{unit}</span>
      </div>
      <div className="h-5 border-2 border-[#000] bg-[#222]" style={{ boxShadow: '2px 2px 0px #000' }}>
        <div
          className="h-full border-r-2 border-[#000] transition-all duration-500"
          style={{ width: `${Math.max(2, pct)}%`, background: color }}
        />
      </div>
      <div className="flex justify-between text-[10px] font-bold text-[#606060] mt-0.5">
        <span>0{unit}</span>
        <span>{max}{unit}</span>
      </div>
    </div>
  )
}

const tooltipStyle = {
  background: '#222',
  border: '2px solid #000',
  borderRadius: 0,
  fontSize: 12,
  color: '#F0F0F0',
  boxShadow: '3px 3px 0px #000',
}

export default function XGComparisonChart({ result }: ComparisonChartProps) {
  const probabilityData = useMemo(() => {
    const xgPct = +(result.xg * 100).toFixed(1)
    const noGoalPct = +((1 - result.xg) * 100).toFixed(1)
    return [
      { name: 'GOAL', probability: xgPct, fill: '#22C55E' },
      { name: 'NO GOAL', probability: noGoalPct, fill: '#606060' },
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
            <CartesianGrid strokeDasharray="4 4" horizontal={false} stroke="rgba(255,255,255,0.05)" />
            <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 10, fill: '#606060', fontWeight: 'bold' }} unit="%" />
            <YAxis type="category" dataKey="name" tick={{ fontSize: 11, fill: '#A0A0A0', fontWeight: 'bold' }} width={80} />
            <Tooltip contentStyle={tooltipStyle} formatter={(value: any) => [`${Number(value).toFixed(1)}%`]} />
            <Bar dataKey="probability" radius={[0, 0, 0, 0]} stroke="#000" strokeWidth={2} />
          </BarChart>
        </ResponsiveContainer>
      </BlockCard>

      {/* Shot Geometry */}
      {result.distance > 0 && (
        <BlockCard title="SHOT GEOMETRY" icon="📐">
          <div className="space-y-5 pt-1">
            <BlockyBar label="Distance" value={result.distance} unit="m" max={50} color="#3B82F6" />
            <BlockyBar label="Angle" value={result.angle} unit="°" max={90} color="#FF6B35" />
          </div>
        </BlockCard>
      )}

      {/* vs League Average */}
      <BlockCard title="VS LEAGUE AVG" icon="⚡">
        <ResponsiveContainer width="100%" height={160}>
          <BarChart data={comparisonData} barSize={20} barGap={4}>
            <CartesianGrid strokeDasharray="4 4" horizontal={false} stroke="rgba(255,255,255,0.05)" />
            <XAxis dataKey="metric" tick={{ fontSize: 10, fill: '#606060', fontWeight: 'bold' }} />
            <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: '#606060', fontWeight: 'bold' }} unit="%" width={30} />
            <Tooltip contentStyle={tooltipStyle} formatter={(value: any) => [`${Number(value).toFixed(1)}%`]} />
            <Bar dataKey="This Shot" fill="#22C55E" radius={[0, 0, 0, 0]} stroke="#000" strokeWidth={2} />
            <Bar dataKey="League Avg" fill="#606060" radius={[0, 0, 0, 0]} stroke="#000" strokeWidth={2} />
          </BarChart>
        </ResponsiveContainer>
        <p className="text-[10px] font-bold text-[#606060] mt-2 text-center uppercase tracking-wider">
          League avg: ~9.5% (PL 2023-24)
        </p>
      </BlockCard>
    </div>
  )
}
