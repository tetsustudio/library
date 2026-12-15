'use client'

import { Check } from 'lucide-react'
import {
  Combobox as ComboboxPrimitive,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxItemIndicator,
  ComboboxList,
} from '@ui-sdk/react/combobox'
import { fieldTriggerClass } from '@/lib/field-trigger'

export interface ComboboxOption {
  value: string
  label: string
}

export interface ComboboxProps {
  options: ComboboxOption[]
  value: string
  onChange: (value: string) => void
  placeholder?: string
  /** Kept for compatibility: the input itself filters, so it shows `placeholder`. */
  searchPlaceholder?: string
  emptyLabel?: string
  disabled?: boolean
  /** Accessible name. Defaults to the placeholder. */
  label?: string
}

// A select with search: the ui-sdk Combobox, an input that filters the list.
export function Combobox({
  options,
  value,
  onChange,
  placeholder = 'Select…',
  emptyLabel = 'No results.',
  disabled,
  label,
}: ComboboxProps) {
  return (
    <ComboboxPrimitive
      value={value || null}
      onValueChange={(next) => onChange(typeof next === 'string' ? next : '')}
      disabled={disabled}
    >
      <ComboboxInput
        aria-label={label ?? placeholder}
        placeholder={placeholder}
        className={`${fieldTriggerClass} placeholder:text-muted-foreground`}
      />
      <ComboboxContent className="z-50 m-0 max-h-(--available-height) w-(--anchor-width) overflow-y-auto rounded-xl border border-border bg-popover p-1 text-popover-foreground shadow-md data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0">
        <ComboboxEmpty className="px-2 py-4 text-center text-sm text-muted-foreground not-data-empty:hidden">
          {emptyLabel}
        </ComboboxEmpty>
        <ComboboxList>
          {options.map((option) => (
            <ComboboxItem
              key={option.value}
              value={option.value}
              label={option.label}
              className="relative flex cursor-default items-center gap-2 rounded-lg py-1.5 pr-8 pl-2 text-sm outline-hidden select-none data-highlighted:bg-accent data-highlighted:text-accent-foreground data-disabled:pointer-events-none data-disabled:opacity-50"
            >
              {option.label}
              <ComboboxItemIndicator className="absolute right-2 flex size-4 items-center justify-center">
                <Check className="size-4" aria-hidden="true" />
              </ComboboxItemIndicator>
            </ComboboxItem>
          ))}
        </ComboboxList>
      </ComboboxContent>
    </ComboboxPrimitive>
  )
}
