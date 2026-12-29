'use client'

import { useEffect, useState } from 'react'
import { BarChart3Icon, HomeIcon, InboxIcon, SettingsIcon, UsersIcon } from 'lucide-react'
import { SHELL_IDS, type ShellId } from '@tetsustudio/tokens'
import { AppShell, type ShellGroup, type ShellItem } from '../../../registry/blocks/app-shell/app-shell'
import { ThemePicker } from '@/components/theme-picker'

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

// The block under test: a sample app whose shell follows <html data-shell>. The selector
// only writes that attribute, which is also what a settings page would do.
export default function AppShellDemo() {
  const [shell, setShell] = useState<ShellId>('docked')
  const [pathname, setPathname] = useState('/home')

  useEffect(() => {
    const current = document.documentElement.dataset.shell as ShellId | undefined
    if (current && (SHELL_IDS as readonly string[]).includes(current)) setShell(current)
    return () => {
      delete document.documentElement.dataset.shell
    }
  }, [])

  const choose = (next: ShellId) => {
    setShell(next)
    document.documentElement.dataset.shell = next
  }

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
        <>
          <label className="sr-only" htmlFor="shell-picker">
            Shell
          </label>
          <select
            id="shell-picker"
            value={shell}
            onChange={(e) => choose(e.target.value as ShellId)}
            className="h-9 rounded-md border border-input bg-surface px-2 text-sm"
          >
            {SHELL_IDS.map((id) => (
              <option key={id} value={id}>
                {id}
              </option>
            ))}
          </select>
          <ThemePicker />
        </>
      }
    >
      <div className="flex max-w-2xl flex-col gap-3 p-6">
        <h1 className="font-heading text-2xl font-semibold">{ENTRIES.find((entry) => entry.href === pathname)?.label}</h1>
        <p className="text-muted-foreground">
          The <code>app-shell</code> block with the <code>{shell}</code> structure. Pick another one in
          the header, or pick a style: the structure stays the one you chose.
        </p>
        <a className="text-sm underline underline-offset-4" href="/">
          Back to the library
        </a>
      </div>
    </AppShell>
  )
}
