'use client'

import * as React from 'react'
import { cn } from 'cn'
import {
  Tabs as TabsPrimitive,
  TabsList as TabsListPrimitive,
  TabsPanel as TabsPanelPrimitive,
  TabsTab as TabsTabPrimitive,
} from '@ui-sdk/react/tabs'

type WithClassName<T extends React.ElementType> = Omit<React.ComponentProps<T>, 'className'> & {
  className?: string
}

function Tabs({ className, ...props }: WithClassName<typeof TabsPrimitive>) {
  return (
    <TabsPrimitive
      className={cn('flex flex-col gap-3 data-[orientation=vertical]:flex-row', className)}
      {...props}
    />
  )
}

function TabsList({ className, ...props }: WithClassName<typeof TabsListPrimitive>) {
  return (
    <TabsListPrimitive
      className={cn(
        'inline-flex w-full items-center gap-1 rounded-full bg-muted p-1 text-muted-foreground data-[orientation=vertical]:h-fit data-[orientation=vertical]:w-auto data-[orientation=vertical]:flex-col data-[orientation=vertical]:rounded-xl sm:w-fit',
        className,
      )}
      {...props}
    />
  )
}

function TabsTab({ className, ...props }: WithClassName<typeof TabsTabPrimitive>) {
  return (
    <TabsTabPrimitive
      className={cn(
        'inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full px-4 text-sm font-medium whitespace-nowrap transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 data-selected:bg-background data-selected:text-foreground data-selected:shadow-sm data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0',
        className,
      )}
      {...props}
    />
  )
}

function TabsPanel({ className, ...props }: WithClassName<typeof TabsPanelPrimitive>) {
  return (
    <TabsPanelPrimitive
      className={cn('flex-1 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50', className)}
      {...props}
    />
  )
}

export { Tabs, TabsList, TabsPanel, TabsTab }
