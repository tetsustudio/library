import { strict as assert } from 'node:assert'
import { existsSync } from 'node:fs'
import { test } from 'node:test'
import vm from 'node:vm'
import { ALL_STYLES, STYLE_KEY, bootScript, themeHref } from '../src/lib/styles.ts'

// Runs the script of the page head in a fake page and returns what it left there.
function boot(saved) {
  const root = { dataset: { style: 'tetsu' }, dark: true, classList: { toggle: (_, on) => (root.dark = on) } }
  const links = []
  const localStorage = { getItem: (key) => saved[key] ?? null }
  const document = {
    documentElement: root,
    createElement: () => ({}),
    head: { appendChild: (link) => links.push(link) },
  }
  vm.runInNewContext(bootScript, { document, localStorage })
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
