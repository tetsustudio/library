'use client'

import { useEffect, useRef, useState, type KeyboardEvent, type RefObject } from 'react'
import { BarChart3Icon, HomeIcon, InboxIcon, SettingsIcon, UsersIcon } from 'lucide-react'
import { SHELL_IDS, type ShellId } from '@tetsustudio/tokens'
import { Button } from '@/components/ui/button'
import { ModeFace } from '@/components/frame-controls'
import { MeterSample, ProgressSample, SkeletonSample, TableSample } from '@/components/samples'
import { Strips } from '@/components/strips'
import { arrowTo } from '@/lib/radio'
import { toggleMode } from '@/lib/style-store'
import { AppShell, type ShellGroup, type ShellItem } from '../../registry/blocks/app-shell/app-shell'
import { useShell } from '../../registry/blocks/app-shell/use-shell'

const GROUPS: ShellGroup[] = [
  { id: 'main', items: [{ href: '/home', label: 'Home', icon: HomeIcon }] },
  {
    id: 'work',
    label: 'Work',
    icon: InboxIcon,
    items: [
      { href: '/inbox', label: 'Inbox', icon: InboxIcon },
      { href: '/reports', label: 'Reports', icon: BarChart3Icon },
    ],
  },
  {
    id: 'team',
    label: 'Team',
    icon: UsersIcon,
    items: [
      { href: '/people', label: 'People', icon: UsersIcon },
      { href: '/roles', label: 'Roles', icon: UsersIcon },
    ],
  },
]
const BOTTOM: ShellItem[] = [{ href: '/settings', label: 'Settings', icon: SettingsIcon }]
const ENTRIES = [...GROUPS.flatMap((group) => group.items), ...BOTTOM]

// What each shell draws inside the outline of a window: its lines and its boxes.
const PLANS: Record<ShellId, string> = {
  docked: 'M1 6h32M10 6v17',
  floating: 'M3 3h7v18H3zM13 3h18v4H13z',
  inset: 'M10 3h21v18H10z',
  bare: 'M4 6h4M4 11h4M4 16h4',
  rail: 'M6 1v22M14 1v22',
  dock: 'M11 17h12v4H11z',
  topnav: 'M1 7h32M5 4h4M12 4h4M19 4h4',
}

// The block under test: a sample app whose shell follows <html data-shell>. The picker
// only writes that attribute, which is also what a settings page would do. It is not saved.
export function ShellDemo() {
  const shell = useShell()
  const [pathname, setPathname] = useState('/home')
  const picking = useRef(false)

  useEffect(
    () => () => {
      delete document.documentElement.dataset.shell
    },
    [],
  )

  return (
    <AppShell
      groups={GROUPS}
      bottom={BOTTOM}
      pathname={pathname}
      brand="Acme"
      renderLink={({ href, onClick, ...props }) => (
        <a
          {...props}
          href={href}
          onClick={(event) => {
            event.preventDefault()
            setPathname(href)
            onClick?.(event)
          }}
        />
      )}
      headerEnd={
        <Button variant="outline" size="icon" className="max-md:size-[44px]" onClick={toggleMode}>
          <ModeFace />
        </Button>
      }
    >
      <div className="band site">
        <div className="band-row">
          <a href="/">Back to the library</a>
          <ShellPicker shell={shell} picking={picking} />
        </div>
        <Strips />
      </div>
      <div className="max-w-[760px] p-5 pb-10 md:p-6">
        <h1 className="font-heading text-2xl font-semibold">{ENTRIES.find((entry) => entry.href === pathname)?.label}</h1>
        <p className="mt-3 text-muted-foreground [&_code]:text-[0.9em]">
          The <code>app-shell</code> block with the <code>{shell}</code> structure. Pick another one above, or
          pick a style: the structure stays the one you chose.
        </p>
        <div className="mt-7 grid gap-7">
          <TableSample />
          <ProgressSample />
          <MeterSample />
          <SkeletonSample />
        </div>
      </div>
    </AppShell>
  )
}

// Some shells put the content in another place of the tree, and React builds this picker again there. `picking` lives
// outside of it to give the focus back to the chosen one, so that the arrows go on.
function ShellPicker({ shell, picking }: { shell: ShellId; picking: RefObject<boolean> }) {
  const group = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!picking.current) return
    picking.current = false
    group.current?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus({ preventScroll: true })
  }, [shell, picking])

  function choose(next: ShellId) {
    if (next === shell) return
    picking.current = true
    document.documentElement.dataset.shell = next
  }

  function onKeyDown(event: KeyboardEvent) {
    const next = arrowTo(event, SHELL_IDS, shell)
    if (next) choose(next)
  }

  return (
    <div ref={group} role="radiogroup" aria-label="Shell" className="shells" onKeyDown={onKeyDown}>
      {SHELL_IDS.map((id) => (
        <button
          key={id}
          type="button"
          role="radio"
          aria-checked={id === shell}
          tabIndex={id === shell ? 0 : -1}
          onClick={() => choose(id)}
        >
          <svg viewBox="0 0 34 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
            <path d="M1 1h32v22H1z" />
            <path d={PLANS[id]} />
          </svg>
          {id}
        </button>
      ))}
    </div>
  )
}
