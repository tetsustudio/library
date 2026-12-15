'use client'

import { Switch } from '@/components/ui/switch'

export interface LabeledSwitchProps {
  checked: boolean
  onChange: (checked: boolean) => void
  /** Text shown next to the switch for each state. */
  label?: { on: string; off: string }
  disabled?: boolean
  /** Accessible name; the on/off text changes with the state, so it can't name the switch. */
  name?: string
  /** What the switch does, for data-agent-confirm: a browser agent then needs the person's OK. */
  agentConfirm?: string
}

// A switch with a state label in the brand color.
export function LabeledSwitch({ checked, onChange, label, disabled, name, agentConfirm }: LabeledSwitchProps) {
  const control = (
    <Switch
      aria-label={name}
      data-agent-confirm={agentConfirm}
      checked={checked}
      onCheckedChange={(next) => onChange(next)}
      disabled={disabled}
    />
  )
  if (!label) return control

  return (
    <label
      className={`flex cursor-pointer items-center gap-2.5 ${disabled ? 'pointer-events-none opacity-50' : ''}`}
    >
      <span
        aria-hidden={name ? true : undefined}
        className={`text-sm font-medium transition-colors ${checked ? 'text-brand' : 'text-muted-foreground'}`}
      >
        {checked ? label.on : label.off}
      </span>
      {control}
    </label>
  )
}
