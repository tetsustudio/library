import { strict as assert } from 'node:assert'
import { readFileSync, readdirSync } from 'node:fs'
import { test } from 'node:test'

const BASE = 'https://library.tetsustudio.com/r/'
const items = readdirSync('public/r').filter((f) => f.endsWith('.json') && f !== 'registry.json')

test('registry ships the 29 basics, field-trigger, the theme and the app-shell block', () => {
  const names = items.map((f) => f.replace('.json', '')).sort()
  assert.equal(names.length, 32)
  for (const n of ['button', 'dialog', 'select', 'table', 'toast', 'tooltip', 'tetsu-theme', 'app-shell']) assert.ok(names.includes(n), n)
  for (const n of ['combobox', 'date-picker', 'labeled-switch', 'skeleton-text', 'field-trigger']) assert.ok(names.includes(n), n)
  for (const n of ['checkbox', 'toggle-group', 'radio-group', 'tabs', 'progress', 'meter', 'number-field', 'drawer']) assert.ok(names.includes(n), n)
})

test('field-trigger is a lib item installed at lib/field-trigger.ts', () => {
  const item = JSON.parse(readFileSync('public/r/field-trigger.json', 'utf8'))
  assert.equal(item.type, 'registry:lib')
  assert.equal(item.files[0].target, 'lib/field-trigger.ts')
  assert.match(item.files[0].content, /export const fieldTriggerClass/)
})

test('combobox and date-picker share the field trigger and declare their siblings', () => {
  const combobox = JSON.parse(readFileSync('public/r/combobox.json', 'utf8'))
  assert.ok(combobox.registryDependencies.includes(`${BASE}field-trigger.json`))
  const picker = JSON.parse(readFileSync('public/r/date-picker.json', 'utf8'))
  for (const dep of ['field-trigger', 'calendar']) assert.ok(picker.registryDependencies.includes(`${BASE}${dep}.json`), dep)
  const labeled = JSON.parse(readFileSync('public/r/labeled-switch.json', 'utf8'))
  assert.ok(labeled.registryDependencies.includes(`${BASE}switch.json`))
})

test('the composed items speak English by default and take their labels as props', () => {
  for (const f of ['combobox', 'date-picker', 'labeled-switch', 'skeleton-text']) {
    const src = readFileSync(`registry/ui/${f}.tsx`, 'utf8')
    assert.ok(!/Seleccionar|Sin resultados|Limpiar|Abrir calendario|Mes anterior/.test(src), `${f} has Spanish copy`)
  }
  assert.match(readFileSync('registry/ui/date-picker.tsx', 'utf8'), /locale\?: string/)
})

test('app-shell supports collapsible groups, a sidebar footer and a controlled sidebar', () => {
  const nav = readFileSync('registry/blocks/app-shell/nav.tsx', 'utf8')
  assert.match(nav, /collapsible\?: boolean/)
  const shell = readFileSync('registry/blocks/app-shell/app-shell.tsx', 'utf8')
  for (const prop of ['defaultShell', 'sidebarFooter', 'sidebarOpen', 'onSidebarOpenChange', 'sectionsStorageKey']) {
    assert.match(shell, new RegExp(`${prop}\\??:`), prop)
  }
  assert.match(shell, /@ui-sdk\/react\/collapsible/)
})

test('every ui item embeds its source and only pinned npm deps', () => {
  for (const f of items) {
    const item = JSON.parse(readFileSync(`public/r/${f}`, 'utf8'))
    if (item.type !== 'registry:ui') continue
    assert.ok(item.files[0].content.length > 100, `${f} content`)
    for (const d of item.dependencies ?? []) assert.match(d, /@[\^\d]/, `${f} pins ${d}`)
  }
})

test('sibling dependencies point at items that exist', () => {
  for (const f of items) {
    const item = JSON.parse(readFileSync(`public/r/${f}`, 'utf8'))
    for (const dep of item.registryDependencies ?? []) {
      assert.ok(dep.startsWith(BASE), dep)
      assert.ok(items.includes(dep.slice(BASE.length)), `${f} -> ${dep}`)
    }
  }
})

test('registry sources never import app code beyond sibling ui and registry libs', () => {
  for (const f of readdirSync('registry/ui')) {
    const src = readFileSync(`registry/ui/${f}`, 'utf8')
    for (const [, spec] of src.matchAll(/from '(@\/[^']+)'/g)) {
      assert.match(spec, /^@\/(components\/ui|lib)\//, `${f}: ${spec}`)
    }
  }
})

test('app-shell is a block with its files, pinned deps and only ui siblings', () => {
  const item = JSON.parse(readFileSync('public/r/app-shell.json', 'utf8'))
  assert.equal(item.type, 'registry:block')
  const targets = item.files.map((f) => f.target)
  for (const t of ['components/app-shell/app-shell.tsx', 'components/app-shell/use-shell.ts']) {
    assert.ok(targets.includes(t), t)
  }
  for (const f of item.files) assert.ok(f.content.length > 100, `${f.path} content`)
  assert.equal(item.files.find((f) => f.target.endsWith('use-shell.ts')).type, 'registry:hook')
  for (const ui of ['button', 'dropdown-menu']) {
    assert.ok(item.registryDependencies.includes(`${BASE}${ui}.json`), ui)
  }
  assert.ok(item.dependencies.some((d) => d.startsWith('@tetsustudio/tokens@')))
  assert.ok(item.dependencies.some((d) => d.startsWith('lucide-react@')))
  for (const d of item.dependencies) assert.match(d, /@[\^\d]/, `pins ${d}`)
})

test('app-shell sources stay decoupled from the app and build classes literally', () => {
  for (const f of readdirSync('registry/blocks/app-shell')) {
    const src = readFileSync(`registry/blocks/app-shell/${f}`, 'utf8')
    for (const [, spec] of src.matchAll(/from '([^']+)'/g)) {
      assert.ok(!/^next(\/|$)/.test(spec), `${f}: ${spec}`)
      if (spec.startsWith('@/')) assert.match(spec, /^@\/components\/ui\//, `${f}: ${spec}`)
    }
    assert.ok(!/\[var\(--[^\]]*\$\{/.test(src), `${f}: interpolated arbitrary class`)
  }
})

test('app-shell: popups opened from the topnav header keep the page colors', () => {
  const shell = readFileSync('registry/blocks/app-shell/app-shell.tsx', 'utf8')
  const topnav = shell.match(/topnav:\s*\n?\s*'([^']+)'/g).at(-1)
  // The band redefines --foreground; popups ([popover], top layer, rendered in place) get the page's back.
  assert.match(topnav, /\[&_\[popover\]\]:\[--foreground:var\(--base-fg\)\]/)
  assert.match(topnav, /\[&_\[popover\]\]:\[--muted-foreground:var\(--base-muted-fg\)\]/)
  assert.match(shell, /\[--base-fg:var\(--foreground\)\] \[--base-muted-fg:var\(--muted-foreground\)\]/)
})

test('tooltip wraps the ui-sdk tooltip and styles its content', () => {
  const item = JSON.parse(readFileSync('public/r/tooltip.json', 'utf8'))
  assert.equal(item.type, 'registry:ui')
  assert.ok(item.dependencies.some((d) => d.startsWith('@ui-sdk/react@')))
  const code = item.files[0].content
  for (const part of ['Tooltip', 'TooltipTrigger', 'TooltipContent']) assert.match(code, new RegExp(`export \\{[^}]*\\b${part}\\b`), part)
  assert.match(code, /from '@ui-sdk\/react\/tooltip'/)
})
