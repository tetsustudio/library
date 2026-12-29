'use client'

import { useEffect, useRef, useState } from 'react'
import { ChevronUpIcon } from 'lucide-react'
import { ViewLink } from '@/components/frame-controls'
import { GROUPS } from '@/lib/parts'
import { useView } from '@/lib/view-store'

// The names of the 29 parts: always in sight on a laptop, in a panel over the leaf on a phone.
export function Names() {
  const view = useView()
  const [open, setOpen] = useState(false)
  const button = useRef<HTMLButtonElement>(null)
  useEffect(() => setOpen(false), [view])

  return (
    <nav
      className="names site"
      aria-labelledby="names-title"
      data-open={open || undefined}
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || !open) return
        setOpen(false)
        button.current?.focus()
      }}
    >
      <button
        ref={button}
        type="button"
        className="finder"
        aria-expanded={open}
        aria-controls="names-panel"
        onClick={() => setOpen(!open)}
      >
        Find a component
        <ChevronUpIcon aria-hidden />
      </button>
      {/* Pressing the name of the view that is already open closes the panel too. */}
      <div id="names-panel" className="names-panel" onClick={(event) => (event.target as Element).closest('a') && setOpen(false)}>
        <div className="names-head">
          <h2 id="names-title">Components</h2>
          <ViewLink to="" className="all">
            All parts
          </ViewLink>
        </div>
        <dl>
          {Object.entries(GROUPS).map(([group, names]) => (
            <div key={group}>
              <dt>{group}</dt>
              <dd>
                {names.map((name) => (
                  <ViewLink key={name} to={name}>
                    {name}
                  </ViewLink>
                ))}
              </dd>
            </div>
          ))}
        </dl>
        <div className="names-more">
          <ViewLink to="app-shell">App shell</ViewLink>
          <ViewLink to="packages">Packages</ViewLink>
        </div>
      </div>
    </nav>
  )
}
