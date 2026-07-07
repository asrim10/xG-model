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

export default function XGComparisonChart({ result }: ComparisonChartProps) {
  const data = useMemo(() => {
    const xgPct = +(result.xg * 100).toFixed(1)
    const noGoalPct = +((1 - result.xg) * 100).toFixed(1)

    return [
      {
        name: 'Goal',
        probability: xgPct,
        fill: '#10b981',
      },
      {
        name: 'No Goal',
        probability: noGoalPct,
        fill: '#6b7280',
      },
    ]
  }, [result])

  // Simulated comparison vs average shots
  const comparisonData = useMemo(
    () => [
      {
        metric: 'xG',
        'This Shot': +(result.xg * 100).toFixed(1),
        'League Avg': 9.5,
      },
      {
        metric: 'Conv. Rate',
        'This Shot': +(result.xg * 100).toFixed(1),
        'League Avg': 9.5,
      },
    ],
    [result]
  )

  return (
    <div className="space-y-5">
      {/* Goal / No Goal probability */}
      <div className="p-4 bg-white dark:bg-zinc-800/60 rounded-xl border border-zinc-200 dark:border-zinc-700 shadow-sm">
        <h4 className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider mb-3">
          📊 Shot Probability
        </h4>
        <ResponsiveContainer width="100%" height={180}>
          <BarChart data={data} layout="vertical" barSize={28}>
            <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="rgba(255,255,255,0.05)" />
            <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11, fill: '#a1a1aa' }} unit="%" />
            <YAxis type="category" dataKey="name" tick={{ fontSize: 12, fill: '#a1a1aa' }} width={80} />
            <Tooltip
              contentStyle={{
                background: '#18181b',
                border: '1px solid #27272a',
                borderRadius: 8,
                fontSize: 12,
                color: '#f4f4f5',
              }}
              formatter={(value: any) => [`${Number(value).toFixed(1)}%`]}
            />
            <Bar dataKey="probability" radius={[0, 4, 4, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Distance & Angle breakdown */}
      {result.distance > 0 && (
        <div className="p-4 bg-white dark:bg-zinc-800/60 rounded-xl border border-zinc-200 dark:border-zinc-700 shadow-sm">
          <h4 className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider mb-3">
            📐 Shot Geometry
          </h4>
          <div className="grid grid-cols-2 gap-4">
            <div className="text-center">
              <div className="text-xs text-zinc-400 mb-1">Distance</div>
              <div className="relative h-2 bg-zinc-200 dark:bg-zinc-700 rounded-full overflow-hidden">
                <div
                  className="h-full bg-blue-500 rounded-full transition-all duration-500"
                  style={{ width: `${Math.min((result.distance / 50) * 100, 100)}%` }}
                />
              </div>
              <div className="flex justify-between text-[10px] text-zinc-500 mt-0.5">
                <span>0m</span>
                <span className="font-mono font-medium text-blue-400">{result.distance.toFixed(1)}m</span>
                <span>50m</span>
              </div>
            </div>
            <div className="text-center">
              <div className="text-xs text-zinc-400 mb-1">Angle</div>
              <div className="relative h-2 bg-zinc-200 dark:bg-zinc-700 rounded-full overflow-hidden">
                <div
                  className="h-full bg-purple-500 rounded-full transition-all duration-500"
                  style={{ width: `${Math.min((result.angle / 90) * 100, 100)}%` }}
                />
              </div>
              <div className="flex justify-between text-[10px] text-zinc-500 mt-0.5">
                <span>0°</span>
                <span className="font-mono font-medium text-purple-400">{result.angle.toFixed(1)}°</span>
                <span>90°</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Comparison with league average */}
      <div className="p-4 bg-white dark:bg-zinc-800/60 rounded-xl border border-zinc-200 dark:border-zinc-700 shadow-sm">
        <h4 className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider mb-3">
          ⚡ vs League Average
        </h4>
        <ResponsiveContainer width="100%" height={130}>
          <BarChart data={comparisonData} barSize={20} barGap={4}>
            <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="rgba(255,255,255,0.05)" />
            <XAxis dataKey="metric" tick={{ fontSize: 11, fill: '#a1a1aa' }} />
            <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#a1a1aa' }} unit="%" width={35} />
            <Tooltip
              contentStyle={{
                background: '#18181b',
                border: '1px solid #27272a',
                borderRadius: 8,
                fontSize: 12,
                color: '#f4f4f5',
              }}
              formatter={(value: any) => [`${Number(value).toFixed(1)}%`]}
            />
            <Bar dataKey="This Shot" fill="#10b981" radius={[3, 3, 0, 0]} />
            <Bar dataKey="League Avg" fill="#a1a1aa" radius={[3, 3, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
        <p className="text-[10px] text-zinc-500 mt-1 text-center">
          League average conversion rate: ~9.5% (2023-24 Premier League)
        </p>
      </div>
    </div>
  )
}
