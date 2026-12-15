import { strict as assert } from 'node:assert'
import { readFileSync, readdirSync } from 'node:fs'
import { test } from 'node:test'

const BASE = 'https://library.tetsustudio.com/r/'
const items = readdirSync('public/r').filter((f) => f.endsWith('.json') && f !== 'registry.json')

test('registry ships the 16 basics, the theme and the app-shell block', () => {
  const names = items.map((f) => f.replace('.json', '')).sort()
  assert.equal(names.length, 18)
  for (const n of ['button', 'dialog', 'select', 'table', 'toast', 'tetsu-theme', 'app-shell']) assert.ok(names.includes(n), n)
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

test('registry sources never import app code beyond sibling ui', () => {
  for (const f of readdirSync('registry/ui')) {
    const src = readFileSync(`registry/ui/${f}`, 'utf8')
    for (const [, spec] of src.matchAll(/from '(@\/[^']+)'/g)) {
      assert.match(spec, /^@\/components\/ui\//, `${f}: ${spec}`)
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
