'use client'

import * as React from 'react'
import { cn } from 'cn'
import { Checkbox as CheckboxPrimitive, CheckboxIndicator } from '@ui-sdk/react/checkbox'
import { CheckIcon, MinusIcon } from 'lucide-react'

type CheckboxProps = Omit<React.ComponentProps<typeof CheckboxPrimitive>, 'className' | 'children'> & {
  className?: string
}

function Checkbox({ className, ...props }: CheckboxProps) {
  return (
    <CheckboxPrimitive
      className={cn(
        'peer relative inline-flex size-6 shrink-0 items-center justify-center rounded-lg border border-input bg-transparent text-brand-foreground transition-colors outline-none after:absolute after:-inset-2 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 data-checked:border-brand data-checked:bg-brand data-indeterminate:border-brand data-indeterminate:bg-brand data-disabled:cursor-not-allowed data-disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20',
        className,
      )}
      {...props}
    >
      <CheckboxIndicator className="flex items-center justify-center text-current">
        {(state) =>
          state.indeterminate ? (
            <MinusIcon aria-hidden="true" className="size-4" />
          ) : (
            <CheckIcon aria-hidden="true" className="size-4" />
          )
        }
      </CheckboxIndicator>
    </CheckboxPrimitive>
  )
}

export { Checkbox }
