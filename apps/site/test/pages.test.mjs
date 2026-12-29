import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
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
