'use client'

import { createContext, useContext, useState, type ComponentPropsWithRef, type ReactNode } from 'react'
import { ChevronDown, MoreHorizontal } from 'lucide-react'
import type { ShellId } from '@tetsustudio/tokens'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useIsDesktop } from './use-shell'

export type ShellIcon = (props: { className?: string; 'aria-hidden'?: boolean }) => ReactNode

export type ShellItem = { href: string; label: string; icon?: ShellIcon }

// A group without `label` is a flat list of links (no heading, a direct link in topnav).
// `collapsible` turns the sidebar heading into a toggle; the section holding the current
// page opens on its own and the rest remember what the person left open.
export type ShellGroup = {
  id: string
  label?: string
  icon?: ShellIcon
  collapsible?: boolean
  items: ShellItem[]
}

export type ShellLinkProps = ComponentPropsWithRef<'a'> & { href: string }

export type ShellLabels = {
  menu: string
  sidebar: string
  close: string
  more: string
  main: string
  navigation: string
  groups: string
}

export const DEFAULT_LABELS: ShellLabels = {
  menu: 'Open menu',
  sidebar: 'Toggle sidebar',
  close: 'Close menu',
  more: 'More',
  main: 'Main',
  navigation: 'Navigation',
  groups: 'Groups',
}

type NavContext = { renderLink: (props: ShellLinkProps) => ReactNode; labels: ShellLabels }

const NavCtx = createContext<NavContext>({
  renderLink: (props) => <a {...props} />,
  labels: DEFAULT_LABELS,
})

export const NavProvider = NavCtx.Provider

// One element for every link of the shell, so menu items can take it as `render`.
function AppLink(props: ShellLinkProps) {
  return useContext(NavCtx).renderLink(props)
}

export function isWithin(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`)
}

// --shell-active and --shell-active-foreground are optional tokens; without them each shell
// keeps its own tone. The class names are written out in full: Tailwind only generates the
// ones it reads literally in the source, never ones built by interpolation.
const ACTIVE_TONES = {
  accent:
    'bg-[var(--shell-active,var(--accent))] text-[color:var(--shell-active-foreground,var(--foreground))]',
  background:
    'bg-[var(--shell-active,var(--background))] text-[color:var(--shell-active-foreground,var(--foreground))]',
  brand:
    'bg-[var(--shell-active,var(--brand))] text-[color:var(--shell-active-foreground,var(--brand-foreground))]',
} as const

const activeClass = (tone: keyof typeof ACTIVE_TONES) => ACTIVE_TONES[tone]

// The sidebar of docked, rail and topnav is bg-muted, so the active row needs another tone there.
const ACTIVE: Record<ShellId, string> = {
  docked: 'bg-muted text-foreground',
  floating: activeClass('accent'),
  inset: `${activeClass('background')} shadow-sm`,
  bare: 'text-foreground',
  rail: activeClass('accent'),
  dock: 'bg-muted text-foreground',
  topnav: activeClass('accent'),
}

export function NavLink({
  item,
  active,
  onNavigate,
  shell,
}: {
  item: ShellItem
  active: boolean
  onNavigate?: () => void
  shell: ShellId
}) {
  const Icon = item.icon
  // bare: a text list; the active entry carries a small brand dot instead of an icon.
  if (shell === 'bare') {
    return (
      <AppLink
        href={item.href}
        onClick={onNavigate}
        aria-current={active ? 'page' : undefined}
        className={`relative flex items-center whitespace-nowrap rounded-full px-3 py-1.5 text-sm transition-colors ${
          active ? 'font-medium text-foreground' : 'text-muted-foreground hover:text-foreground'
        }`}
      >
        {active && (
          <span
            aria-hidden
            data-slot="active-dot"
            className="absolute left-0 top-1/2 size-1.5 -translate-y-1/2 rounded-full bg-brand"
          />
        )}
        {item.label}
      </AppLink>
    )
  }
  return (
    <AppLink
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? 'page' : undefined}
      className={`flex items-center gap-3 whitespace-nowrap rounded-full px-3 py-2 text-sm font-medium transition-colors ${
        active ? ACTIVE[shell] : 'text-muted-foreground hover:bg-muted hover:text-foreground'
      }`}
    >
      {Icon && (
        <Icon
          aria-hidden
          className={`size-4 shrink-0 ${
            active
              ? shell === 'docked'
                ? 'text-brand'
                : 'text-[color:var(--shell-active-foreground,var(--brand))]'
              : ''
          }`}
        />
      )}
      {item.label}
    </AppLink>
  )
}

// The default group of the rail and the one holding the current page.
function currentGroup(groups: ShellGroup[], pathname: string): ShellGroup {
  // Ungrouped entries (like "/") prefix every path, so they only win on an exact match.
  return (
    groups.find((g) => g.label && g.items.some((m) => isWithin(pathname, m.href))) ??
    groups.find((g) => g.items.some((m) => pathname === m.href)) ??
    groups[0]
  )
}

// Desktop navigation of the rail shell: a narrow strip with one button per group plus the
// bottom items, and a panel with the items of the picked group (by default the current one).
export function RailNav({
  groups,
  bottom,
  pathname,
  brand,
  onNavigate,
}: {
  groups: ShellGroup[]
  bottom: ShellItem[]
  pathname: string
  brand?: ReactNode
  onNavigate?: () => void
}) {
  const { labels } = useContext(NavCtx)
  // The pick only lasts for the page it was made on: navigating goes back to its group.
  const [picked, setPicked] = useState<{ path: string; id: string } | null>(null)
  const current = currentGroup(groups, pathname)
  const selected =
    (picked?.path === pathname && groups.find((g) => g.id === picked.id)) || current
  const label = (group: ShellGroup) => group.label ?? labels.main

  return (
    <div className="flex h-full">
      <nav
        aria-label={labels.groups}
        className="flex w-16 shrink-0 flex-col items-center gap-2 bg-background py-3"
      >
        {brand && <div className="mb-1 grid size-11 place-items-center">{brand}</div>}
        {groups.map((group) => {
          const Icon = group.icon ?? group.items[0]?.icon
          const on = group === selected
          return (
            <button
              key={group.id}
              type="button"
              aria-label={label(group)}
              aria-pressed={on}
              title={label(group)}
              onClick={() => setPicked({ path: pathname, id: group.id })}
              className={`grid size-11 place-items-center rounded-full transition-colors ${
                on
                  ? activeClass('brand')
                  : 'bg-muted text-muted-foreground hover:bg-accent hover:text-foreground'
              }`}
            >
              {Icon ? <Icon aria-hidden className="size-5" /> : label(group).charAt(0)}
            </button>
          )
        })}
        <div className="mt-auto flex flex-col items-center gap-2">
          {bottom.map((item) => {
            const Icon = item.icon
            const active = pathname === item.href
            return (
              <AppLink
                key={item.href}
                href={item.href}
                aria-label={item.label}
                aria-current={active ? 'page' : undefined}
                title={item.label}
                className={`grid size-11 place-items-center rounded-full transition-colors ${
                  active
                    ? activeClass('brand')
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                }`}
              >
                {Icon ? <Icon aria-hidden className="size-5" /> : item.label.charAt(0)}
              </AppLink>
            )
          })}
        </div>
      </nav>
      <nav
        aria-label={label(selected)}
        className="flex min-w-0 flex-1 flex-col gap-1 overflow-y-auto p-3"
      >
        <h2 className="px-3 pb-2 pt-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          {label(selected)}
        </h2>
        {selected.items.map((item) => (
          <NavLink
            key={item.href}
            item={item}
            active={pathname === item.href}
            onNavigate={onNavigate}
            shell="rail"
          />
        ))}
      </nav>
    </div>
  )
}

// Navigation of the topnav shell, inside the header from md up: each labeled group is a
// menu, a group with a single entry (and the unlabeled ones) a direct link.
export function TopNav({
  groups,
  bottom,
  pathname,
}: {
  groups: ShellGroup[]
  bottom: ShellItem[]
  pathname: string
}) {
  const { labels } = useContext(NavCtx)
  const itemClass = (active: boolean) =>
    `flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${
      active
        ? activeClass('background')
        : 'text-muted-foreground hover:bg-[color-mix(in_srgb,currentColor_14%,transparent)] hover:text-foreground'
    }`
  const link = (item: ShellItem) => (
    <AppLink
      key={item.href}
      href={item.href}
      aria-current={pathname === item.href ? 'page' : undefined}
      className={itemClass(pathname === item.href)}
    >
      {item.label}
    </AppLink>
  )

  return (
    <nav aria-label={labels.navigation} className="hidden min-w-0 items-center gap-1 md:flex">
      {groups.flatMap((group) => {
        if (!group.label || group.items.length === 1) return group.items.map(link)
        const active = group.items.some((m) => isWithin(pathname, m.href))
        return (
          <DropdownMenu key={group.id}>
            <DropdownMenuTrigger
              render={
                <button
                  type="button"
                  data-active={active || undefined}
                  className={itemClass(active)}
                />
              }
            >
              {group.label}
              <ChevronDown aria-hidden className="size-3.5" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-56">
              {group.items.map((item) => (
                <DropdownMenuItem
                  key={item.href}
                  render={
                    <AppLink
                      href={item.href}
                      aria-current={pathname === item.href ? 'page' : undefined}
                    />
                  }
                  className="cursor-pointer"
                >
                  {item.label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        )
      })}
      {bottom.map(link)}
    </nav>
  )
}

// Entries shown in the bar (four on a narrow screen); the rest, and the bottom items,
// go under "More", which is there whenever something overflows.
const VISIBLE_DESKTOP = 6
const VISIBLE_MOBILE = 4

// The whole navigation of the dock shell, on every breakpoint: a floating bar at the
// bottom with icon and label per item (there is no sidebar).
export function DockBar({
  groups,
  bottom,
  pathname,
}: {
  groups: ShellGroup[]
  bottom: ShellItem[]
  pathname: string
}) {
  const { labels } = useContext(NavCtx)
  const nav = groups.flatMap((g) => g.items)
  const visible = useIsDesktop() ? VISIBLE_DESKTOP : VISIBLE_MOBILE
  const shown = nav.slice(0, visible)
  const more = [...nav.slice(visible), ...bottom]
  const itemClass = (active: boolean) =>
    `flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-2xl px-2 pb-1.5 pt-2 text-xs font-semibold transition-colors md:min-w-16 md:flex-none ${
      active
        ? activeClass('brand')
        : 'text-background/70 hover:bg-background/10 hover:text-background'
    }`

  return (
    <>
      <div
        aria-hidden
        className="pointer-events-none fixed inset-x-0 bottom-0 z-30 h-28 bg-gradient-to-t from-background to-transparent"
      />
      <nav
        aria-label={labels.navigation}
        className="fixed bottom-4 left-1/2 z-40 flex w-[calc(100vw-1rem)] -translate-x-1/2 gap-1 rounded-3xl bg-foreground p-1.5 text-background shadow-xl md:w-auto"
      >
        {shown.map((item) => {
          const Icon = item.icon
          const active = pathname === item.href
          return (
            <AppLink
              key={item.href}
              href={item.href}
              aria-current={active ? 'page' : undefined}
              className={itemClass(active)}
            >
              {Icon && <Icon aria-hidden className="size-5" />}
              <span className="w-full truncate text-center">{item.label}</span>
            </AppLink>
          )
        })}
        {more.length > 0 && (
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <button
                  type="button"
                  className={itemClass(more.some((m) => pathname === m.href))}
                />
              }
            >
              <MoreHorizontal aria-hidden className="size-5" />
              <span className="w-full truncate text-center">{labels.more}</span>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" side="top" className="w-52">
              {more.map((item) => (
                <DropdownMenuItem
                  key={item.href}
                  render={
                    <AppLink
                      href={item.href}
                      aria-current={pathname === item.href ? 'page' : undefined}
                    />
                  }
                  className="cursor-pointer"
                >
                  {item.label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </nav>
    </>
  )
}
