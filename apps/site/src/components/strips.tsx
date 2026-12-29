'use client'

import { useEffect, useRef, type KeyboardEvent, type ReactNode } from 'react'
import { CheckIcon } from 'lucide-react'
import { arrowTo } from '@/lib/radio'
import { reach } from '@/lib/reach'
import { chooseStyle, useStyle } from '@/lib/style-store'
import { ALL_STYLES } from '@/lib/styles'
import { leaveCover } from '@/lib/view-store'

// The 23 styles, always in the same place. Each strip is a radio button on the real ground of its style.
// `children` follows the last strip on a phone, where there is no back cover. In the shell demo there is no fan, and
// they are a row of lips at any width.
export function Strips({ children }: { children?: ReactNode }) {
  const { chosen } = useStyle()
  const row = useRef<HTMLDivElement>(null)
  const started = useRef(false)

  useEffect(() => {
    const calm = !started.current || matchMedia('(prefers-reduced-motion: reduce)').matches
    started.current = true
    if (row.current) reach(row.current, calm ? 'instant' : 'smooth')
  }, [chosen])

  // A sidebar that opens beside the row, or a phone that turns, can leave the chosen one out of it.
  useEffect(() => {
    const node = row.current!
    let width = node.clientWidth
    const observer = new ResizeObserver(() => {
      if (node.clientWidth !== width) reach(node, 'instant')
      width = node.clientWidth
    })
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  // Also when it is the chosen one already: on a cover, pressing a strip goes back to the parts. It leaves first,
  // so that the style finds the list open and keeps the reader's place in it.
  function choose(id: string) {
    leaveCover()
    chooseStyle(id)
  }

  function onKeyDown(event: KeyboardEvent) {
    const next = arrowTo(event, ALL_STYLES, chosen)
    if (!next) return
    choose(next)
    row.current?.querySelector<HTMLElement>(`[data-strip="${next}"]`)?.focus({ preventScroll: true })
  }

  return (
    <div ref={row} className="strips">
      <div role="radiogroup" aria-label="Style" className="contents" onKeyDown={onKeyDown}>
        {ALL_STYLES.map((id) => (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={id === chosen}
            tabIndex={id === chosen ? 0 : -1}
            data-strip={id}
            className="strip"
            onClick={() => choose(id)}
            // The script before paint marks the saved one.
            suppressHydrationWarning
          >
            <span className="strip-name">
              {id}
              <CheckIcon aria-hidden />
            </span>
            <span className="strip-mark" />
          </button>
        ))}
      </div>
      {children}
    </div>
  )
}
