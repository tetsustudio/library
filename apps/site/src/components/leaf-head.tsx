'use client'

import { useLayoutEffect, useRef } from 'react'
import { isAfter, useStyle } from '@/lib/style-store'

// The name and the description of the style, and the ground that enters from the side of its strip.
// Without descriptions it is only the ground.
export function LeafHead({ about }: { about?: Record<string, string> }) {
  const { shown, before } = useStyle()
  const sheet = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    if (shown === before || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const from = isAfter(shown, before) ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)'
    const entry = sheet.current?.animate([{ clipPath: from }, { clipPath: 'inset(0)' }], {
      duration: 220,
      easing: 'cubic-bezier(.3, 0, .2, 1)',
    })
    return () => entry?.cancel()
  }, [shown, before])

  const ground = (
    <>
      <div className="ground" data-strip={before} />
      <div ref={sheet} className="ground sheet" />
    </>
  )
  if (!about) return ground

  return (
    <div className="leaf-head">
      {ground}
      {/* The script before paint writes the saved style in both. */}
      <h2 data-style-name suppressHydrationWarning>
        {shown}
      </h2>
      <p data-style-about suppressHydrationWarning>
        {about[shown]}
      </p>
    </div>
  )
}
