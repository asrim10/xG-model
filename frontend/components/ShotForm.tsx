'use client'

import { useState, useId } from 'react'
import type { ShotRequest, PSxGRequest } from '@/lib/types'
import {
  BODY_PARTS,
  SHOT_TYPES,
  SITUATIONS,
  PREVIOUS_ACTIONS,
  PLAYER_POSITIONS,
} from '@/lib/types'

interface ShotFormProps {
  params: ShotRequest
  psxgParams: PSxGRequest
  onChange: (params: ShotRequest) => void
  onPsxgChange: (params: PSxGRequest) => void
  onCalculate: () => void
  loading: boolean
}

/* ─── Collapsible Section ─── */
function Section({
  label,
  icon,
  accentColor = '#22C55E',
  defaultOpen = true,
  children,
}: {
  label: string
  icon: string
  accentColor?: string
  defaultOpen?: boolean
  children: React.ReactNode
}) {
  const [open, setOpen] = useState(defaultOpen)
  const id = useId()
  return (
    <div className="border-2" style={{ borderColor: 'var(--clr-border)', background: 'var(--clr-surface-card)' }}>
      <button
        onClick={() => setOpen(!open)}
        className="collapsible-header"
        aria-expanded={open}
        aria-controls={id}
      >
        <div className="flex items-center gap-2.5">
          <span
            className="w-6 h-6 flex items-center justify-center text-xs font-bold border-2 border-[#000]"
            style={{ background: accentColor, color: '#000' }}
          >
            {icon}
          </span>
          <span            className="text-sm font-bold uppercase tracking-wide" style={{ color: 'var(--clr-text-primary)' }}>{label}</span>
        </div>          <svg
            className={`collapsible-chevron w-4 h-4 ${open ? 'open' : ''}`} style={{ color: 'var(--clr-text-tertiary)' }}
          fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
        </svg>
      </button>
      <div
        id={id}
        className="collapsible-content"
        style={{ maxHeight: open ? '800px' : '0px', opacity: open ? 1 : 0 }}
      >
        <div className="px-3 pb-4 space-y-3 pt-3">{children}</div>
      </div>
    </div>
  )
}

/* ─── Brutal Slider ─── */
function SliderInput({
  label, value, min, max, step = 0.5, unit = '', onChange,
}: {
  label: string; value: number; min: number; max: number; step?: number; unit?: string; onChange: (v: number) => void
}) {
  const pct = ((value - min) / (max - min)) * 100
  return (
    <div className="space-y-1.5">
      <div className="flex justify-between items-center">
        <span className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--clr-text-secondary)' }}>{label}</span>
        <span className="text-xs font-bold font-mono tabular-nums px-2 py-0.5 border-2" style={{ color: 'var(--clr-text-primary)', background: 'var(--clr-surface-elevated)', borderColor: 'var(--clr-border)' }}>
          {value}{unit}
        </span>
      </div>
      <input
        type="range" min={min} max={max} step={step} value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="w-full"
        style={{ background: `linear-gradient(to right, var(--clr-accent-green) ${pct}%, var(--clr-surface-elevated) ${pct}%)` }}
      />
      <div className="flex justify-between text-[10px] font-bold" style={{ color: 'var(--clr-text-tertiary)' }}>
        <span>{min}</span>
        <span>{max}</span>
      </div>
    </div>
  )
}

/* ─── Brutal Select ─── */
function SelectInput({
  label, value, options, onChange,
}: {
  label: string; value: string; options: readonly string[]; onChange: (v: string) => void
}) {
  return (
    <div className="space-y-1.5">
      <label className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--clr-text-secondary)' }}>{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full text-sm px-3 py-2" style={{ color: 'var(--clr-text-primary)' }}
      >
        {options.map((opt) => (
          <option key={opt} value={opt}>{opt}</option>
        ))}
      </select>
    </div>
  )
}

/* ─── Brutal Toggle ─── */
function ToggleInput({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="toggle">
      <input type="checkbox" checked={value} onChange={(e) => onChange(e.target.checked)} />
      <div className="toggle-track" />
      <span className="text-sm font-bold uppercase tracking-wider" style={{ color: 'var(--clr-text-secondary)' }}>{label}</span>
    </label>
  )
}

/* ─── Quality Badge ─── */
function QualityBadge({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="flex items-center justify-between px-3 py-2 border-2" style={{ background: `${color}15`, borderColor: 'var(--clr-border)' }}>
      <span className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--clr-text-secondary)' }}>{label}</span>
      <span className="text-sm font-black font-mono tabular-nums" style={{ color }}>{value}</span>
    </div>
  )
}

/* ─── Main Form ─── */
export default function ShotForm({ params, psxgParams, onChange, onPsxgChange, onCalculate, loading }: ShotFormProps) {
  const update = (patch: Partial<ShotRequest>) => onChange({ ...params, ...patch })
  const updateShotParams = (patch: Partial<ShotRequest['shot_params']>) =>
    onChange({ ...params, shot_params: { ...params.shot_params, ...patch } })
  const updateDefender = (i: number, x: number, y: number) => {
    const defs = [...params.defenders]
    defs[i] = [x, y]
    update({ defenders: defs })
  }

  return (
    <div className="space-y-4">
      <Section label="Shot Position" icon="⚽" accentColor="#22C55E" defaultOpen>
        <div className="grid grid-cols-2 gap-3">
          <SliderInput label="X Position" value={params.shot_x} min={0} max={105} onChange={(v) => update({ shot_x: v })} />
          <SliderInput label="Y Position" value={params.shot_y} min={0} max={68} onChange={(v) => update({ shot_y: v })} />
        </div>
      </Section>

      <Section label="Goalkeeper" icon="🧤" accentColor="#FFD700" defaultOpen>
        <div className="grid grid-cols-2 gap-3">
          <SliderInput label="GK X" value={params.gk_x} min={0} max={105} onChange={(v) => update({ gk_x: v })} />
          <SliderInput label="GK Y" value={params.gk_y} min={0} max={68} onChange={(v) => update({ gk_y: v })} />
        </div>
      </Section>

      <Section label="Defenders" icon="🛡️" accentColor="#FF6B35" defaultOpen>
        <div className="space-y-2">
          {params.defenders.map((def, i) => (
            <div key={i} className="grid grid-cols-2 gap-2 p-2.5 border-2" style={{ borderColor: 'var(--clr-border)', background: 'color-mix(in srgb, var(--clr-surface-elevated) 50%, transparent)' }}>
              <span className="col-span-2 text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--clr-accent-orange)' }}>Defender {i + 1}</span>
              <SliderInput label="X" value={def[0]} min={0} max={105} onChange={(v) => updateDefender(i, v, def[1])} />
              <SliderInput label="Y" value={def[1]} min={0} max={68} onChange={(v) => updateDefender(i, def[0], v)} />
            </div>
          ))}
        </div>
      </Section>

      <Section label="Shot Parameters" icon="🎯" accentColor="#FF6B35" defaultOpen>
        <div className="grid grid-cols-2 gap-x-3 gap-y-2.5">
          <SelectInput label="Body Part" value={params.shot_params.bodyPart} options={BODY_PARTS} onChange={(v) => updateShotParams({ bodyPart: v })} />
          <SelectInput label="Shot Type" value={params.shot_params.shotType} options={SHOT_TYPES} onChange={(v) => updateShotParams({ shotType: v })} />
          <SelectInput label="Situation" value={params.shot_params.situation} options={SITUATIONS} onChange={(v) => updateShotParams({ situation: v })} />
          <SelectInput label="Previous Action" value={params.shot_params.previousAction} options={PREVIOUS_ACTIONS} onChange={(v) => updateShotParams({ previousAction: v })} />
          <SelectInput label="Player Position" value={params.shot_params.playerPosition} options={PLAYER_POSITIONS} onChange={(v) => updateShotParams({ playerPosition: v })} />
          <SelectInput label="Target Goal" value={params.target_goal} options={['right', 'left'] as const} onChange={(v) => update({ target_goal: v as 'left' | 'right' })} />
        </div>
      </Section>

      <Section label="Game Context" icon="⏱" accentColor="#8B5CF6" defaultOpen>
        <div className="grid grid-cols-2 gap-3">
          <SliderInput label="Match Minute" value={params.shot_params.matchTime} min={0} max={105} step={1} onChange={(v) => updateShotParams({ matchTime: v })} unit="'" />
          <SliderInput label="Score Diff" value={params.shot_params.scoresDiff} min={-5} max={5} step={1} onChange={(v) => updateShotParams({ scoresDiff: v })} />
        </div>
        <div className="flex gap-4 pt-1">
          <ToggleInput label="First Touch" value={params.shot_params.firstTouch} onChange={(v) => updateShotParams({ firstTouch: v })} />
          <ToggleInput label="Under Pressure" value={params.shot_params.underPressure} onChange={(v) => updateShotParams({ underPressure: v })} />
        </div>
      </Section>

      <Section label="Shot Quality" icon="💥" accentColor="#EF4444" defaultOpen>
        <div className="grid grid-cols-2 gap-3">
          <SliderInput label="Shot Power" value={params.shot_params.shotPower} min={0} max={100} step={1} onChange={(v) => updateShotParams({ shotPower: v })} />
          <SliderInput label="Shot Placement" value={params.shot_params.shotPlacement} min={0} max={10} step={0.5} onChange={(v) => updateShotParams({ shotPlacement: v })} />
        </div>
        <div className="grid grid-cols-2 gap-2 pt-1">
          <QualityBadge label="Power Rating" value={params.shot_params.shotPower}
            color={params.shot_params.shotPower >= 80 ? '#EF4444' : params.shot_params.shotPower >= 60 ? '#EAB308' : '#22C55E'} />
          <QualityBadge label="Placement" value={params.shot_params.shotPlacement}
            color={params.shot_params.shotPlacement >= 8 ? '#22C55E' : params.shot_params.shotPlacement >= 5 ? '#EAB308' : '#EF4444'} />
        </div>
      </Section>

      {/* PSxG Section */}
      <Section label="PSxG (Execution)" icon="⚡" accentColor="#CE93D8" defaultOpen>
        <SliderInput
          label="Shot Speed"
          value={psxgParams.shot_speed}
          min={40} max={140} step={5}
          unit=" km/h"
          onChange={(v) => onPsxgChange({ ...psxgParams, shot_speed: v })}
        />
        <div className="grid grid-cols-2 gap-3">
          <SliderInput
            label="Target X (in goal)"
            value={psxgParams.shot_end_x}
            min={0} max={7.32} step={0.1}
            unit="m"
            onChange={(v) => onPsxgChange({ ...psxgParams, shot_end_x: v })}
          />
          <SliderInput
            label="Target Y (in goal)"
            value={psxgParams.shot_end_y}
            min={0} max={2.44} step={0.1}
            unit="m"
            onChange={(v) => onPsxgChange({ ...psxgParams, shot_end_y: v })}
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <SliderInput
            label="GK Goal X"
            value={psxgParams.gk_x}
            min={0} max={7.32} step={0.1}
            unit="m"
            onChange={(v) => onPsxgChange({ ...psxgParams, gk_x: v })}
          />
          <SliderInput
            label="GK Goal Y"
            value={psxgParams.gk_y}
            min={0} max={2.44} step={0.1}
            unit="m"
            onChange={(v) => onPsxgChange({ ...psxgParams, gk_y: v })}
          />
        </div>
        <p className="text-[10px] font-bold uppercase tracking-wider text-center pt-1" style={{ color: 'var(--clr-text-tertiary)' }}>
          🖱️ Drag ball &amp; GK in goal frame view above
        </p>
      </Section>

      {/* Brutal Calculate Button */}
      <button
        onClick={onCalculate}
        disabled={loading}
        className="brutal brutal-active w-full py-3 text-sm font-black uppercase tracking-widest text-black bg-[#22C55E] disabled:opacity-40 disabled:cursor-not-allowed transition-none"
      >
        {loading ? (
          <span className="flex items-center justify-center gap-2">
            <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
            </svg>
            CALCULATING...
          </span>
        ) : (
          <span className="flex items-center justify-center gap-2">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
            </svg>
            CALCULATE XG + PSxG
          </span>
        )}
      </button>
    </div>
  )
}
