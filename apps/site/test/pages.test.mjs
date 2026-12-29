import { strict as assert } from 'node:assert'
import { readFileSync, readdirSync } from 'node:fs'
import { test } from 'node:test'
import { PARTS } from '../src/lib/parts.ts'
import { ALL_STYLES } from '../src/lib/styles.ts'

// The pages as the last `npm run build` wrote them, like public/r in registry.test.mjs.
const page = (name) =>
  readFileSync(`.next/server/app/${name}.html`, 'utf8')
    .replaceAll('<!-- -->', '')
    .replace(/<script\b[\s\S]*?<\/script>/g, '')

test('every count of styles, in the text and in the description, is the real one', () => {
  const counts = [page('index'), page('app-shell')].flatMap((html) => html.match(/\d+(?= styles)/g) ?? [])
  assert.ok(counts.length >= 3)
  assert.deepEqual([...new Set(counts)], [String(ALL_STYLES.length)])
})

test('the shell demo does not promise that a style sets the shell', () => {
  const html = page('app-shell')
  assert.doesNotMatch(html, /declare a shell|set it too/)
  assert.match(html, /pick a style: the structure stays the one you chose\./)
})

test('the shell demo is titled with the name of the open entry, not its path', () => {
  assert.match(page('app-shell'), /<h1[^>]*>Home<\/h1>/)
})

test('every page declares an empty icon, so the browser does not ask for /favicon.ico', () => {
  for (const name of ['index', 'app-shell', '_not-found']) assert.match(page(name), /<link rel="icon" href="data:,"\/>/, name)
})

test('there is a demo for each component of the registry, and for nothing else', () => {
  const { items } = JSON.parse(readFileSync('registry.json', 'utf8'))
  const components = items.filter((item) => item.type === 'registry:ui').map((item) => item.name)
  const demos = [...page('index').matchAll(/<section id="([^"]+)"/g)].map(([, name]) => name)
  assert.ok(components.length > 0)
  assert.deepEqual(demos.toSorted(), components.toSorted())
})

test('every published package is listed with its install command, and nothing else', () => {
  const published = readdirSync('../../packages')
    .map((dir) => JSON.parse(readFileSync(`../../packages/${dir}/package.json`, 'utf8')))
    .filter((pkg) => !pkg.private)
    .map((pkg) => pkg.name)
  const listed = [...page('index').matchAll(/<code[^>]*>npm install ([^<]+)<\/code>/g)].map(([, name]) => name)
  assert.ok(published.length > 0)
  assert.deepEqual(listed.toSorted(), published.toSorted())
})

test('an address that does not exist has the site around it: the strips, the names and the covers', () => {
  const html = page('_not-found')
  assert.match(html, /<title>Not found · Tetsu library<\/title>/)
  assert.match(html, /There is no page here\./)
  assert.equal(html.match(/role="radio"/g)?.length, ALL_STYLES.length)
  for (const anchor of [...PARTS, 'start', 'app-shell', 'packages']) assert.ok(html.includes(`href="/#${anchor}"`), anchor)
})
