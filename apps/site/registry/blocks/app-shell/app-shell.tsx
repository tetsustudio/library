'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { ChevronDown, Menu, X } from 'lucide-react'
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from '@ui-sdk/react/collapsible'
import type { ShellId } from '@tetsustudio/tokens'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import {
  DEFAULT_LABELS,
  DockBar,
  NavLink,
  NavProvider,
  RailNav,
  isWithin,
  TopNav,
  type ShellGroup,
  type ShellItem,
  type ShellLabels,
  type ShellLinkProps,
} from './nav'
import { useIsDesktop, useOpenSections, useShell, useShellHeaderBand } from './use-shell'

export type { ShellGroup, ShellIcon, ShellItem, ShellLabels, ShellLinkProps } from './nav'

export type AppShellProps = {
  // Pins the structure; by default it follows <html data-shell> (see useShell).
  shell?: ShellId
  // Server render and fallback while <html data-shell> is unset (the app's own default).
  defaultShell?: ShellId
  groups: ShellGroup[]
  bottom?: ShellItem[]
  // Current path, for the active item (aria-current="page").
  pathname: string
  // Renders every link. Default is <a>; Next apps pass next/link.
  renderLink?: (props: ShellLinkProps) => ReactNode
  brand?: ReactNode
  // Right side of the header (user menu, theme toggle, notifications...).
  headerEnd?: ReactNode
  // Floating pieces that live in the frame but outside the layout.
  extras?: ReactNode
  // Bottom of the sidebar, under the bottom items (a version, a link).
  sidebarFooter?: ReactNode
  // Desktop sidebar open state. Pass both to control it (to persist it, for instance).
  sidebarOpen?: boolean
  onSidebarOpenChange?: (open: boolean) => void
  // localStorage key for the open collapsible sections.
  sectionsStorageKey?: string
  labels?: Partial<ShellLabels>
  children: ReactNode
}

// Where the aside sits from md up: under the header (sticky) or in the row with a gap (static).
const FREE_SHELLS: ShellId[] = ['floating', 'inset', 'rail']
const POSITION = {
  sticky: 'fixed md:sticky top-0 md:top-14 left-0 z-50 h-dvh md:h-[calc(100dvh-3.5rem)]',
  free: 'fixed md:static top-0 left-0 z-50 h-dvh md:h-auto',
}
// Separators belong to docked only; the other shells separate with tone, gap and shadow.
const SURFACE: Record<ShellId, string> = {
  docked: 'bg-muted border-r border-border',
  floating: 'bg-muted shadow-lg md:rounded-2xl',
  inset: 'bg-muted md:bg-transparent md:pt-2',
  bare: 'bg-background md:bg-transparent',
  rail: 'bg-muted shadow-lg md:shadow-none',
  dock: 'bg-muted',
  topnav: 'bg-muted shadow-lg md:hidden',
}
// The header of each shell. Only docked draws a border under it. --shell-header(-foreground)
// color the topnav band; --base-fg is declared by the frame so the fallback does not point
// at the variable it redefines. Popups ([popover]) render in place inside the band, so they
// get the page's --foreground and --muted-foreground back (--base-fg, --base-muted-fg).
const HEADER: Record<ShellId, string> = {
  docked: 'border-b border-border bg-background/95 backdrop-blur-sm sticky top-0 z-40 px-4',
  floating: 'rounded-2xl bg-muted shadow-lg sticky top-0 z-40 px-5',
  inset: 'bg-background/95 backdrop-blur-sm sticky top-0 z-40 px-4',
  bare: 'bg-transparent sticky top-0 z-40 px-4',
  rail: 'bg-background/95 backdrop-blur-sm sticky top-0 z-40 px-4',
  dock: 'bg-transparent sticky top-0 z-40 px-6 md:px-10',
  topnav:
    'bg-[var(--shell-header,var(--muted))] text-foreground [--foreground:var(--shell-header-foreground,var(--base-fg))] [--muted-foreground:color-mix(in_srgb,var(--foreground)_72%,transparent)] [&_[popover]]:[--foreground:var(--base-fg)] [&_[popover]]:[--muted-foreground:var(--base-muted-fg)] sticky top-0 z-40 px-6 md:px-10',
}
// These shells show the brand in the sidebar (or rail), not in the header, from md up.
const BRAND_IN_SIDEBAR: ShellId[] = ['bare', 'floating', 'rail']

export function AppShell({
  shell: shellProp,
  defaultShell,
  groups,
  bottom = [],
  pathname,
  renderLink,
  brand,
  headerEnd,
  extras,
  sidebarFooter,
  sidebarOpen: sidebarOpenProp,
  onSidebarOpenChange,
  sectionsStorageKey = 'app-shell-sections',
  labels: labelsProp,
  children,
}: AppShellProps) {
  const shell = useShell(shellProp, defaultShell)
  const band = useShellHeaderBand()
  const isDesktop = useIsDesktop()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [sidebarOpenState, setSidebarOpenState] = useState(true)
  const sidebarOpen = sidebarOpenProp ?? sidebarOpenState
  const setSidebarOpen = (open: boolean) => {
    setSidebarOpenState(open)
    onSidebarOpenChange?.(open)
  }
  const [openSections, setSectionOpen] = useOpenSections(sectionsStorageKey)
  // The collapsible section holding the current page opens on every navigation.
  const activeSection = groups.find(
    (group) => group.collapsible && group.items.some((item) => isWithin(pathname, item.href)),
  )?.id
  const labels = { ...DEFAULT_LABELS, ...labelsProp }
  const closeMobile = () => setMobileOpen(false)

  useEffect(() => {
    if (activeSection && !openSections[activeSection]) setSectionOpen(activeSection, true)
    // openSections is left out on purpose: closing the active section by hand must stick.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSection, pathname, setSectionOpen])

  useEffect(() => {
    if (!mobileOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileOpen(false)
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [mobileOpen])

  const nav = { renderLink: renderLink ?? ((props: ShellLinkProps) => <a {...props} />), labels }
  const header = (
    <header
      className={`${shell === 'topnav' && band ? 'h-20' : 'h-14'} flex shrink-0 items-center justify-between ${HEADER[shell]}`}
    >
      {/* topnav: the left side takes the free width, which is what its navigation measures. */}
      <div className={`flex min-w-0 items-center gap-3${shell === 'topnav' ? ' flex-1' : ''}`}>
        {shell !== 'dock' && (
          <Tooltip type="label">
            <TooltipTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon"
                  aria-expanded={mobileOpen}
                  onClick={() => setMobileOpen(!mobileOpen)}
                  className="md:hidden"
                />
              }
            >
              <Menu aria-hidden />
            </TooltipTrigger>
            <TooltipContent side="bottom">{labels.menu}</TooltipContent>
          </Tooltip>
        )}
        {shell !== 'dock' && shell !== 'topnav' && (
          <Tooltip type="label">
            <TooltipTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon"
                  aria-expanded={sidebarOpen}
                  onClick={() => setSidebarOpen(!sidebarOpen)}
                  className="hidden md:inline-flex"
                />
              }
            >
              <Menu aria-hidden />
            </TooltipTrigger>
            <TooltipContent side="bottom">{labels.sidebar}</TooltipContent>
          </Tooltip>
        )}
        {brand && (
          <div
            className={`truncate text-lg font-semibold tracking-tight text-foreground${BRAND_IN_SIDEBAR.includes(shell) ? ' md:hidden' : ''}`}
          >
            {brand}
          </div>
        )}
        {shell === 'topnav' && <TopNav groups={groups} bottom={bottom} pathname={pathname} />}
      </div>
      <div className="flex shrink-0 items-center gap-1 sm:gap-2">{headerEnd}</div>
    </header>
  )

  // A hidden sidebar (off screen on mobile, zero width on desktop) leaves the tab order.
  const hidden = isDesktop ? !sidebarOpen : !mobileOpen
  const railNav = shell === 'rail' && isDesktop
  const sidebar =
    shell === 'dock' ? (
      <DockBar groups={groups} bottom={bottom} pathname={pathname} />
    ) : (
      <>
        {mobileOpen && (
          <div
            data-slot="shell-backdrop"
            aria-hidden
            className="fixed inset-0 z-40 animate-in bg-black/50 backdrop-blur-xs duration-200 fade-in md:hidden"
            onClick={closeMobile}
          />
        )}
        <aside
          inert={hidden}
          className={`
            ${FREE_SHELLS.includes(shell) ? POSITION.free : POSITION.sticky}
            ${SURFACE[shell]} flex flex-col overflow-hidden
            transition-all duration-300 ease-in-out
            ${mobileOpen ? 'w-64 translate-x-0' : 'w-64 -translate-x-full'}
            ${sidebarOpen ? `md:translate-x-0 ${shell === 'rail' ? 'md:w-72' : 'md:w-64'}` : `md:w-0 md:-translate-x-full ${shell === 'floating' ? 'md:-mr-3' : ''}`}
          `}
        >
          {railNav ? (
            <RailNav
              groups={groups}
              bottom={bottom}
              pathname={pathname}
              brand={brand}
              onNavigate={closeMobile}
            />
          ) : (
            <div className="flex h-full flex-col justify-between">
              <div
                className={`flex h-14 shrink-0 items-center justify-between p-4 md:hidden ${shell === 'docked' ? 'border-b border-border' : ''}`}
              >
                <span className="whitespace-nowrap text-lg font-semibold tracking-tight text-foreground">
                  {brand}
                </span>
                <Button variant="ghost" size="icon-sm" aria-label={labels.close} onClick={closeMobile}>
                  <X aria-hidden />
                </Button>
              </div>
              <div className="flex-1 overflow-y-auto p-4">
                <nav aria-label={labels.navigation} className="flex flex-col gap-1">
                  {(shell === 'bare' || shell === 'floating') && brand && (
                    <span className="hidden px-3 pb-3 text-lg font-semibold tracking-tight text-foreground md:block">
                      {brand}
                    </span>
                  )}
                  {groups.map((group) => {
                    const links = group.items.map((item) => (
                      <NavLink
                        key={item.href}
                        item={item}
                        active={pathname === item.href}
                        onNavigate={closeMobile}
                        shell={shell}
                      />
                    ))
                    if (group.label && group.collapsible) {
                      return (
                        <Collapsible
                          key={group.id}
                          open={openSections[group.id] ?? false}
                          onOpenChange={(open) => setSectionOpen(group.id, open)}
                          className="mt-3 flex flex-col gap-1"
                        >
                          <CollapsibleTrigger className="group/section flex items-center justify-between whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground transition-colors hover:text-foreground">
                            {group.label}
                            <ChevronDown
                              aria-hidden
                              className="size-3.5 shrink-0 transition-transform group-data-open/section:rotate-180"
                            />
                          </CollapsibleTrigger>
                          <CollapsiblePanel className="flex flex-col gap-1">{links}</CollapsiblePanel>
                        </Collapsible>
                      )
                    }
                    return (
                      <div key={group.id} className={group.label ? 'mt-3 flex flex-col gap-1' : 'contents'}>
                        {group.label && (
                          <span className="px-3 py-1 text-xs font-semibold uppercase tracking-wide whitespace-nowrap text-muted-foreground">
                            {group.label}
                          </span>
                        )}
                        {links}
                      </div>
                    )
                  })}
                </nav>
              </div>
              {(bottom.length > 0 || sidebarFooter) && (
                <div
                  className={`mt-auto flex flex-col gap-1 p-4 ${shell === 'docked' ? 'border-t border-border' : ''}`}
                >
                  {bottom.map((item) => (
                    <NavLink
                      key={item.href}
                      item={item}
                      active={pathname === item.href}
                      onNavigate={closeMobile}
                      shell={shell}
                    />
                  ))}
                  {sidebarFooter && <div data-slot="shell-sidebar-footer" className="pt-3">{sidebarFooter}</div>}
                </div>
              )}
            </div>
          )}
        </aside>
      </>
    )

  let frame: ReactNode
  if (shell === 'inset') {
    frame = (
      <div className="flex h-dvh bg-muted">
        {sidebar}
        <div
          data-slot="shell-sheet"
          className="m-2 flex min-w-0 flex-1 flex-col overflow-hidden rounded-2xl bg-background shadow-sm md:ml-0"
        >
          {header}
          <main className="relative flex-1 overflow-y-auto">{children}</main>
        </div>
        {extras}
      </div>
    )
  } else if (shell === 'floating' || shell === 'rail') {
    // A full-height sidebar (or rail) on the left, the header only over the content column.
    frame = (
      <div className={`flex h-dvh bg-background ${shell === 'floating' ? 'gap-3 p-3' : ''}`}>
        {sidebar}
        <div className={`flex min-w-0 flex-1 flex-col ${shell === 'floating' ? 'gap-3' : ''}`}>
          {header}
          <main className={`relative flex-1 overflow-y-auto${shell === 'floating' ? ' rounded-2xl' : ''}`}>
            {children}
          </main>
        </div>
        {extras}
      </div>
    )
  } else {
    frame = (
      <div className={`flex h-dvh flex-col${shell === 'topnav' ? ' [--base-fg:var(--foreground)] [--base-muted-fg:var(--muted-foreground)]' : ''}`}>
        {header}
        <div className="flex flex-1 overflow-hidden">
          {sidebar}
          <main className={`relative flex-1 overflow-y-auto${shell === 'dock' ? ' pb-28' : ''}`}>
            {children}
          </main>
        </div>
        {extras}
      </div>
    )
  }

  return (
    <NavProvider value={nav}>
      <div data-slot="app-shell">
        {frame}
      </div>
    </NavProvider>
  )
}
