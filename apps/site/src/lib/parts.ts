// The 29 components in the order of the site, in the six groups that say what each one is for.
export const GROUPS = {
  Press: ['button', 'dropdown-menu', 'command'],
  Write: ['label', 'input', 'input-group', 'textarea', 'number-field'],
  Choose: [
    'checkbox',
    'switch',
    'labeled-switch',
    'radio-group',
    'toggle-group',
    'select',
    'combobox',
    'calendar',
    'date-picker',
  ],
  Open: ['dialog', 'drawer', 'popover', 'tooltip'],
  Move: ['tabs', 'pagination'],
  Read: ['table', 'progress', 'meter', 'skeleton', 'skeleton-text', 'toast'],
}
export const PARTS = Object.values(GROUPS).flat()

// The address decides what the open leaf shows: `/` all the parts, `/#calendar` one part, and the covers.
export type ViewName = 'home' | 'part' | 'start' | 'back'
export interface View {
  name: ViewName
  // What follows the # in the address; empty on the home.
  anchor: string
  title: string
}

const SITE = 'Tetsu library'
export const HOME: View = { name: 'home', anchor: '', title: SITE }
const COVERS: Record<string, View> = {
  start: { name: 'start', anchor: 'start', title: `Start · ${SITE}` },
  'app-shell': { name: 'back', anchor: 'app-shell', title: `App shell · ${SITE}` },
  packages: { name: 'back', anchor: 'packages', title: `Packages · ${SITE}` },
}

export function viewOf(hash: string): View {
  const anchor = hash.replace(/^#/, '')
  if (PARTS.includes(anchor)) return { name: 'part', anchor, title: `${anchor} · ${SITE}` }
  return Object.hasOwn(COVERS, anchor) ? COVERS[anchor] : HOME
}

// Runs before paint: the server never sees what follows the #, and the home must not flash.
export const viewScript = `(() => {
  const anchor = location.hash.slice(1)
  const view = ${JSON.stringify(PARTS)}.includes(anchor)
    ? 'part'
    : new Map(${JSON.stringify(Object.values(COVERS).map((c) => [c.anchor, c.name]))}).get(anchor)
  if (view) Object.assign(document.documentElement.dataset, { view, anchor })
})()`
