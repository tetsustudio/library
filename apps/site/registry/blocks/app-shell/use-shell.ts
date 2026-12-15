'use client'

import { useCallback, useSyncExternalStore } from 'react'
import { isShellId, styleShell, type ShellId } from '@tetsustudio/tokens'

// The shell lives in <html data-shell>, so reading it from there follows a live
// switch (a settings page, a style picker) without any context.
function subscribe(listener: () => void) {
  const observer = new MutationObserver(listener)
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-shell'] })
  return () => observer.disconnect()
}

function readShell(fallback: ShellId): ShellId {
  const value = document.documentElement.dataset.shell
  return isShellId(value) ? value : fallback
}

// `override` wins over the attribute: pass a `shell` prop to pin the structure.
// `fallback` is the server render and the value while <html data-shell> is unset; pass
// the shell the app resolves before paint so the first render does not flash.
export function useShell(override?: ShellId, fallback: ShellId = styleShell(undefined)): ShellId {
  const fromDocument = useSyncExternalStore(
    subscribe,
    () => readShell(fallback),
    () => fallback,
  )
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

// Which collapsible sections are open, by group id, kept in localStorage under `storageKey`.
const sectionListeners = new Set<() => void>()

function subscribeSections(listener: () => void) {
  sectionListeners.add(listener)
  return () => {
    sectionListeners.delete(listener)
  }
}

function parseSections(raw: string): Record<string, boolean> {
  try {
    const parsed: unknown = JSON.parse(raw)
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, boolean>) : {}
  } catch {
    return {}
  }
}

function readSections(storageKey: string): string {
  try {
    return localStorage.getItem(storageKey) ?? '{}'
  } catch {
    return '{}'
  }
}

export function useOpenSections(storageKey: string) {
  const raw = useSyncExternalStore(subscribeSections, () => readSections(storageKey), () => '{}')
  const setOpen = useCallback(
    (id: string, open: boolean) => {
      const next = { ...parseSections(readSections(storageKey)), [id]: open }
      try {
        localStorage.setItem(storageKey, JSON.stringify(next))
      } catch {
        // Storage can be blocked (private mode); the section then keeps its state.
      }
      sectionListeners.forEach((listener) => listener())
    },
    [storageKey],
  )
  return [parseSections(raw), setOpen] as const
}
