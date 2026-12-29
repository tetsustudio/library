import { strict as assert } from 'node:assert'
import { existsSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { stripTable, stripsCss } from '../scripts/strips.mjs'
import { ALL_STYLES } from '../src/lib/styles.ts'

const table = stripTable()
const frame = readFileSync('src/app/frame.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')

function luminance(hex) {
  assert.match(hex, /^#([0-9a-f]{3}|[0-9a-f]{6})$/i)
  const full = hex.length === 4 ? hex.replace(/[^#]/g, '$&$&') : hex
  const [r, g, b] = [1, 3, 5]
    .map((at) => Number.parseInt(full.slice(at, at + 2), 16) / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
function contrast(a, b) {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y)
  return (high + 0.05) / (low + 0.05)
}

test('strips.css is what the tokens package says today: if not, run `npm run strips`', () => {
  assert.deepEqual(
    table.map((row) => row.id),
    ALL_STYLES,
  )
  assert.equal(readFileSync('src/app/strips.css', 'utf8'), stripsCss(table))
})

test('every strip has its heading font as a local file', () => {
  for (const { id, heading } of table) {
    const file = `src/app/fonts/strips/${heading[0].toLowerCase().replaceAll(' ', '-')}.woff2`
    assert.ok(existsSync(file), `${id}: ${file}`)
  }
})

test('the name of each strip is readable on its ground, in light and dark, plain and inverted', () => {
  for (const row of table)
    for (const mode of ['light', 'dark']) {
      const { ground, ink } = row[mode]
      const ratio = contrast(ground, ink)
      assert.ok(ratio >= 4.5, `${row.id} ${mode}: ${ratio.toFixed(2)}`)
    }
})

test('the text of the frame is readable on its paper, in light and dark', () => {
  const tokens = (selector) => {
    const body = frame.slice(frame.indexOf(`${selector} {`)).split('}')[0]
    return Object.fromEntries([...body.matchAll(/--site-([\w-]+): (#\w+);/g)].map(([, name, value]) => [name, value]))
  }
  for (const selector of [':root', ':root.dark']) {
    const { paper, ink, 'ink-2': second } = tokens(selector)
    assert.ok(contrast(paper, ink) >= 4.5, `${selector} ink`)
    assert.ok(contrast(paper, second) >= 4.5, `${selector} second ink`)
  }
})

// recto, consola and escritorio make the root smaller, and with it every rem. The frame undoes it.
test('--site-rem undoes the root size of the three styles that change it', () => {
  const roots = Object.fromEntries(table.filter((row) => row.root !== 1).map((row) => [row.id, row.root]))
  assert.deepEqual(roots, { consola: 0.875, escritorio: 0.875, recto: 0.9375 })
  const css = stripsCss(table)
  for (const [id, root] of Object.entries(roots))
    assert.ok(css.includes(`html[data-style='${id}'] {\n  --site-rem: calc(1rem / ${root});\n}`), id)
})

test('no text of the frame has a fixed size: it follows the size the reader chose', () => {
  const sizes = [...frame.matchAll(/font-size: ([^;]+);/g)].map(([, value]) => value)
  assert.ok(sizes.length > 10)
  for (const size of sizes) assert.ok(size.includes('var(--site-rem)') && !/\dpx|\drem/.test(size), size)
  assert.doesNotMatch(frame, /[\s;{]font: /)
})
