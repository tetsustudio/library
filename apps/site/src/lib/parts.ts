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

// What each one is for, in a few words.
export const USES: Record<string, string> = {
  button: 'Do something',
  'dropdown-menu': 'Offer a few actions',
  command: 'Run a command by typing',
  label: 'Name a field',
  input: 'Write one line',
  'input-group': 'Add an icon to a field',
  textarea: 'Write several lines',
  'number-field': 'Set a quantity',
  checkbox: 'Mark any number of things',
  switch: 'Turn something on or off',
  'labeled-switch': 'Say the state in words',
  'radio-group': 'Choose one, all in sight',
  'toggle-group': 'Mark several in a row',
  select: 'Choose one from a list',
  combobox: 'Find one in a long list',
  calendar: 'Choose a day',
  'date-picker': 'Type or choose a date',
  dialog: 'Ask before going on',
  drawer: 'Open a sheet from below',
  popover: 'Show a detail in place',
  tooltip: 'Name an icon on hover',
  tabs: 'Change view',
  pagination: 'Change page',
  table: 'Compare rows',
  progress: 'Show how much is done',
  meter: 'Show a level',
  skeleton: 'Hold the place while loading',
  'skeleton-text': 'Hold the place of a paragraph',
  toast: 'Say what just happened',
}

// What people call them elsewhere. `tabs` has no other name.
export const OTHER_NAMES: Record<string, string[]> = {
  button: ['CTA'],
  'dropdown-menu': ['menu', 'context menu'],
  command: ['command palette'],
  label: ['field name'],
  input: ['text field'],
  'input-group': ['search field', 'addon'],
  textarea: ['multiline field'],
  'number-field': ['stepper', 'spinbutton'],
  checkbox: ['tick box'],
  switch: ['toggle'],
  'labeled-switch': ['status switch'],
  'radio-group': ['radio buttons'],
  'toggle-group': ['segmented control'],
  select: ['picker', 'dropdown'],
  combobox: ['autocomplete', 'searchable select'],
  calendar: ['month view'],
  'date-picker': ['date field', 'date input'],
  dialog: ['modal'],
  drawer: ['bottom sheet'],
  popover: ['floating panel'],
  tooltip: ['hint'],
  pagination: ['pager'],
  table: ['data table'],
  progress: ['progress bar'],
  meter: ['gauge'],
  skeleton: ['placeholder'],
  'skeleton-text': ['text placeholder'],
  toast: ['notification', 'snackbar'],
}

export interface Match {
  name: string
  // The other name that answered, when it was not its own.
  also?: string
}

// Capitals do not matter, and neither does a hyphen or a space: "Date picker" is date-picker.
const plain = (text: string) => text.toLowerCase().replace(/[\s-]+/g, ' ').trim()

// The parts that answer to a name, the best one first: exact name, exact other name, start of a word, any part.
// Ties keep the order of the page. Null when nothing was asked.
export function findParts(query: string): Match[] | null {
  const asked = plain(query)
  if (!asked) return null
  const rank = (text: string, exact: number) => {
    if (text === asked) return exact
    if (` ${text}`.includes(` ${asked}`)) return 2
    return text.includes(asked) ? 3 : Infinity
  }
  return PARTS.map((name) => {
    let best: Match & { rank: number } = { name, rank: rank(plain(name), 0) }
    for (const also of OTHER_NAMES[name] ?? []) {
      const other = rank(plain(also), 1)
      if (other < best.rank) best = { name, also, rank: other }
    }
    return best
  })
    .filter((match) => match.rank < Infinity)
    .sort((a, b) => a.rank - b.rank)
}

// The address decides what the open leaf shows: `/` all the parts, `/#calendar` one part, and the covers.
export type ViewName = 'home' | 'part' | 'start' | 'back' | 'lost'
export interface View {
  name: ViewName
  // What follows the # in the address; empty on the home.
  anchor: string
  title: string
}

const SITE = 'Tetsu library'
export const HOME: View = { name: 'home', anchor: '', title: SITE }
// An address that does not exist, whatever follows its #.
export const LOST: View = { name: 'lost', anchor: '', title: `Not found · ${SITE}` }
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
export const lostScript = `document.documentElement.dataset.view = '${LOST.name}'`
