'use client'

import * as React from 'react'
import { cn } from 'cn'
import {
  Drawer as DrawerPrimitive,
  DrawerBackdrop,
  DrawerClose as DrawerClosePrimitive,
  DrawerContent as DrawerContentPrimitive,
  DrawerDescription as DrawerDescriptionPrimitive,
  DrawerHandle,
  DrawerTitle as DrawerTitlePrimitive,
  DrawerTrigger as DrawerTriggerPrimitive,
} from '@ui-sdk/react/drawer'

type WithClassName<T extends React.ElementType> = Omit<React.ComponentProps<T>, 'className'> & {
  className?: string
}

function Drawer(props: React.ComponentProps<typeof DrawerPrimitive>) {
  return <DrawerPrimitive {...props} />
}

function DrawerTrigger(props: React.ComponentProps<typeof DrawerTriggerPrimitive>) {
  return <DrawerTriggerPrimitive {...props} />
}

function DrawerClose(props: React.ComponentProps<typeof DrawerClosePrimitive>) {
  return <DrawerClosePrimitive {...props} />
}

function DrawerContent({
  className,
  children,
  ...props
}: Omit<WithClassName<typeof DrawerContentPrimitive>, 'children'> & { children?: React.ReactNode }) {
  return (
    <>
      <DrawerBackdrop className="fixed inset-0 z-50 bg-black/50" />
      <DrawerContentPrimitive
        className={cn(
          'z-50 flex max-h-[85dvh] w-full flex-col gap-4 overflow-y-auto border border-border bg-popover p-4 pb-[max(1rem,env(safe-area-inset-bottom))] text-sm text-popover-foreground shadow-lg outline-none data-[side=bottom]:rounded-t-2xl data-[side=top]:rounded-b-2xl data-[side=left]:max-w-sm data-[side=right]:max-w-sm sm:data-[side=bottom]:mx-auto sm:data-[side=bottom]:max-w-lg',
          className,
        )}
        {...props}
      >
        <DrawerHandle className="mx-auto h-1.5 w-12 shrink-0 rounded-full bg-muted-foreground/30 data-[side=left]:hidden data-[side=right]:hidden" />
        {children}
      </DrawerContentPrimitive>
    </>
  )
}

function DrawerHeader({ className, ...props }: React.ComponentProps<'div'>) {
  return <div data-slot="drawer-header" className={cn('flex flex-col gap-1', className)} {...props} />
}

function DrawerFooter({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div data-slot="drawer-footer" className={cn('mt-auto flex flex-col gap-2', className)} {...props} />
  )
}

function DrawerTitle({ className, ...props }: WithClassName<typeof DrawerTitlePrimitive>) {
  return <DrawerTitlePrimitive className={cn('text-base font-medium', className)} {...props} />
}

function DrawerDescription({
  className,
  ...props
}: WithClassName<typeof DrawerDescriptionPrimitive>) {
  return (
    <DrawerDescriptionPrimitive className={cn('text-muted-foreground', className)} {...props} />
  )
}

export {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
}
