// The site as `npm run build` left it, on its own port, and one Chrome. Used by the browser checks,
// which are run by hand: `npm run build && npm run test:browser` (PORT and CHROME change the defaults).
import { strict as assert } from 'node:assert'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { createRequire } from 'node:module'
import { createServer } from 'node:net'
import { chromium } from 'playwright-core'

const PORT = Number(process.env.PORT ?? 3600)
export const BASE = `http://127.0.0.1:${PORT}`

// An answer from someone else's server would make every check meaningless.
async function assertFree() {
  const probe = createServer().listen(PORT, '127.0.0.1')
  await once(probe, 'listening')
  probe.close()
  await once(probe, 'close')
}

export async function openSite() {
  await assertFree()
  const next = createRequire(import.meta.url).resolve('next/dist/bin/next')
  const server = spawn(process.execPath, [next, 'start', '-H', '127.0.0.1', '-p', String(PORT)], { stdio: 'ignore' })
  const exited = once(server, 'exit')
  const stop = async () => {
    server.kill()
    await exited
  }
  try {
    const limit = Date.now() + 30_000
    while (!(await fetch(BASE).then((r) => r.ok, () => false))) {
      if (server.exitCode !== null || Date.now() > limit) throw new Error('The site did not start. Is it built?')
      await new Promise((r) => setTimeout(r, 200))
    }
    const browser = await chromium.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome' })
    return {
      browser,
      close: async () => {
        await browser.close()
        await stop()
      },
    }
  } catch (error) {
    await stop()
    throw error
  }
}

// A page at that size, a phone if it is narrow, which fails its test on any error in the console. `missing` is for
// an address that does not exist: the browser writes its 404 there, and only that one is expected.
export async function openPage(t, site, { size: [width, height] = [1440, 900], path = '/', missing, init, ...options } = {}) {
  const phone = width < 480
  const context = await site.browser.newContext({
    viewport: { width, height },
    isMobile: phone,
    hasTouch: phone,
    reducedMotion: 'reduce',
    ...options,
  })
  context.setDefaultTimeout(5000)
  // The Google fonts of a style are not what these checks look at, and asking for 23 of them is slow.
  await context.route(/fonts\.(googleapis|gstatic)\.com/, (route) => route.fulfill({ contentType: 'text/css', body: '' }))
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (error) => errors.push(String(error)))
  page.on('console', (message) => {
    if (message.type() !== 'error' || (missing && message.location().url === BASE + path)) return
    errors.push(message.text())
  })
  t.after(async () => {
    await context.close()
    assert.deepEqual(errors, [])
  })
  if (init) await page.addInitScript(init)
  await page.goto(BASE + path, { waitUntil: 'networkidle' })
  return page
}

export const strip = (page, id) => page.getByRole('radio', { name: id, exact: true })
export const worn = (page, id) => page.waitForFunction((id) => document.documentElement.dataset.style === id, id)
export const focused = (page) => page.evaluate(() => (document.activeElement === document.body ? 'BODY' : document.activeElement.textContent))
export const sideways = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
// Until it stops: a drawer comes from under the window, and the first frame of a toast is above it.
export const settled = (locator) =>
  locator.evaluate(async (node) => {
    const place = () => JSON.stringify(node.getBoundingClientRect())
    for (let last, now = place(); now !== last; now = place()) {
      last = now
      await new Promise((done) => setTimeout(done, 100))
    }
  })
