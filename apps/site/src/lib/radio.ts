import type { KeyboardEvent } from 'react'

const STEP: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }

// The one that an arrow key chooses in a radio group, in a circle. Nothing for any other key, which stays the browser's.
export function arrowTo<T>(event: KeyboardEvent, ids: readonly T[], chosen: T) {
  const step = STEP[event.key]
  if (!step || event.altKey || event.ctrlKey || event.metaKey) return
  event.preventDefault()
  return ids.at((ids.indexOf(chosen) + step) % ids.length)
}
