// Weight and speed of each route for a first visit from a phone on a slow network. Run it by hand on a
// production build, `node test/browser/measure.mjs`, and compare with docs/redesign/progress.md.
import { BASE, openSite } from './site.mjs'

const ROUTES = ['/', '/app-shell']
const LOADS = 5
// The slow 4G and the mid-range phone that Lighthouse simulates.
const NETWORK = { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 }
const CPU_SLOWDOWN = 4

async function load(browser, route) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
  const page = await context.newPage()
  const cdp = await context.newCDPSession(page)
  await cdp.send('Network.enable')
  await cdp.send('Network.emulateNetworkConditions', NETWORK)
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU_SLOWDOWN })
  const types = new Map()
  const total = { bytes: 0, Script: 0, Font: 0, requests: 0 }
  cdp.on('Network.responseReceived', ({ requestId, type }) => types.set(requestId, type))
  cdp.on('Network.loadingFinished', ({ requestId, encodedDataLength }) => {
    const type = types.get(requestId)
    total.bytes += encodedDataLength
    total.requests++
    if (type in total) total[type] += encodedDataLength
  })
  await page.goto(BASE + route, { waitUntil: 'networkidle', timeout: 60_000 })
  total.paint = await page.evaluate(
    () =>
      new Promise((resolve) =>
        new PerformanceObserver((list) => resolve(list.getEntries().at(-1).startTime)).observe({
          type: 'largest-contentful-paint',
          buffered: true,
        }),
      ),
  )
  await context.close()
  return total
}

const median = (values) => values.toSorted((a, b) => a - b)[Math.floor(values.length / 2)]
const kb = (bytes) => `${Math.round(bytes / 1024)} KB`

const site = await openSite()
try {
  for (const route of ROUTES) {
    const loads = []
    for (let i = 0; i < LOADS; i++) loads.push(await load(site.browser, route))
    const of = (key) => median(loads.map((l) => l[key]))
    const paints = loads.map((l) => l.paint / 1000)
    console.log(
      `${route}  ${kb(of('bytes'))} in ${of('requests')} requests (scripts ${kb(of('Script'))}, fonts ${kb(of('Font'))}),`,
      `largest paint ${median(paints).toFixed(2)} s (${Math.min(...paints).toFixed(2)} to ${Math.max(...paints).toFixed(2)})`,
    )
  }
} finally {
  await site.close()
}
