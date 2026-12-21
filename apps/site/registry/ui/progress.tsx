'use client'

import * as React from 'react'
import { cn } from 'cn'
import {
  Progress as ProgressPrimitive,
  ProgressIndicator as ProgressIndicatorPrimitive,
  ProgressLabel as ProgressLabelPrimitive,
  ProgressTrack as ProgressTrackPrimitive,
  ProgressValue as ProgressValuePrimitive,
} from '@ui-sdk/react/progress'

type WithClassName<T extends React.ElementType> = Omit<React.ComponentProps<T>, 'className'> & {
  className?: string
}

function Progress({ className, ...props }: WithClassName<typeof ProgressPrimitive>) {
  return (
    <ProgressPrimitive
      className={cn('flex w-full flex-wrap items-center gap-x-3 gap-y-2', className)}
      {...props}
    />
  )
}

function ProgressLabel({ className, ...props }: WithClassName<typeof ProgressLabelPrimitive>) {
  return <ProgressLabelPrimitive className={cn('text-sm font-medium', className)} {...props} />
}

function ProgressValue({ className, ...props }: WithClassName<typeof ProgressValuePrimitive>) {
  return (
    <ProgressValuePrimitive
      className={cn('ml-auto text-sm text-muted-foreground tabular-nums', className)}
      {...props}
    />
  )
}

function ProgressTrack({ className, ...props }: WithClassName<typeof ProgressTrackPrimitive>) {
  return (
    <ProgressTrackPrimitive
      className={cn('relative h-2.5 w-full basis-full overflow-hidden rounded-full bg-muted', className)}
      {...props}
    />
  )
}

function ProgressIndicator({ className, ...props }: WithClassName<typeof ProgressIndicatorPrimitive>) {
  return (
    <ProgressIndicatorPrimitive
      className={cn('h-full rounded-full bg-brand transition-[width] duration-300 ease-out', className)}
      {...props}
    />
  )
}

export { Progress, ProgressIndicator, ProgressLabel, ProgressTrack, ProgressValue }
