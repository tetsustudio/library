import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { after, before, test } from 'node:test'
import { BASE, openSite } from './site.mjs'

// As phones, not as narrow windows: there, content that is too wide also widens what fixed layers measure.
const PHONES = [
  { width: 390, height: 844 },
  { width: 360, height: 740 },
]
const LAPTOP = { width: 1440, height: 900 }

let site
before(async () => (site = await openSite()))
after(() => site?.close())

// A page that fails its test on any error in the console.
async function open(t, { viewport = LAPTOP, path = '/', init, ...options } = {}) {
  const phone = PHONES.includes(viewport)
  const context = await site.browser.newContext({ viewport, isMobile: phone, hasTouch: phone, reducedMotion: 'reduce', ...options })
  context.setDefaultTimeout(5000)
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (error) => errors.push(String(error)))
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()))
  t.after(async () => {
    await context.close()
    assert.deepEqual(errors, [])
  })
  if (init) await page.addInitScript(init)
  await page.goto(BASE + path, { waitUntil: 'networkidle' })
  return page
}

const demo = (page, name) => page.locator(`[id="${name}"]`)
const sidewaysScroll = (page) =>
  page.evaluate((width) => document.documentElement.scrollWidth - width, page.viewportSize().width)

async function assertInside(locator, { width, height }, what) {
  await locator.waitFor()
  // Wait for the opening motion to end.
  await locator.evaluate((node) => Promise.allSettled(node.getAnimations({ subtree: true }).map((a) => a.finished)))
  const box = await locator.boundingBox()
  const inside = box.x >= 0 && box.y >= 0 && box.x + box.width <= width && box.y + box.height <= height
  assert.ok(inside, `${what} at ${width}x${height}: ${JSON.stringify(box)}`)
}

for (const viewport of PHONES) {
  const size = `${viewport.width}x${viewport.height}`

  test(`${size}: the page does not scroll sideways and every demo fits`, async (t) => {
    const page = await open(t, { viewport })
    assert.equal(await sidewaysScroll(page), 0)
    const wide = await page
      .locator('section[id] *:visible')
      .evaluateAll((nodes, limit) => nodes.filter((n) => n.getBoundingClientRect().right > limit).map((n) => n.outerHTML.slice(0, 120)), viewport.width)
    assert.deepEqual(wide, [])
  })

  test(`${size}: dialog, drawer and toast are fully inside the screen`, async (t) => {
    const page = await open(t, { viewport })
    await page.getByRole('button', { name: 'Open dialog' }).click()
    const dialog = page.getByRole('dialog', { name: 'Archive project' })
    await assertInside(dialog, viewport, 'dialog')
    for (const name of ['Cancel', 'Archive']) await assertInside(dialog.getByRole('button', { name }), viewport, name)
    await page.keyboard.press('Escape')
    await dialog.waitFor({ state: 'hidden' })

    await page.getByRole('button', { name: 'Open drawer' }).click()
    const drawer = page.getByRole('dialog', { name: 'New habit' })
    await assertInside(drawer, viewport, 'drawer')
    await assertInside(drawer.getByRole('button', { name: 'Done' }), viewport, 'Done')
    await page.keyboard.press('Escape')
    await drawer.waitFor({ state: 'hidden' })

    await page.getByRole('button', { name: 'Show toast' }).click()
    await assertInside(page.locator('[data-slot=toast]').first(), viewport, 'toast')
  })
}

const COMMAND = 'npx shadcn@latest add https://library.tetsustudio.com/r/calendar.json'
const selected = (page) => page.evaluate(() => getSelection().toString())

for (const viewport of [LAPTOP, ...PHONES]) {
  test(`${viewport.width}: with the clipboard denied, the note appears and the whole command is selected`, async (t) => {
    const page = await open(t, {
      viewport,
      init: () => (navigator.clipboard.writeText = () => Promise.reject(new DOMException('Denied', 'NotAllowedError'))),
    })
    const calendar = demo(page, 'calendar')
    await calendar.getByRole('button', { name: 'Copy command' }).click()

    const note = calendar.getByRole('alert')
    await note.waitFor()
    assert.equal(await note.innerText(), 'Could not copy. The command is selected: copy it by hand.')
    assert.equal(await selected(page), COMMAND)
    const code = calendar.locator('code')
    assert.ok(await code.evaluate((node) => node.scrollWidth <= node.clientWidth), 'the command is not cut')
    const button = calendar.getByRole('button', { name: 'Could not copy' })
    assert.ok(await button.evaluate((node) => node === document.activeElement), 'the focus stays on the button')
    assert.equal(await sidewaysScroll(page), 0)

    // One press on the command selects it again, and a second failure says so again.
    await page.evaluate(() => getSelection().removeAllRanges())
    await code.click()
    assert.equal(await selected(page), COMMAND)
    await button.press('Enter')
    await note.waitFor()
    assert.equal(await selected(page), COMMAND)

    // The next try can work: the note goes away.
    await page.evaluate(() => (navigator.clipboard.writeText = () => Promise.resolve()))
    await button.click()
    await calendar.getByRole('button', { name: 'Copied' }).waitFor()
    assert.equal(await note.count(), 0)
  })
}

test('without a clipboard at all, as in a page without https, the note appears too', async (t) => {
  const page = await open(t, { init: () => Object.defineProperty(navigator, 'clipboard', { value: undefined }) })
  await demo(page, 'calendar').getByRole('button', { name: 'Copy command' }).click()
  await demo(page, 'calendar').getByRole('alert').waitFor()
  assert.equal(await selected(page), COMMAND)
})

test('with the clipboard allowed, the command is copied and the button says Copied for a moment', async (t) => {
  const page = await open(t, { permissions: ['clipboard-read', 'clipboard-write'] })
  const calendar = demo(page, 'calendar')
  await calendar.getByRole('button', { name: 'Copy command' }).click()
  await calendar.getByRole('button', { name: 'Copied' }).waitFor()
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), COMMAND)
  assert.equal(await calendar.getByRole('alert').count(), 0)
  await calendar.getByRole('button', { name: 'Copy command' }).waitFor()
})

test('29 demos and 6 packages are shown', async (t) => {
  const page = await open(t)
  const { items } = JSON.parse(readFileSync('registry.json', 'utf8'))
  const names = items.filter((item) => item.type === 'registry:ui').map((item) => item.name)
  assert.equal(names.length, 29)
  for (const name of names) assert.ok(await demo(page, name).getByRole('heading', { name, exact: true }).isVisible(), name)
  await page.goto(`${BASE}/#packages`)
  assert.equal(await page.locator('article:visible').count(), 6)
})

test('combobox: filters, and chooses with the keyboard and with the mouse', async (t) => {
  const page = await open(t, { path: '/#combobox' })
  const field = page.getByRole('combobox', { name: 'Service' })
  // The whole layer: the lists of other demos are options too.
  const list = page.locator('[data-slot=combobox-content]')
  await field.click()
  assert.deepEqual(await list.getByRole('option').allInnerTexts(), ['Storage', 'Mail', 'Payments', 'Notifications', 'Speech'])
  await list.getByRole('option', { name: 'Payments' }).click()
  assert.equal(await field.inputValue(), 'Payments')

  await field.fill('no')
  assert.deepEqual(await list.getByRole('option').allInnerTexts(), ['Notifications'])
  await field.press('ArrowDown')
  await field.press('Enter')
  assert.equal(await field.inputValue(), 'Notifications')

  await field.fill('zzz')
  await list.getByText('No results.').waitFor()
  await field.press('Escape')
  await list.waitFor({ state: 'hidden' })
})

test('date-picker: starts empty, takes a typed date and one chosen in its calendar', async (t) => {
  const page = await open(t, { path: '/#date-picker' })
  const field = page.getByRole('textbox', { name: 'Due date' }).or(page.getByRole('combobox', { name: 'Due date' }))
  assert.equal(await field.inputValue(), '')
  await field.fill('3/14/2027')
  await field.press('Enter')
  await field.blur()
  assert.match(await field.inputValue(), /3\/14\/2027/)

  await demo(page, 'date-picker').getByRole('button', { name: 'Open calendar' }).click()
  const calendar = page.locator('[data-slot=date-picker-content]')
  await calendar.getByText('March 2027').waitFor()
  await calendar.getByText('20', { exact: true }).click()
  assert.match(await field.inputValue(), /3\/20\/2027/)

  // Only with the keyboard: open, move one day, choose.
  await demo(page, 'date-picker').getByRole('button', { name: 'Open calendar' }).press('Enter')
  await calendar.waitFor()
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('Enter')
  assert.match(await field.inputValue(), /3\/21\/2027/)
})

test('labeled-switch: says its state in words, with the mouse and with Space', async (t) => {
  const page = await open(t, { path: '/#labeled-switch' })
  const box = demo(page, 'labeled-switch')
  const control = box.getByRole('switch', { name: 'Publish the article' })
  assert.equal(await control.getAttribute('aria-checked'), 'true')
  await box.getByText('Published', { exact: true }).click()
  await box.getByText('Draft', { exact: true }).waitFor()
  assert.equal(await control.getAttribute('aria-checked'), 'false')
  await control.press('Space')
  await box.getByText('Published', { exact: true }).waitFor()
})

test('skeleton-text: three lines, the last one shorter', async (t) => {
  const page = await open(t, { path: '/#skeleton-text' })
  const widths = await demo(page, 'skeleton-text')
    .locator('[data-slot=skeleton]')
    .evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect().width))
  assert.equal(widths.length, 3)
  assert.ok(widths[0] > 200 && widths[0] === widths[1] && widths[2] < widths[0], String(widths))
})

test('tooltip: names each icon button on hover and on keyboard focus', async (t) => {
  const page = await open(t, { path: '/#tooltip' })
  const box = demo(page, 'tooltip')
  const tip = (text) => page.getByRole('tooltip').filter({ hasText: text, visible: true })
  await box.getByRole('button', { name: 'Send by email' }).hover()
  await tip('Send by email').waitFor()
  await page.mouse.move(0, 0)
  await tip('Send by email').waitFor({ state: 'hidden' })

  // The first stop of the parts, right after the names.
  await page.locator('[data-scroller]').focus()
  await page.keyboard.press('Tab')
  await tip('Send by email').waitFor()
  await page.keyboard.press('Tab')
  await tip('Copy the link').waitFor()
  await page.keyboard.press('Escape')
  await tip('Copy the link').waitFor({ state: 'hidden' })
})
