'use client'

import * as React from 'react'
import { cn } from 'cn'
import {
  Toggle as TogglePrimitive,
  ToggleGroup as ToggleGroupPrimitive,
} from '@ui-sdk/react/toggle'

type WithClassName<T extends React.ElementType> = Omit<React.ComponentProps<T>, 'className'> & {
  className?: string
}

function Toggle({ className, ...props }: WithClassName<typeof TogglePrimitive>) {
  return (
    <TogglePrimitive
      className={cn(
        'inline-flex h-10 min-w-10 shrink-0 items-center justify-center gap-2 rounded-full border border-input bg-transparent px-3 text-sm font-medium whitespace-nowrap text-foreground transition-colors outline-none hover:bg-accent focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 data-pressed:border-brand data-pressed:bg-brand data-pressed:text-brand-foreground data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0',
        className,
      )}
      {...props}
    />
  )
}

function ToggleGroup({ className, ...props }: WithClassName<typeof ToggleGroupPrimitive>) {
  return (
    <ToggleGroupPrimitive
      className={cn(
        'flex flex-wrap items-center gap-1.5 data-[orientation=vertical]:flex-col data-[orientation=vertical]:items-stretch',
        className,
      )}
      {...props}
    />
  )
}

export { Toggle, ToggleGroup }
