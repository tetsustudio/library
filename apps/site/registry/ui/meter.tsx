'use client'

import * as React from 'react'
import { cn } from 'cn'
import {
  Meter as MeterPrimitive,
  MeterIndicator as MeterIndicatorPrimitive,
  MeterLabel as MeterLabelPrimitive,
  MeterTrack as MeterTrackPrimitive,
  MeterValue as MeterValuePrimitive,
} from '@ui-sdk/react/meter'

type WithClassName<T extends React.ElementType> = Omit<React.ComponentProps<T>, 'className'> & {
  className?: string
}

function Meter({ className, ...props }: WithClassName<typeof MeterPrimitive>) {
  return (
    <MeterPrimitive
      className={cn('flex w-full flex-wrap items-center gap-x-3 gap-y-2', className)}
      {...props}
    />
  )
}

function MeterLabel({ className, ...props }: WithClassName<typeof MeterLabelPrimitive>) {
  return <MeterLabelPrimitive className={cn('text-sm font-medium', className)} {...props} />
}

function MeterValue({ className, ...props }: WithClassName<typeof MeterValuePrimitive>) {
  return (
    <MeterValuePrimitive
      className={cn('ml-auto text-sm text-muted-foreground tabular-nums', className)}
      {...props}
    />
  )
}

function MeterTrack({ className, ...props }: WithClassName<typeof MeterTrackPrimitive>) {
  return (
    <MeterTrackPrimitive
      className={cn('relative h-2.5 w-full basis-full overflow-hidden rounded-full bg-muted', className)}
      {...props}
    />
  )
}

function MeterIndicator({ className, ...props }: WithClassName<typeof MeterIndicatorPrimitive>) {
  return (
    <MeterIndicatorPrimitive
      className={cn('h-full rounded-full bg-brand transition-[width] duration-300 ease-out', className)}
      {...props}
    />
  )
}

export { Meter, MeterIndicator, MeterLabel, MeterTrack, MeterValue }
