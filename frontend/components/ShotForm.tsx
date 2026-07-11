'use client'

import type { ShotRequest } from '@/lib/types'
import {
  BODY_PARTS,
  SHOT_TYPES,
  SITUATIONS,
  PREVIOUS_ACTIONS,
  PLAYER_POSITIONS,
} from '@/lib/types'

interface ShotFormProps {
  params: ShotRequest
  onChange: (params: ShotRequest) => void
  onCalculate: () => void
  loading: boolean
}

function SliderInput({
  label,
  value,
  min,
  max,
  step = 0.5,
  unit = '',
  onChange,
}: {
  label: string
  value: number
  min: number
  max: number
  step?: number
  unit?: string
  onChange: (v: number) => void
}) {
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs text-zinc-500 dark:text-zinc-400">
        <span>{label}</span>
        <span className="font-mono tabular-nums">
          {value}
          {unit}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="w-full h-1.5 bg-zinc-200 dark:bg-zinc-700 rounded-full appearance-none cursor-pointer accent-emerald-500 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:h-3.5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-emerald-500 [&::-webkit-slider-thumb]:shadow-md"
      />
    </div>
  )
}

function SelectInput({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: string
  options: readonly string[]
  onChange: (v: string) => void
}) {
  return (
    <div className="space-y-1">
      <label className="text-xs text-zinc-500 dark:text-zinc-400">{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full text-sm rounded-lg border border-zinc-300 dark:border-zinc-600 bg-white dark:bg-zinc-800 px-3 py-1.5 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
      >
        {options.map((opt) => (
          <option key={opt} value={opt}>
            {opt}
          </option>
        ))}
      </select>
    </div>
  )
}

function ToggleInput({
  label,
  value,
  onChange,
}: {
  label: string
  value: boolean
  onChange: (v: boolean) => void
}) {
  return (
    <label className="flex items-center gap-2 cursor-pointer">
      <div className="relative">
        <input
          type="checkbox"
          checked={value}
          onChange={(e) => onChange(e.target.checked)}
          className="sr-only peer"
        />
        <div className="w-8 h-4.5 bg-zinc-300 dark:bg-zinc-600 rounded-full peer-checked:bg-emerald-500 transition-colors" />
        <div className="absolute top-0.5 left-0.5 w-3.5 h-3.5 bg-white rounded-full shadow peer-checked:translate-x-3.5 transition-transform" />
      </div>
      <span className="text-sm text-zinc-700 dark:text-zinc-300">{label}</span>
    </label>
  )
}

export default function ShotForm({ params, onChange, onCalculate, loading }: ShotFormProps) {
  const update = (patch: Partial<ShotRequest>) => onChange({ ...params, ...patch })
  const updateShotParams = (patch: Partial<ShotRequest['shot_params']>) =>
    onChange({ ...params, shot_params: { ...params.shot_params, ...patch } })
  const updateDefender = (i: number, x: number, y: number) => {
    const defs = [...params.defenders]
    defs[i] = [x, y]
    update({ defenders: defs })
  }

  return (
    <div className="space-y-6">
      {/* Shot Position */}
      <div>
        <h3 className="text-sm font-semibold text-zinc-800 dark:text-zinc-200 mb-3 flex items-center gap-2">
          <span className="w-5 h-5 rounded-full bg-blue-500 text-white text-xs flex items-center justify-center font-bold">⚽</span>
          Shot Position
        </h3>
        <div className="grid grid-cols-2 gap-3">
          <SliderInput label="X Position" value={params.shot_x} min={0} max={105} onChange={(v) => update({ shot_x: v })} />
          <SliderInput label="Y Position" value={params.shot_y} min={0} max={68} onChange={(v) => update({ shot_y: v })} />
        </div>
      </div>

      {/* Goalkeeper Position */}
      <div>
        <h3 className="text-sm font-semibold text-zinc-800 dark:text-zinc-200 mb-3 flex items-center gap-2">
          <span className="w-5 h-5 rounded-full bg-yellow-500 text-white text-xs flex items-center justify-center font-bold">GK</span>
          Goalkeeper
        </h3>
        <div className="grid grid-cols-2 gap-3">
          <SliderInput label="GK X" value={params.gk_x} min={0} max={105} onChange={(v) => update({ gk_x: v })} />
          <SliderInput label="GK Y" value={params.gk_y} min={0} max={68} onChange={(v) => update({ gk_y: v })} />
        </div>
      </div>

      {/* Defenders */}
      <div>
        <h3 className="text-sm font-semibold text-zinc-800 dark:text-zinc-200 mb-3 flex items-center gap-2">
          <span className="w-5 h-5 rounded-full bg-orange-500 text-white text-xs flex items-center justify-center font-bold">D</span>
          Defenders
        </h3>
        <div className="space-y-3">
          {params.defenders.map((def, i) => (
            <div key={i} className="grid grid-cols-2 gap-2 p-2 bg-zinc-50 dark:bg-zinc-800/50 rounded-lg">
              <span className="col-span-2 text-xs font-medium text-zinc-400">Defender {i + 1}</span>
              <SliderInput label="X" value={def[0]} min={0} max={105} onChange={(v) => updateDefender(i, v, def[1])} />
              <SliderInput label="Y" value={def[1]} min={0} max={68} onChange={(v) => updateDefender(i, def[0], v)} />
            </div>
          ))}
        </div>
      </div>

      {/* Shot Parameters */}
      <div>
        <h3 className="text-sm font-semibold text-zinc-800 dark:text-zinc-200 mb-3 flex items-center gap-2">
          <span className="w-5 h-5 rounded-full bg-purple-500 text-white text-xs flex items-center justify-center font-bold">P</span>
          Shot Parameters
        </h3>
        <div className="grid grid-cols-2 gap-x-3 gap-y-2.5">
          <SelectInput label="Body Part" value={params.shot_params.bodyPart} options={BODY_PARTS} onChange={(v) => updateShotParams({ bodyPart: v })} />
          <SelectInput label="Shot Type" value={params.shot_params.shotType} options={SHOT_TYPES} onChange={(v) => updateShotParams({ shotType: v })} />
          <SelectInput label="Situation" value={params.shot_params.situation} options={SITUATIONS} onChange={(v) => updateShotParams({ situation: v })} />
          <SelectInput label="Previous Action" value={params.shot_params.previousAction} options={PREVIOUS_ACTIONS} onChange={(v) => updateShotParams({ previousAction: v })} />
          <SelectInput label="Player Position" value={params.shot_params.playerPosition} options={PLAYER_POSITIONS} onChange={(v) => updateShotParams({ playerPosition: v })} />
          <SelectInput label="Target Goal" value={params.target_goal} options={['right', 'left'] as const} onChange={(v) => update({ target_goal: v as 'left' | 'right' })} />
        </div>
      </div>

      {/* Game Context */}
      <div>
        <h3 className="text-sm font-semibold text-zinc-800 dark:text-zinc-200 mb-3 flex items-center gap-2">
          <span className="w-5 h-5 rounded-full bg-cyan-500 text-white text-xs flex items-center justify-center font-bold">G</span>
          Game Context
        </h3>
        <div className="grid grid-cols-2 gap-3">
          <SliderInput label="Match Minute" value={params.shot_params.matchTime} min={0} max={105} step={1} onChange={(v) => updateShotParams({ matchTime: v })} unit="'" />
          <SliderInput label="Score Diff" value={params.shot_params.scoresDiff} min={-5} max={5} step={1} onChange={(v) => updateShotParams({ scoresDiff: v })} />
        </div>
        <div className="flex gap-4 mt-2">
          <ToggleInput label="First Touch" value={params.shot_params.firstTouch} onChange={(v) => updateShotParams({ firstTouch: v })} />
          <ToggleInput label="Under Pressure" value={params.shot_params.underPressure} onChange={(v) => updateShotParams({ underPressure: v })} />
        </div>
      </div>

      {/* Shot Quality */}
      <div>
        <h3 className="text-sm font-semibold text-zinc-800 dark:text-zinc-200 mb-3 flex items-center gap-2">
          <span className="w-5 h-5 rounded-full bg-red-500 text-white text-xs flex items-center justify-center font-bold">Q</span>
          Shot Quality
        </h3>
        <div className="grid grid-cols-2 gap-3">
          <SliderInput label="Shot Power" value={params.shot_params.shotPower} min={0} max={100} step={1} onChange={(v) => updateShotParams({ shotPower: v })} />
          <SliderInput
            label="Shot Placement"
            value={params.shot_params.shotPlacement}
            min={0}
            max={10}
            step={0.5}
            onChange={(v) => updateShotParams({ shotPlacement: v })}
          />
        </div>
      </div>

      {/* Calculate Button */}
      <button
        onClick={onCalculate}
        disabled={loading}
        className="w-full py-3 rounded-xl font-semibold text-white bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 disabled:from-zinc-400 disabled:to-zinc-400 disabled:cursor-not-allowed shadow-lg shadow-emerald-500/25 transition-all duration-200 active:scale-[0.98]"
      >
        {loading ? (
          <span className="flex items-center justify-center gap-2">
            <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
            </svg>
            Calculating...
          </span>
        ) : (
          'Calculate xG'
        )}
      </button>
    </div>
  )
}
