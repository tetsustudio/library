'use client'

import type { ComponentProps, MouseEvent } from 'react'
import { MoonIcon, SunIcon } from 'lucide-react'
import { toggleMode } from '@/lib/style-store'
import { goTo, useView } from '@/lib/view-store'

// A link to a view of the page: a part, a cover, or all the parts when `to` is empty. A plain link for the
// browser (new tab, copy the address, no JavaScript); a normal press changes the view without loading the page.
// `onOpen` runs right before the view changes, and not when the link opens elsewhere.
type ViewLinkProps = { to: string; onOpen?: () => void } & Omit<ComponentProps<'a'>, 'href' | 'onClick'>
export function ViewLink({ to, onOpen, ...props }: ViewLinkProps) {
  const { anchor } = useView()
  return (
    <a
      {...props}
      href={to ? `/#${to}` : '/'}
      aria-current={to && to === anchor ? 'page' : undefined}
      onClick={(event: MouseEvent<HTMLAnchorElement>) => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
        event.preventDefault()
        onOpen?.()
        goTo(to)
      }}
      // The script before paint marks the open one.
      suppressHydrationWarning
    />
  )
}

// What the button of the mode says. Both names and both icons are in the page and the mode shows one, so it is
// right before React starts.
export function ModeFace() {
  return (
    <>
      <span className="when-light">
        <MoonIcon aria-hidden />
        <span className="unseen">Switch to dark mode</span>
      </span>
      <span className="when-dark">
        <SunIcon aria-hidden />
        <span className="unseen">Switch to light mode</span>
      </span>
    </>
  )
}

export function ModeButton() {
  return (
    <button type="button" className="mode" onClick={toggleMode}>
      <ModeFace />
    </button>
  )
}

export function ViewTitle() {
  return <title>{useView().title}</title>
}
