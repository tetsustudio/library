import { useSyncExternalStore } from 'react'
import { moveFocus } from '@/lib/focus'
import { HOME, LOST, viewOf, type View } from '@/lib/parts'

// What the open leaf shows. The address decides, <html data-view data-anchor> says it to the styles, and the
// components read it here. Nothing is built or thrown away when it changes: the parts are only hidden.
let view: View | undefined
// The last part, or all of them: where a strip pressed on a cover goes back to.
let lastAnchor = ''
let homeTop = 0
const listeners = new Set<() => void>()

// The views live in `/`. Any other page with this frame is the one of an address that does not exist.
const atHome = () => location.pathname === '/'
const addressed = () => (atHome() ? viewOf(location.hash) : LOST)
const current = () => (view ??= addressed())
export const useView = () => useSyncExternalStore(subscribe, current, () => HOME)

function subscribe(listener: () => void) {
  listeners.add(listener)
  if (listeners.size === 1) {
    addEventListener('popstate', onAddress)
    addEventListener('hashchange', onAddress)
    catchUp()
  }
  return () => {
    listeners.delete(listener)
    if (listeners.size > 0) return
    removeEventListener('popstate', onAddress)
    removeEventListener('hashchange', onAddress)
  }
}

// The links are in the page before React starts, and one of them may have been pressed by then: the address
// is already another one, and what is on show is still the view of the first.
function catchUp() {
  const shown = document.documentElement.dataset.anchor ?? ''
  const next = addressed()
  if (next.anchor !== shown) view = viewOf(shown)
  remember(current())
  show(next)
}

// Back, Forward, and an address written by hand.
const onAddress = () => show(addressed())

const addressOf = (anchor: string) => (anchor ? `#${anchor}` : location.pathname)

export function goTo(anchor: string) {
  if (!atHome()) return location.assign(anchor ? `/#${anchor}` : '/')
  if (location.hash.slice(1) !== anchor) history.pushState(null, '', addressOf(anchor))
  show(viewOf(anchor), true)
}

// Choosing a style on a cover opens the leaf again. It adds nothing to the history and leaves the focus on the strip.
export function leaveCover() {
  const { name } = current()
  if (name !== 'start' && name !== 'back') return
  history.replaceState(null, '', addressOf(lastAnchor))
  show(viewOf(lastAnchor), false, false)
}

function remember({ name, anchor }: View) {
  if (name === 'home' || name === 'part') lastAnchor = anchor
}

const scroller = () => document.querySelector<HTMLElement>('[data-scroller]')

function show(next: View, pressed = false, focus = true) {
  const was = current()
  const same = was.name === next.name && was.anchor === next.anchor
  if (same && !pressed) return
  const box = scroller()
  if (was.name === 'home' && box) homeTop = box.scrollTop
  closeLayer()

  view = next
  remember(next)
  const { dataset } = document.documentElement
  if (next.name === 'home') {
    delete dataset.view
    delete dataset.anchor
  } else {
    dataset.view = next.name
    dataset.anchor = next.anchor
  }
  listeners.forEach((listener) => listener())

  const target = next.anchor ? document.getElementById(next.anchor) : null
  if (box) {
    box.scrollTop = next.name === 'home' && !same ? homeTop : 0
    // Two sections share the back cover.
    if (next.name === 'back') target?.scrollIntoView({ block: 'start' })
  }
  if (focus) moveFocus(target?.querySelector<HTMLElement>('[data-view-title]') ?? box)
}

// The menus, lists and dialogs of the parts close by themselves with Escape; a view that goes away takes them along.
function closeLayer() {
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
}
