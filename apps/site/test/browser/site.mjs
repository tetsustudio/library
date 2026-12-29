// The site as `npm run build` left it, on its own port, and one Chrome. Used by the browser checks,
// which are run by hand: `npm run build && npm run test:browser` (PORT and CHROME change the defaults).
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
