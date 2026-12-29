import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import vm from 'node:vm'
import { OTHER_NAMES, PARTS, USES, findParts, viewOf, viewScript } from '../src/lib/parts.ts'

// What the script before paint leaves on <html>.
function mark(hash) {
  const dataset = {}
  vm.runInNewContext(viewScript, { location: { hash }, document: { documentElement: { dataset } } })
  return dataset
}

const { items } = JSON.parse(readFileSync('registry.json', 'utf8'))
const names = (query) => findParts(query)?.map((match) => match.name)

test('the groups name each component of the registry once, in the order of the page', () => {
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

test('each component says what it is for, and only components have other names', () => {
  assert.deepEqual(Object.keys(USES).toSorted(), PARTS.toSorted())
  for (const name of Object.keys(OTHER_NAMES)) assert.ok(PARTS.includes(name), name)
  const all = [...PARTS, ...Object.values(OTHER_NAMES).flat()]
  assert.equal(new Set(all).size, all.length, 'no name stands for two components')
})

test('every name and every other name finds its component first, written in any way', () => {
  for (const name of PARTS) {
    assert.deepEqual(findParts(name)[0], { name, rank: 0 })
    assert.equal(names(` ${name.replaceAll('-', ' ').toUpperCase()} `)[0], name)
    for (const also of OTHER_NAMES[name] ?? []) assert.deepEqual(findParts(also)[0], { name, also, rank: 1 })
  }
})

test('the order is exact name, exact other name, start of a word, any part, and then the order of the page', () => {
  // `toggle` is another name of switch, `dropdown` of select, and both start the name of another component.
  assert.deepEqual(names('toggle'), ['switch', 'toggle-group'])
  assert.deepEqual(names('dropdown'), ['select', 'dropdown-menu'])
  assert.deepEqual(names('input'), ['input', 'input-group', 'date-picker'])
  // "tick box" and "progress bar" have the word; combobox and snackbar only end like it.
  assert.deepEqual(names('box'), ['checkbox', 'combobox'])
  assert.deepEqual(names('bar'), ['progress', 'toast'])
  assert.deepEqual(names('tab'), ['tabs', 'table'])
  assert.deepEqual(names('modal'), ['dialog'])
  assert.deepEqual(names('accordion'), [])
  assert.deepEqual([findParts(''), findParts('  '), findParts('-')], [null, null, null])
})

test('the line under each part says what the registry installs with it', () => {
  const html = readFileSync('.next/server/app/index.html', 'utf8').replaceAll('<!-- -->', '')
  const said = Object.fromEntries(
    [...html.matchAll(/<section id="([^"]+)"[\s\S]*?<\/section>/g)].map(([section, name]) => [
      name,
      section.match(/<p class="needs">needs ([^<]+)<\/p>/)?.[1].split(', ') ?? [],
    ]),
  )
  for (const { name, type, registryDependencies = [] } of items) {
    if (type !== 'registry:ui') continue
    assert.deepEqual(
      said[name].map((other) => `https://library.tetsustudio.com/r/${other}.json`),
      registryDependencies,
      name,
    )
  }
})
