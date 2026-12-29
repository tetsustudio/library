'use client'

import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react'
import { ChevronUpIcon } from 'lucide-react'
import { flushSync } from 'react-dom'
import { ViewLink } from '@/components/frame-controls'
import { GROUPS, PARTS, USES, findParts } from '@/lib/parts'
import { goTo, useView } from '@/lib/view-store'

const ROW = 44
const LONGEST = 40

// The names of the 29 parts and the field that finds one by its name or another name. Always in sight on a laptop,
// in a panel over the leaf on a phone. The names never move while typing: the ones that do not answer go quiet.
export function Finder() {
  const view = useView()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const button = useRef<HTMLButtonElement>(null)
  const field = useRef<HTMLInputElement>(null)
  const list = useRef<HTMLDListElement>(null)
  const found = findParts(query)
  const best = found?.[0]
  const typed = query.trim()

  function reset() {
    setOpen(false)
    setQuery('')
  }
  // Before the view changes, because the title of the part cannot take the focus while the panel covers it.
  const leave = () => flushSync(reset)
  useEffect(reset, [view])

  function toggle() {
    flushSync(() => setOpen(!open))
    if (!open) field.current?.focus()
  }

  function clear() {
    setQuery('')
    field.current?.focus()
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.key !== 'Escape' || event.nativeEvent.isComposing) return
    if (query) return clear()
    if (!open) return
    setOpen(false)
    button.current?.focus()
  }

  function onEnter(event: KeyboardEvent) {
    if (event.key !== 'Enter' || event.nativeEvent.isComposing || !best) return
    event.preventDefault()
    leave()
    goTo(best.name)
  }

  useEffect(() => {
    if (best) list.current?.querySelector('[data-match=best]')?.scrollIntoView({ block: 'nearest' })
  }, [best?.name])

  // On a phone the names may not all fit. The rows then grow a little, so that the last one in sight is
  // cut by the middle and nobody takes the list for complete.
  useLayoutEffect(() => {
    const box = list.current
    if (!open || !box) return
    const watch = new ResizeObserver(() => {
      box.style.removeProperty('--row')
      if (box.scrollHeight <= box.clientHeight + 1) return
      const room = box.clientHeight - Number.parseFloat(getComputedStyle(box).paddingTop)
      box.style.setProperty('--row', `${room / (Math.floor(room / ROW - 0.5) + 0.5)}px`)
    })
    watch.observe(box)
    return () => {
      watch.disconnect()
      box.style.removeProperty('--row')
    }
  }, [open])

  return (
    <nav className="names site" aria-labelledby="names-title" data-open={open || undefined} onKeyDown={onKeyDown}>
      <button ref={button} type="button" className="finder" aria-expanded={open} aria-controls="names-panel" onClick={toggle}>
        Find a component
        <ChevronUpIcon aria-hidden />
      </button>
      <div id="names-panel" className="names-panel">
        <div className="names-head">
          <h2 id="names-title">Components</h2>
          <input
            ref={field}
            type="text"
            aria-label="Find a component"
            aria-describedby="names-say"
            placeholder="Find a component"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            enterKeyHint="go"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={onEnter}
          />
          <ViewLink to="" className="all" onOpen={leave}>
            All parts
          </ViewLink>
        </div>
        <p id="names-say" className="say" role="status">
          <span>
            {!found && 'Other names work too, like “modal”.'}
            {found && !best && (
              <>
                Nothing here called “{typed.length > LONGEST ? `${typed.slice(0, LONGEST)}…` : typed}”.{' '}
                <button type="button" onClick={clear}>
                  See all {PARTS.length}
                </button>
              </>
            )}
            {best && (
              <>
                <b>{best.name}</b>, {best.also ? `also ${best.also}` : USES[best.name].toLowerCase()}.{' '}
                <span className="enter">Enter opens it. </span>
                {found.length === 1 ? '1 match.' : `${found.length} matches.`}
              </>
            )}
          </span>
        </p>
        <dl ref={list} data-asked={found ? '' : undefined}>
          {Object.entries(GROUPS).map(([group, names]) => (
            <div key={group}>
              <dt>{group}</dt>
              <dd>
                {names.map((name) => {
                  const match = name === best?.name ? 'best' : found?.some((part) => part.name === name) ? 'other' : undefined
                  return (
                    <ViewLink key={name} to={name} onOpen={leave} data-match={match} tabIndex={found && !match ? -1 : undefined}>
                      {name}
                    </ViewLink>
                  )
                })}
              </dd>
            </div>
          ))}
        </dl>
        <div className="names-more">
          <ViewLink to="app-shell" onOpen={leave}>
            App shell
          </ViewLink>
          <ViewLink to="packages" onOpen={leave}>
            Packages
          </ViewLink>
        </div>
      </div>
    </nav>
  )
}
