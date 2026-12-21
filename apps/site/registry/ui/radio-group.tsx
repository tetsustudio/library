'use client'

import * as React from 'react'
import { cn } from 'cn'
import {
  Radio as RadioPrimitive,
  RadioGroup as RadioGroupPrimitive,
  RadioIndicator,
} from '@ui-sdk/react/radio'

type WithClassName<T extends React.ElementType> = Omit<React.ComponentProps<T>, 'className'> & {
  className?: string
}

function RadioGroup({ className, ...props }: WithClassName<typeof RadioGroupPrimitive>) {
  return <RadioGroupPrimitive className={cn('grid gap-3', className)} {...props} />
}

function Radio({
  className,
  ...props
}: Omit<WithClassName<typeof RadioPrimitive>, 'children'>) {
  return (
    <RadioPrimitive
      className={cn(
        'peer relative inline-flex size-6 shrink-0 items-center justify-center rounded-full border border-input bg-transparent transition-colors outline-none after:absolute after:-inset-2 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 data-checked:border-brand data-disabled:cursor-not-allowed data-disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20',
        className,
      )}
      {...props}
    >
      <RadioIndicator className="block size-3 rounded-full bg-brand" />
    </RadioPrimitive>
  )
}

export { Radio, RadioGroup }
