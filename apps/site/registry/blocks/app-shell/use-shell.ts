'use client'

import { useSyncExternalStore } from 'react'
import { isShellId, styleShell, type ShellId } from '@tetsustudio/tokens'

// The shell lives in <html data-shell>, so reading it from there follows a live
// switch (a settings page, a style picker) without any context.
function subscribe(listener: () => void) {
  const observer = new MutationObserver(listener)
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-shell'] })
  return () => observer.disconnect()
}

function snapshot(): ShellId {
  const value = document.documentElement.dataset.shell
  return isShellId(value) ? value : styleShell(undefined)
}

// `override` wins over the attribute: pass a `shell` prop to pin the structure.
export function useShell(override?: ShellId): ShellId {
  const fromDocument = useSyncExternalStore(subscribe, snapshot, () => styleShell(undefined))
  return override ?? fromDocument
}

// md breakpoint: from here up the desktop layout applies.
const DESKTOP_QUERY = '(min-width: 768px)'

function subscribeDesktop(listener: () => void) {
  if (typeof window.matchMedia !== 'function') return () => {}
  const query = window.matchMedia(DESKTOP_QUERY)
  query.addEventListener('change', listener)
  return () => query.removeEventListener('change', listener)
}

export function useIsDesktop(): boolean {
  return useSyncExternalStore(
    subscribeDesktop,
    () => typeof window.matchMedia === 'function' && window.matchMedia(DESKTOP_QUERY).matches,
    () => false,
  )
}

// A style that sets --shell-header wants the topnav header as a colored band.
function subscribeHeaderBand(listener: () => void) {
  const observer = new MutationObserver(listener)
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-style', 'data-shell', 'class', 'style'],
  })
  // Theme stylesheets load after hydration and do not mutate the root.
  const timeout = window.setTimeout(listener, 500)
  return () => {
    observer.disconnect()
    window.clearTimeout(timeout)
  }
}

export function useShellHeaderBand(): boolean {
  return useSyncExternalStore(
    subscribeHeaderBand,
    () =>
      getComputedStyle(document.documentElement).getPropertyValue('--shell-header').trim() !== '',
    () => false,
  )
}
