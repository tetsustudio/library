import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { after, before, test } from 'node:test'
import { OTHER_NAMES, PARTS } from '../../src/lib/parts.ts'
import { ALL_STYLES } from '../../src/lib/styles.ts'
import { BASE, focused, openPage, openSite, sideways, strip, worn } from './site.mjs'

const LAPTOP = [1440, 900]
const PHONE = [390, 844]
const { homepage } = JSON.parse(readFileSync('registry.json', 'utf8'))
const commandOf = (name) => `npx shadcn@latest add ${homepage}/r/${name}.json`

let site
before(async () => (site = await openSite()))
after(() => site?.close())
const open = (t, options) => openPage(t, site, options)

// about:blank has no clipboard.
const deny = () =>
  navigator.clipboard && (navigator.clipboard.writeText = () => Promise.reject(new DOMException('Denied', 'NotAllowedError')))
// Until it stops: a drawer comes from under the window.
const settled = (locator) =>
  locator.evaluate(async (node) => {
    const place = () => JSON.stringify(node.getBoundingClientRect())
    for (let last, now = place(); now !== last; now = place()) {
      last = now
      await new Promise((done) => setTimeout(done, 100))
    }
  })
const part = (page, name) => page.locator(`.piece[id="${name}"]`)
const field = (page) => page.getByRole('textbox', { name: 'Find a component' })
const finderButton = (page) => page.getByRole('button', { name: 'Find a component' })
const says = async (page) => (await page.locator('.say').innerText()).replace(/\s+/g, ' ')
const selected = (page) => page.evaluate(() => getSelection().toString())
const shown = (page) =>
  page.locator('.piece').evaluateAll((nodes) => nodes.filter((n) => n.offsetHeight > 0).map((n) => n.id))
// Where each name is, and whether it can be reached with Tab.
const nameBoxes = (page) =>
  page.locator('.names dd a').evaluateAll((nodes) =>
    nodes.map((n) => {
      const { x, y, width, height } = n.getBoundingClientRect()
      return [n.textContent, x, y, width, height].join()
    }),
  )
const quiet = (page) =>
  page.locator('.names dd a').evaluateAll((nodes) => nodes.filter((n) => n.tabIndex === -1).map((n) => n.textContent))

// In the window, and on top of everything else there.
const reachable = (locator) =>
  locator.evaluate((node) => {
    const { left, right, top, bottom } = node.getBoundingClientRect()
    const inside = left >= 0 && top >= 0 && right <= innerWidth && bottom <= innerHeight
    return inside && node.contains(document.elementFromPoint((left + right) / 2, (top + bottom) / 2))
  })

test('all the parts open by their name and by every other name, and each one gives its exact command', async (t) => {
  const page = await open(t, { permissions: ['clipboard-read', 'clipboard-write'] })
  const copied = []
  for (const name of PARTS) {
    for (const query of [...(OTHER_NAMES[name] ?? []), name]) {
      await field(page).fill(query)
      await field(page).press('Enter')
      assert.deepEqual(await shown(page), [name], query)
      assert.equal(await focused(page), name)
      assert.equal(page.url(), `${BASE}/#${name}`)
      assert.equal(await field(page).inputValue(), '')
    }
    const button = part(page, name).getByRole('button', { name: 'Copy command', exact: true })
    assert.equal(await button.evaluate((n) => document.getElementById(n.getAttribute('aria-describedby')).textContent), name)
    await button.click()
    await part(page, name).getByRole('button', { name: 'Copied', exact: true }).waitFor()
    assert.equal(await focused(page), 'Copied')
    const command = await page.evaluate(() => navigator.clipboard.readText())
    assert.equal(command, await part(page, name).locator('code').innerText())
    copied.push(command)
    const file = JSON.parse(readFileSync(`public/r/${name}.json`, 'utf8'))
    assert.equal(file.name, name)
    assert.equal(await part(page, name).locator('.file').getAttribute('href'), `/r/${name}.json`)
  }
  assert.deepEqual(copied, PARTS.map(commandOf))
  assert.equal(copied.length, 29)
})

test('home: the caption opens the part anywhere but on its button, which copies the exact command', async (t) => {
  const page = await open(t, { permissions: ['clipboard-read', 'clipboard-write'] })
  await part(page, 'button').getByRole('button', { name: 'Copy command' }).click()
  await part(page, 'button').getByRole('button', { name: 'Copied' }).waitFor()
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), commandOf('button'))
  assert.deepEqual(await shown(page), PARTS)
  // It says so for a moment.
  await part(page, 'button').getByRole('button', { name: 'Copy command' }).waitFor()

  const caption = part(page, 'button').locator('.caption')
  const { width, height } = await caption.boundingBox()
  await caption.click({ position: { x: 2, y: height - 2 } })
  assert.deepEqual(await shown(page), ['button'])
  await page.getByRole('link', { name: 'All parts' }).click()
  await caption.click({ position: { x: width / 2, y: 3 } })
  assert.deepEqual(await shown(page), ['button'])
})

for (const size of [LAPTOP, [1366, 657], PHONE, [390, 664]]) {
  const phone = size[0] === 390
  test(`${size.join('x')}: typing marks the names that answer and moves none`, async (t) => {
    const page = await open(t, { size })
    if (phone) {
      await finderButton(page).click()
      assert.equal(await page.evaluate(() => document.activeElement.tagName), 'INPUT')
    }
    const rest = await nameBoxes(page)
    const top = await page.locator('.names dl').evaluate((n) => n.scrollTop)
    const still = async (query) => {
      const moved = await page.locator('.names dl').evaluate((n) => n.scrollTop)
      if (moved === top) assert.deepEqual(await nameBoxes(page), rest, query)
    }
    assert.equal(await says(page), 'Other names work too, like “modal”.')

    await field(page).fill('modal')
    assert.equal(await says(page), phone ? 'dialog, also modal. 1 match.' : 'dialog, also modal. Enter opens it. 1 match.')
    assert.equal(await page.locator('.names [data-match=best]').innerText(), 'dialog')
    assert.ok(await reachable(page.locator('.names [data-match=best]')))
    assert.deepEqual(await quiet(page), PARTS.filter((name) => name !== 'dialog'))
    await still('modal')

    await field(page).fill('skeleton-text')
    await still('the longest line')
    await field(page).fill('field')
    assert.match(await says(page), /^label, also field name\..* 6 matches\.$/)
    assert.equal(await page.locator('.names [data-match=other]').count(), 5)
    await still('field')

    await field(page).fill('accordion')
    assert.equal(await says(page), 'Nothing here called “accordion”. See all 29')
    assert.deepEqual(await quiet(page), PARTS)
    await still('accordion')
    // With nothing to open, Enter does nothing.
    await field(page).press('Enter')
    assert.equal(page.url(), `${BASE}/`)
    assert.ok(await reachable(page.getByRole('button', { name: 'See all 29' })))
    await page.getByRole('button', { name: 'See all 29' }).click()
    assert.equal(await field(page).inputValue(), '')
    assert.equal(await page.evaluate(() => document.activeElement.tagName), 'INPUT')
    assert.deepEqual(await quiet(page), [])
    await still('')

    await field(page).fill('x'.repeat(300))
    assert.equal(await sideways(page), 0)
    assert.ok(await reachable(page.getByRole('button', { name: 'See all 29' })))

    await field(page).press('Escape')
    assert.equal(await field(page).inputValue(), '')
    if (!phone) return
    assert.ok(await field(page).isVisible(), 'the first Escape only clears the field')
    await field(page).press('Escape')
    assert.equal(await field(page).isVisible(), false)
    assert.equal(await focused(page), 'Find a component')
  })
}

test('the finder goes on with the keyboard alone, and the second Escape is for the phone panel', async (t) => {
  const page = await open(t, { path: '/#dialog' })
  await field(page).focus()
  await page.keyboard.type('group')
  // All parts, then only the three that answer, and then the part.
  const stops = []
  for (let i = 0; i < 5; i++) {
    await page.keyboard.press('Tab')
    stops.push(await focused(page))
  }
  assert.deepEqual(stops, ['All parts', 'input-group', 'radio-group', 'toggle-group', 'Open dialog'])
  await page.keyboard.press('Shift+Tab')
  await page.keyboard.press('Escape')
  assert.equal(await field(page).inputValue(), '')
  assert.equal(await page.evaluate(() => document.activeElement.tagName), 'INPUT')
  // The part that is open already: it closes the search and goes to its name.
  await page.keyboard.type('modal')
  await page.keyboard.press('Enter')
  assert.equal(await field(page).inputValue(), '')
  assert.equal(await focused(page), 'dialog')
})

test('390: while the panel is open Tab does not reach what is under it, and choosing closes it', async (t) => {
  const page = await open(t, { size: PHONE })
  await finderButton(page).click()
  // The buttons of the demos hide with their own transition.
  await page.waitForTimeout(200)
  const under = []
  for (let i = 0; i < PARTS.length + 8; i++) {
    await page.keyboard.press('Tab')
    if (await page.evaluate(() => !!document.activeElement.closest('.scroll'))) under.push(await focused(page))
  }
  assert.deepEqual(under, [])
  await page.getByRole('navigation').getByRole('link', { name: 'tabs', exact: true }).click()
  assert.deepEqual(await shown(page), ['tabs'])
  assert.equal(await field(page).isVisible(), false)
  assert.equal(await focused(page), 'tabs')
  // The names of the views and the way back are in the panel too.
  await finderButton(page).click()
  await page.getByRole('link', { name: 'All parts' }).click()
  assert.deepEqual(await shown(page), PARTS)
})

for (const size of [LAPTOP, PHONE, [390, 664]]) {
  test(`${size.join('x')}: a failed copy says so on the home and on a part, each time`, async (t) => {
    const page = await open(t, { size, init: deny })
    for (const [name, path] of [
      ['button', '/'],
      ['toast', '/'],
      ['calendar', '/#calendar'],
    ]) {
      await page.goto('about:blank')
      await page.goto(BASE + path, { waitUntil: 'networkidle' })
      const box = part(page, name)
      await box.getByRole('button', { name: 'Copy command' }).click()
      const note = box.getByRole('alert')
      const failed = box.getByRole('button', { name: 'Could not copy' })
      await note.waitFor()
      const check = async () => {
        assert.equal(await selected(page), commandOf(name))
        assert.ok(await failed.evaluate((n) => n === document.activeElement))
        for (const piece of [note, box.locator('code'), failed]) assert.ok(await reachable(piece), `${path} ${name}`)
        assert.equal(await sideways(page), 0)
      }
      await check()
      // Again: the note is a new one, so it is announced.
      await note.evaluate((n) => (n.dataset.old = ''))
      await page.evaluate(() => getSelection().removeAllRanges())
      await failed.press('Enter')
      await page.waitForFunction(() => document.querySelector('.note:not([data-old])'))
      await check()
    }
    // A change of view leaves it as new.
    await page.getByRole('link', { name: 'Tetsu library' }).click()
    assert.equal(await page.locator('.note').count(), 0)
    assert.equal(await page.getByRole('button', { name: 'Could not copy' }).count(), 0)
  })
}

test('only the last failed copy says that its command is selected', async (t) => {
  const page = await open(t, { init: deny })
  await part(page, 'button').getByRole('button', { name: 'Copy command' }).click()
  await part(page, 'button').getByRole('alert').waitFor()
  await part(page, 'dropdown-menu').getByRole('button', { name: 'Copy command' }).click()
  await part(page, 'dropdown-menu').getByRole('alert').waitFor()
  assert.equal(await page.locator('.note').count(), 1)
  assert.equal(await selected(page), commandOf('dropdown-menu'))
})

for (const size of [LAPTOP, [1366, 657], [1280, 720], [1144, 720], PHONE, [390, 664], [360, 740]]) {
  const phone = size[0] < 480
  test(`${size.join('x')}: in every part the button and all the names can be reached`, async (t) => {
    const page = await open(t, { size })
    const check = async (name, style) => {
      const box = part(page, name)
      const what = `${name} ${style}`
      assert.ok(await reachable(box.getByRole('button', { name: 'Copy command' })), what)
      assert.ok(await reachable(box.getByRole('link', { name: `/r/${name}.json` })), what)
      const code = await box.locator('code').evaluate((n) => [n.scrollWidth <= n.clientWidth, n.offsetHeight > 0])
      assert.deepEqual(code, [true, true], what)
      assert.equal(await page.locator('.scroll').evaluate((n) => n.scrollHeight - n.clientHeight), 0, `only the part scrolls: ${what}`)
      if (!phone) for (const link of await page.locator('.names dd a').all()) assert.ok(await reachable(link), what)
    }
    for (const name of PARTS) {
      await page.evaluate((name) => (location.hash = name), name)
      await page.waitForFunction((name) => document.title.startsWith(`${name} `), name)
      await check(name, 'tetsu')
    }
    await page.evaluate(() => (location.hash = 'calendar'))
    await page.waitForFunction(() => document.title.startsWith('calendar'))
    for (const id of ALL_STYLES) {
      await strip(page, id).evaluate((n) => n.click())
      await worn(page, id)
      await check('calendar', id)
      // A part taller than its room can be seen whole by scrolling it.
      const spot = part(page, 'calendar').locator('.spot')
      const ends = await spot.evaluate((n) => {
        const day = [...n.querySelectorAll('button')].at(-1)
        n.scrollTop = n.scrollHeight
        const end = day.getBoundingClientRect().bottom <= n.getBoundingClientRect().bottom + 1
        n.scrollTop = 0
        const start = n.querySelector('button').getBoundingClientRect().top >= n.getBoundingClientRect().top - 1
        return [start, end]
      })
      assert.deepEqual(ends, [true, true], id)
    }
    if (!phone) return

    await finderButton(page).click()
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))))
    const list = await page.locator('.names dl').evaluate((n) => {
      const { top, bottom } = n.getBoundingClientRect()
      const rows = [...new Set([...n.querySelectorAll('a')].map((a) => a.getBoundingClientRect().top))]
      const height = n.querySelector('a').getBoundingClientRect().height
      const last = rows.findLast((y) => y < bottom)
      return { all: n.scrollHeight <= n.clientHeight + 1, height, cut: (bottom - last) / height, top }
    })
    assert.ok(list.height >= 44)
    assert.ok(list.all || (list.cut > 0.3 && list.cut < 0.7), JSON.stringify(list))
    for (const link of await page.locator('.names-panel a').all()) {
      await link.scrollIntoViewIfNeeded()
      assert.ok(await reachable(link))
      assert.ok((await link.boundingBox()).height >= 44)
    }
  })
}

test('phone: the controls of the frame are at least 44 px high', async (t) => {
  const page = await open(t, { size: [360, 740] })
  const low = () =>
    page
      .locator('.site :is(a, button, input):visible, .strip')
      .evaluateAll((nodes) =>
        nodes
          .filter((n) => !n.closest('.page') && n.getBoundingClientRect().height < 43.9)
          // The name in a caption stretches over the whole caption.
          .filter((n) => !n.closest('h3') || n.closest('.caption').offsetHeight < 44)
          .map((n) => n.textContent),
      )
  assert.deepEqual(await low(), [])
  await page.evaluate(() => (location.hash = 'calendar'))
  await page.waitForFunction(() => document.title.startsWith('calendar'))
  assert.deepEqual(await low(), [])
  await finderButton(page).click()
  await field(page).fill('accordion')
  assert.deepEqual(await low(), [])
})

test('the chosen day stays through a change of style and a visit to another part', async (t) => {
  const page = await open(t, { path: '/#calendar' })
  const chosen = () => part(page, 'calendar').locator('[aria-selected=true]')
  await part(page, 'calendar').locator('.spot').getByText('17', { exact: true }).click()
  await chosen().waitFor()
  assert.equal(await chosen().innerText(), '17')
  await strip(page, 'papel').click()
  await worn(page, 'papel')
  assert.equal(await chosen().innerText(), '17')
  await field(page).fill('modal')
  await field(page).press('Enter')
  assert.deepEqual(await shown(page), ['dialog'])
  await page.locator('.names').getByRole('link', { name: 'calendar', exact: true }).click()
  assert.equal(await chosen().innerText(), '17')
  await page.getByRole('link', { name: 'All parts' }).click()
  assert.equal(await chosen().innerText(), '17')
})

test('pressing the links of the pagination demo changes nothing in the page', async (t) => {
  const page = await open(t)
  const look = () =>
    page.evaluate(() => [
      location.href,
      history.length,
      document.title,
      document.querySelector('.scroll').scrollTop,
      document.querySelector('#pagination .spot').innerHTML,
      JSON.stringify(document.documentElement.dataset),
    ])
  for (const path of ['/', '/#pagination']) {
    await page.goto('about:blank')
    await page.goto(BASE + path, { waitUntil: 'networkidle' })
    const links = part(page, 'pagination').locator('.spot a')
    assert.equal(await links.count(), 4)
    await links.first().scrollIntoViewIfNeeded()
    const before = await look()
    for (const link of await links.all()) {
      assert.equal(await link.getAttribute('href'), '#pagination')
      await link.click()
      assert.deepEqual(await look(), before)
      await link.press('Enter')
      assert.deepEqual(await look(), before)
    }
  }
})

// What each part opens, over the frame and in the chosen style.
const LAYERS = [
  ['dialog', 'Open dialog', '[data-slot=dialog-content]'],
  ['drawer', 'Open drawer', '[data-slot=drawer-content]'],
  ['dropdown-menu', 'Open menu', '[data-slot=menu-content]'],
  ['popover', 'Show details', '[data-slot=popover-content]'],
  ['select', 'Role', '[data-slot=select-content]'],
  ['combobox', 'Service', '[data-slot=combobox-content]'],
  ['date-picker', 'Open calendar', '[data-slot=date-picker-content]'],
]
for (const size of [LAPTOP, PHONE, [390, 664], [1280, 720]]) {
  test(`${size.join('x')}: each layer opens whole over the frame, and Escape closes only it`, async (t) => {
    const page = await open(t, { size })
    for (const [name, label, selector] of LAYERS) {
      await page.evaluate((name) => (location.hash = name), name)
      await page.waitForFunction((name) => document.title.startsWith(`${name} `), name)
      const opener = part(page, name).locator('.spot').getByRole(name === 'select' || name === 'combobox' ? 'combobox' : 'button', { name: label })
      await opener.click()
      const layer = page.locator(selector).filter({ visible: true })
      await layer.waitFor()
      await settled(layer)
      // Every corner of it is in the window, and nothing of the frame is over it.
      const covered = await layer.evaluate((node) => {
        const { left, right, top, bottom } = node.getBoundingClientRect()
        return [
          [left + 12, top + 12],
          [right - 12, top + 12],
          [left + 12, bottom - 12],
          [right - 12, bottom - 12],
        ].filter(([x, y]) => !node.contains(document.elementFromPoint(x, y)))
      })
      assert.deepEqual(covered, [], name)
      await page.keyboard.press('Escape')
      await layer.waitFor({ state: 'hidden' })
      assert.deepEqual(await shown(page), [name], 'the part stays open')
      await page.waitForTimeout(100)
      assert.ok(await opener.evaluate((n) => n === document.activeElement), `${name}: the focus goes back to what opened it`)
    }
  })
}

test('390: a toast and then a dialog, and Escape takes one at a time', async (t) => {
  const page = await open(t, { size: PHONE })
  await page.evaluate(() => (location.hash = 'toast'))
  await page.getByRole('button', { name: 'Show error' }).click()
  const toast = page.locator('[data-slot=toast]')
  await toast.waitFor()
  await finderButton(page).click()
  await field(page).fill('modal')
  await field(page).press('Enter')
  await page.getByRole('button', { name: 'Open dialog' }).click()
  const dialog = page.getByRole('dialog', { name: 'Archive project' })
  await dialog.waitFor()
  await settled(dialog)
  assert.ok(await toast.isVisible())
  // The toast does not cover the buttons of the dialog.
  for (const name of ['Cancel', 'Archive', 'Close']) assert.ok(await reachable(dialog.getByRole('button', { name })), name)
  await page.keyboard.press('Escape')
  await dialog.waitFor({ state: 'hidden' })
  assert.ok(await toast.isVisible(), 'the toast stays')
  assert.deepEqual(await shown(page), ['dialog'])
  assert.equal(await focused(page), 'Open dialog')
})

test('without JavaScript each part has its name, its use and its file, and no button that does nothing', async (t) => {
  for (const size of [LAPTOP, PHONE]) {
    const page = await open(t, { size, javaScriptEnabled: false })
    for (const name of PARTS) assert.ok(await part(page, name).getByRole('link', { name: `/r/${name}.json` }).isVisible(), name)
    assert.equal(await page.locator('.copy:visible, .names input:visible').count(), 0)
    assert.equal(await sideways(page), 0)
  }
})
