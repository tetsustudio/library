import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import vm from 'node:vm'
import { PARTS, viewOf, viewScript } from '../src/lib/parts.ts'

// What the script before paint leaves on <html>.
function mark(hash) {
  const dataset = {}
  vm.runInNewContext(viewScript, { location: { hash }, document: { documentElement: { dataset } } })
  return dataset
}

test('the groups name each component of the registry once, in the order of the page', () => {
  const { items } = JSON.parse(readFileSync('registry.json', 'utf8'))
  const components = items.filter((item) => item.type === 'registry:ui').map((item) => item.name)
  assert.deepEqual(PARTS.toSorted(), components.toSorted())
  const html = readFileSync('.next/server/app/index.html', 'utf8')
  const demos = [...html.matchAll(/<section id="([^"]+)"/g)].map(([, name]) => name)
  assert.deepEqual(demos, PARTS)
})

test('the address says the view, and the script before paint agrees', () => {
  const cases = { '#start': 'start', '#app-shell': 'back', '#packages': 'back' }
  for (const part of PARTS) cases[`#${part}`] = 'part'
  for (const [hash, name] of Object.entries(cases)) {
    const anchor = hash.slice(1)
    assert.deepEqual([viewOf(hash).name, viewOf(hash).anchor], [name, anchor])
    assert.match(viewOf(hash).title, / · Tetsu library$/)
    assert.deepEqual(mark(hash), { view: name, anchor })
  }
})

test('without an anchor, or with one that names nothing, it is the home', () => {
  for (const hash of ['', '#', '#nothing', '#constructor', '#__proto__', '#Button']) {
    assert.deepEqual([viewOf(hash).name, viewOf(hash).anchor], ['home', ''], hash)
    assert.deepEqual(mark(hash), {}, hash)
  }
})
