import { strict as assert } from 'node:assert'
import { existsSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { test } from 'node:test'
import vm from 'node:vm'
import { ALL_STYLES, MODE_KEY, STYLE_KEY, bootScript, fontsHref, readSaved, save, themeHref } from '../src/lib/styles.ts'

const stylesCss = readFileSync(createRequire(import.meta.url).resolve('@tetsustudio/tokens/styles.css'), 'utf8')

// What a browser does with storage blocked: even reading the property throws.
const blocked = {
  get localStorage() {
    throw new DOMException('Access is denied for this document.', 'SecurityError')
  },
}

// Runs the script of the page head in a fake page and returns what it left there.
function boot(saved, storage = { localStorage: { getItem: (key) => saved[key] ?? null } }) {
  const root = { dataset: { style: 'tetsu' }, dark: true, classList: { toggle: (_, on) => (root.dark = on) } }
  const links = []
  const document = {
    documentElement: root,
    createElement: () => ({}),
    head: { appendChild: (link) => links.push(link) },
  }
  vm.runInNewContext(bootScript, Object.defineProperties({ document }, Object.getOwnPropertyDescriptors(storage)))
  return { style: root.dataset.style, dark: root.dark, links: links.map((link) => link.href) }
}

test('no style asks for a theme file that does not exist, before paint or when picked', () => {
  for (const id of ALL_STYLES) {
    const file = existsSync(`public/themes/${id}.css`)
    const expected = file ? `/themes/${id}.css` : null
    assert.equal(themeHref(id), expected, id)
    const page = boot({ [STYLE_KEY]: id })
    assert.equal(page.style, id)
    assert.deepEqual(page.links, file ? [expected] : [], id)
  }
})

// { family: weights } of a Google Fonts address. A weight is a number or a [from, to] range.
function requested(href) {
  return new Map(
    new URL(href).searchParams.getAll('family').map((entry) => {
      const [family, spec] = entry.split(':')
      if (!spec) return [family, [[400, 400]]]
      const [axes, values] = spec.split('@')
      const at = axes.split(',').indexOf('wght')
      return [family, values.split(';').map((v) => v.split(',')[at].split('..').map(Number)).map(([a, b]) => [a, b ?? a])]
    }),
  )
}
const has = (weights, from, to = from) => weights.some(([a, b]) => a <= to && b >= from)

test('the site loads every font that a style names and no stylesheet imports, in the weights it uses', () => {
  let checked = 0
  for (const id of ALL_STYLES) {
    const theme = themeHref(id) ? readFileSync(`public${themeHref(id)}`, 'utf8') : ''
    if (theme.includes('@import')) {
      assert.equal(fontsHref(id), null, `${id} imports its own fonts`)
      continue
    }
    const css = theme + stylesCss
    const fonts = fontsHref(id) ? requested(fontsHref(id)) : new Map()
    const first = (name) =>
      new RegExp(`html\\[data-style='${id}'\\] \\{[^}]*--font-${name}: ([^,;]+)`).exec(css)?.[1].replaceAll("'", '')
    // A var() is one of the families that the layout loads whole through next/font.
    const own = (name) => (first(name)?.startsWith('var(') ? undefined : first(name))

    for (const name of ['sans', 'heading', 'mono']) if (own(name)) assert.ok(fonts.has(own(name)), `${id}: ${own(name)}`)
    // Text uses 400, 500 and 600. Where 600 is missing the browser takes the next heavier one.
    if (own('sans')) {
      assert.ok(has(fonts.get(own('sans')), 400), `${id}: text 400`)
      assert.ok(has(fonts.get(own('sans')), 600, 700), `${id}: text 600`)
    }
    const heading = new RegExp(`html\\[data-style='${id}'\\] :is\\(h1, h2(?:, h3)?\\) \\{[^}]*font-weight: (\\d+)`).exec(css)?.[1]
    if (own('heading') && heading) assert.ok(has(fonts.get(own('heading')), Number(heading)), `${id}: headings ${heading}`)
    checked++
  }
  assert.equal(checked, ALL_STYLES.filter((id) => fontsHref(id)).length + 1, 'consola is the only one covered by the layout')
})

test('with storage blocked the page opens in the default style with its theme file', () => {
  assert.deepEqual(boot({}, blocked), boot({}))
  assert.deepEqual(boot({}).links, ['/themes/tetsu.css'])
})

test('with storage blocked, reading and saving a choice does not fail', (t) => {
  const real = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  t.after(() => (real ? Object.defineProperty(globalThis, 'localStorage', real) : delete globalThis.localStorage))

  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    ...Object.getOwnPropertyDescriptor(blocked, 'localStorage'),
  })
  save(MODE_KEY, 'light')
  assert.equal(readSaved(MODE_KEY, 'dark'), 'dark')

  const kept = new Map()
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: (key) => kept.get(key) ?? null, setItem: (key, value) => kept.set(key, value) },
  })
  save(MODE_KEY, 'light')
  assert.equal(readSaved(MODE_KEY, 'dark'), 'light')
})
