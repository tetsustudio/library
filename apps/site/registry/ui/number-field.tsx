'use client'

import * as React from 'react'
import { cn } from 'cn'
import {
  NumberInput,
  NumberInputControl,
  NumberInputDecrement,
  NumberInputGroup,
  NumberInputIncrement,
} from '@ui-sdk/react/number-input'
import { MinusIcon, PlusIcon } from 'lucide-react'

type NumberFieldProps = Omit<React.ComponentProps<typeof NumberInput>, 'className' | 'children'> & {
  className?: string
  'aria-label'?: string
  'aria-labelledby'?: string
  id?: string
  /** Accessible name of the minus button (default "Decrease"). */
  decrementLabel?: string
  /** Accessible name of the plus button (default "Increase"). */
  incrementLabel?: string
}

const stepButton =
  'inline-flex size-10 shrink-0 items-center justify-center rounded-full border border-input bg-transparent text-foreground transition-colors outline-none hover:bg-accent focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:size-4'

function NumberField({
  className,
  id,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  decrementLabel = 'Decrease',
  incrementLabel = 'Increase',
  ...props
}: NumberFieldProps) {
  return (
    <NumberInput className={cn('w-fit', className)} {...props}>
      <NumberInputGroup className="flex items-center gap-2">
        <NumberInputDecrement aria-label={decrementLabel} className={stepButton}>
          <MinusIcon aria-hidden="true" />
        </NumberInputDecrement>
        <NumberInputControl
          id={id}
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledBy}
          className="h-10 w-20 min-w-0 rounded-full border border-input bg-transparent px-3 text-center text-base tabular-nums transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 data-disabled:cursor-not-allowed data-disabled:opacity-50 md:text-sm"
        />
        <NumberInputIncrement aria-label={incrementLabel} className={stepButton}>
          <PlusIcon aria-hidden="true" />
        </NumberInputIncrement>
      </NumberInputGroup>
    </NumberInput>
  )
}

export { NumberField }
