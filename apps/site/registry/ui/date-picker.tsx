'use client'

import { CalendarDays } from 'lucide-react'
import {
  DatePicker as DatePickerPrimitive,
  DatePickerClear,
  DatePickerContent,
  DatePickerInput,
  DatePickerTrigger,
} from '@ui-sdk/react/date-picker'

import { cn } from 'cn'
import { CalendarBody } from '@/components/ui/calendar'
import { fieldTriggerClass } from '@/lib/field-trigger'

export interface DatePickerLabels {
  open: string
  previous: string
  next: string
  clear: string
}

const DEFAULT_LABELS: DatePickerLabels = {
  open: 'Open calendar',
  previous: 'Previous month',
  next: 'Next month',
  clear: 'Clear',
}

export interface DatePickerProps {
  /** 'YYYY-MM-DD', or '' when empty. */
  value: string
  onChange: (value: string) => void
  placeholder?: string
  /** BCP 47 locale for the input and the calendar, like 'es-AR'. */
  locale?: string
  labels?: Partial<DatePickerLabels>
  /** Accessible name. Defaults to the placeholder. */
  label?: string
  /** Layout classes for the root, like a width. Full width by default. */
  className?: string
}

export function DatePicker({
  value,
  onChange,
  placeholder,
  locale = 'en-US',
  labels: labelsProp,
  label,
  className,
}: DatePickerProps) {
  const labels = { ...DEFAULT_LABELS, ...labelsProp }
  return (
    <DatePickerPrimitive
      value={value || null}
      onValueChange={(next) => onChange(typeof next === 'string' ? next : '')}
      locale={locale}
      className={cn('relative w-full', className)}
    >
      <DatePickerInput
        aria-label={label ?? placeholder}
        placeholder={placeholder}
        className={`${fieldTriggerClass} pr-11 placeholder:text-muted-foreground`}
      />
      <DatePickerTrigger
        aria-label={labels.open}
        className="absolute top-1/2 right-3 -translate-y-1/2 rounded-full p-1 text-muted-foreground hover:text-foreground"
      >
        <CalendarDays className="size-4" aria-hidden="true" />
      </DatePickerTrigger>
      <DatePickerContent className="z-50 m-0 rounded-xl border border-border bg-popover p-2 text-popover-foreground shadow-md data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0">
        <CalendarBody previousLabel={labels.previous} nextLabel={labels.next} />
        <DatePickerClear className="mt-2 w-full text-center text-xs text-muted-foreground underline underline-offset-2 hover:text-foreground data-empty:hidden">
          {labels.clear}
        </DatePickerClear>
      </DatePickerContent>
    </DatePickerPrimitive>
  )
}
