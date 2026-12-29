import { useSyncExternalStore } from 'react'
import { ALL_STYLES, DEFAULT_STYLE, MODE_KEY, STYLE_KEY, fontsHref, save, themeHref, themeLinkId } from '@/lib/styles'

// The style and the mode of the page, shared by every control that changes them. The <html> element is
// the source: the script before paint writes the saved choice there, and the first read takes it.
export interface StyleState {
  // What the reader pressed. The strips follow it at once.
  chosen: string
  // What the page wears. It waits for the theme file of `chosen`, so no part is seen half dressed.
  shown: string
  // The one that `shown` replaced.
  before: string
  dark: boolean
}

const SERVER: StyleState = { chosen: DEFAULT_STYLE, shown: DEFAULT_STYLE, before: DEFAULT_STYLE, dark: false }
let state: StyleState | undefined
const listeners = new Set<() => void>()

function current() {
  if (!state) {
    const { dataset, classList } = document.documentElement
    const style = dataset.style ?? DEFAULT_STYLE
    state = { chosen: style, shown: style, before: style, dark: classList.contains('dark') }
    loadFonts(style)
  }
  return state
}

function set(next: Partial<StyleState>) {
  state = { ...current(), ...next }
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const useStyle = () => useSyncExternalStore(subscribe, current, () => SERVER)

export function chooseStyle(style: string) {
  if (style === current().chosen) return
  save(STYLE_KEY, style)
  set({ chosen: style })
  loadFonts(style)
  loadTheme(style, () => state?.chosen === style && wear(style))
}

export function toggleMode() {
  const dark = !current().dark
  save(MODE_KEY, dark ? 'dark' : 'light')
  document.documentElement.classList.toggle('dark', dark)
  set({ dark })
}

export const isAfter = (style: string, other: string) => ALL_STYLES.indexOf(style) > ALL_STYLES.indexOf(other)

function wear(style: string) {
  const { shown } = current()
  if (style === shown) return
  const release = holdPlace()
  document.documentElement.dataset.style = style
  set({ shown: style, before: shown })
  release()
}

// A style makes the parts taller or shorter. The first one in view keeps its place in the list.
function holdPlace() {
  const box = document.querySelector<HTMLElement>('[data-scroller]')
  const nodes = [...(box?.children ?? [])] as HTMLElement[]
  const first = nodes.find((node) => node.offsetHeight > 0 && node.offsetTop + node.offsetHeight > box!.scrollTop)
  if (!box || !first) return () => {}
  const top = first.offsetTop - box.scrollTop
  const height = first.offsetHeight
  return () => {
    box.scrollTop = first.offsetTop - (top < 0 ? (top * first.offsetHeight) / height : top)
  }
}

function addStylesheet(id: string, href: string) {
  const link = document.createElement('link')
  link.id = id
  link.rel = 'stylesheet'
  link.href = href
  document.head.appendChild(link)
  return link
}

function loadFonts(style: string) {
  const href = fontsHref(style)
  const id = `font-${style}`
  if (href && !document.getElementById(id)) addStylesheet(id, href)
}

// The files stay in the page: each one only speaks of its own style. A file that is slow or does not
// arrive must not leave the reader waiting, and the style then shows its built-in tokens.
const PATIENCE = 1500
const arrived = new Set<string>()

function loadTheme(style: string, done: () => void) {
  const href = themeHref(style)
  const id = themeLinkId(style)
  const link = document.getElementById(id) as HTMLLinkElement | null
  if (!href || arrived.has(style) || link?.sheet) return done()
  const timer = setTimeout(done, PATIENCE)
  const finish = () => {
    clearTimeout(timer)
    arrived.add(style)
    done()
  }
  const pending = link ?? addStylesheet(id, href)
  pending.addEventListener('load', finish, { once: true })
  pending.addEventListener('error', finish, { once: true })
}
