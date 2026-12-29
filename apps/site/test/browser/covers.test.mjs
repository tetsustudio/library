import { strict as assert } from 'node:assert'
import { after, before, test } from 'node:test'
import { PARTS } from '../../src/lib/parts.ts'
import { ALL_STYLES } from '../../src/lib/styles.ts'
import { BASE, focused, openPage, openSite, sideways, strip, worn } from './site.mjs'

const LAPTOP = [1440, 900]
const PHONE = [390, 844]
const SIZES = [LAPTOP, [1366, 657], [1280, 720], PHONE, [390, 664], [360, 740]]
const NOWHERE = '/nowhere/at-all'

// As they were before the redesign (commit f2bdd55), and the two packages that were missing.
const START = [
  'npx shadcn@latest add https://library.tetsustudio.com/r/tetsu-theme.json',
  '<html data-style="tetsu" class="dark">',
  'npx shadcn@latest add https://library.tetsustudio.com/r/button.json',
  "@import '@tetsustudio/tokens/themes/vidrio.css';",
]
const SHELL = ['npx shadcn@latest add https://library.tetsustudio.com/r/app-shell.json']
const PACKAGES = ['tokens', 'data-grid', 'reader', 'editor', 'feedback-widget', 'wiki'].map((name) => `@tetsustudio/${name}`)
const COVERS = {
  start: { title: 'Start', commands: START },
  'app-shell': { title: 'App shell', commands: [...SHELL, ...PACKAGES.map((name) => `npm install ${name}`)] },
  packages: { title: 'Packages', commands: [...SHELL, ...PACKAGES.map((name) => `npm install ${name}`)] },
}

let site
before(async () => (site = await openSite()))
after(() => site?.close())
const open = (t, options) => openPage(t, site, options)

const deny = () =>
  navigator.clipboard && (navigator.clipboard.writeText = () => Promise.reject(new DOMException('Denied', 'NotAllowedError')))
const cover = (page) => page.locator('.page:visible')
const at = (page, title) => page.waitForFunction((title) => document.title === title, title)
const shown = (page) =>
  page.locator('.piece').evaluateAll((nodes) => nodes.filter((n) => n.offsetHeight > 0).map((n) => n.id))
const reachable = (locator) =>
  locator.evaluate((node) => {
    const { left, right, top, bottom } = node.getBoundingClientRect()
    const inside = left >= 0 && top >= 0 && right <= innerWidth && bottom <= innerHeight
    return inside && node.contains(document.elementFromPoint((left + right) / 2, (top + bottom) / 2))
  })
// The links and buttons in the leaf that are too low for a finger.
const low = (page) =>
  page.locator('.scroll :is(a, button):visible').evaluateAll((nodes) =>
    nodes.filter((n) => n.getBoundingClientRect().height < 43.9).map((n) => [n.textContent, n.getBoundingClientRect().height]),
  )
// Second text and links must never look the same: a link in text has its line at rest.
const plainLinks = (page) =>
  page.locator('.scroll :is(p, footer, article, .lost) a:visible').evaluateAll((nodes) =>
    nodes.filter((n) => getComputedStyle(n).textDecorationLine !== 'underline').map((n) => n.textContent),
  )

for (const size of SIZES) {
  const phone = size[0] < 480
  test(`${size.join('x')}: each cover opens by its address, with its title in sight and every command whole`, async (t) => {
    const page = await open(t, { size })
    for (const [anchor, { title, commands }] of Object.entries(COVERS)) {
      await page.goto('about:blank')
      await page.goto(`${BASE}/#${anchor}`, { waitUntil: 'networkidle' })
      assert.equal(await page.title(), `${title} · Tetsu library`)
      assert.ok(await reachable(page.locator(`#${anchor} [data-view-title]`)), anchor)
      assert.equal(await page.getByRole('heading', { level: 1 }).count(), 1)
      const marked = page.locator('.cover-link[aria-current=page]:visible')
      // On a phone the back cover follows the last strip.
      assert.deepEqual(await marked.allTextContents(), [title])
      assert.deepEqual(await cover(page).locator(':not(p) > code').allTextContents(), commands)
      const cut = await cover(page)
        .locator('code')
        .evaluateAll((nodes) => nodes.filter((n) => n.scrollWidth > n.clientWidth + 1).map((n) => n.textContent))
      assert.deepEqual(cut, [])
      assert.equal(await sideways(page), 0)
      assert.equal(await page.locator('.scroll').evaluate((n) => n.scrollWidth - n.clientWidth), 0)
      assert.deepEqual(await plainLinks(page), [])
      if (phone) assert.deepEqual(await low(page), [])
      // The end of the page can be reached: the way to App shell, or the last line.
      const last = cover(page).locator('a').last()
      await last.scrollIntoViewIfNeeded()
      assert.ok(await reachable(last), `${anchor}: the last link`)
    }
  })
}

test('each button of a cover copies the exact line, and says which one', async (t) => {
  const page = await open(t, { permissions: ['clipboard-read', 'clipboard-write'] })
  for (const [anchor, { commands }] of Object.entries(COVERS)) {
    await page.evaluate((anchor) => (location.hash = anchor), anchor)
    await cover(page).waitFor()
    const buttons = cover(page).getByRole('button')
    assert.equal(await buttons.count(), commands.length)
    for (const [i, command] of commands.entries()) {
      const button = buttons.nth(i)
      assert.equal(await button.textContent(), 'Copy command')
      assert.equal(await button.evaluate((n) => document.getElementById(n.getAttribute('aria-describedby')).textContent), command)
      await button.click()
      await page.waitForFunction((n) => n.textContent === 'Copied', await button.elementHandle())
      assert.equal(await page.evaluate(() => navigator.clipboard.readText()), command)
      assert.ok(await button.evaluate((n) => n === document.activeElement))
    }
  }
})

for (const size of [LAPTOP, PHONE, [390, 664]]) {
  test(`${size.join('x')}: a failed copy on a cover says so beside its command, which is selected`, async (t) => {
    const page = await open(t, { size, path: '/#start', init: deny })
    for (const [anchor, { commands }] of Object.entries(COVERS)) {
      await page.evaluate((anchor) => (location.hash = anchor), anchor)
      await at(page, `${COVERS[anchor].title} · Tetsu library`)
      for (const [i, command] of commands.entries()) {
        await cover(page).getByRole('button').nth(i).click()
        const note = page.locator('.note')
        await note.waitFor()
        assert.equal(await note.count(), 1, 'only the last one')
        assert.equal(await page.evaluate(() => getSelection().toString()), command)
        assert.equal(await focused(page), 'Could not copy')
        for (const piece of [note, page.locator('[data-state=failed]')]) assert.ok(await reachable(piece), command)
        assert.equal(await sideways(page), 0)
      }
    }
  })
}

test('Start leads to App shell, and App shell to its live demo', async (t) => {
  const page = await open(t, { path: '/#start' })
  await cover(page).getByRole('link', { name: 'App shell' }).click()
  await at(page, 'App shell · Tetsu library')
  assert.equal(await focused(page), 'App shell')
  await page.goBack()
  await at(page, 'Start · Tetsu library')
  await page.goForward()
  await at(page, 'App shell · Tetsu library')
  assert.equal(await cover(page).getByRole('link', { name: 'Open the live demo' }).getAttribute('href'), '/app-shell')
})

test('the packages link to npm, and the last line to the source and the registry', async (t) => {
  const page = await open(t, { path: '/#packages' })
  for (const name of PACKAGES)
    assert.equal(await cover(page).getByRole('link', { name, exact: true }).getAttribute('href'), `https://www.npmjs.com/package/${name}`)
  const foot = cover(page).locator('footer')
  assert.match(await foot.innerText(), /MIT/)
  assert.equal(await foot.getByRole('link', { name: 'github.com/tetsustudio/library' }).getAttribute('href'), 'https://github.com/tetsustudio/library')
  assert.equal((await page.request.get(BASE + (await foot.getByRole('link', { name: '/r/registry.json' }).getAttribute('href')))).status(), 200)
})

for (const size of [LAPTOP, PHONE]) {
  test(`${size[0]}: a strip pressed on any cover wears its style and returns to where the reader was`, async (t) => {
    const page = await open(t, { size })
    const press = (id) => strip(page, id).click()
    for (const anchor of Object.keys(COVERS)) {
      // From a direct load there is no part to return to.
      await page.goto('about:blank')
      await page.goto(`${BASE}/#${anchor}`, { waitUntil: 'networkidle' })
      const chosen = await page.evaluate(() => document.documentElement.dataset.style)
      await press(chosen)
      assert.deepEqual(await shown(page), PARTS, `${anchor}, the strip already chosen`)
      assert.equal(page.url(), `${BASE}/`)
      assert.equal(await focused(page), chosen)

      await page.evaluate(() => (location.hash = 'calendar'))
      await at(page, 'calendar · Tetsu library')
      await page.evaluate((anchor) => (location.hash = anchor), anchor)
      await cover(page).waitFor()
      const other = chosen === 'papel' ? 'recto' : 'papel'
      await press(other)
      await worn(page, other)
      assert.deepEqual(await shown(page), ['calendar'], anchor)
      assert.equal(await strip(page, other).getAttribute('aria-checked'), 'true')
    }
  })
}

test('a strip pressed on a cover returns to the same part of the list, also when the style changes its height', async (t) => {
  const page = await open(t)
  const top = () => page.locator('#calendar').evaluate((node) => node.offsetTop - node.parentElement.scrollTop)
  for (const id of ['escritorio', 'zen', 'tetsu']) {
    await page.locator('#calendar').evaluate((node) => (node.parentElement.scrollTop = node.offsetTop - 40))
    await page.getByRole('link', { name: 'Start', exact: true }).click()
    await strip(page, id).click()
    await worn(page, id)
    assert.deepEqual(await shown(page), PARTS)
    assert.ok(Math.abs((await top()) - 40) < 60, `${id}: ${await top()}`)
  }
})

for (const size of SIZES) {
  const phone = size[0] < 480
  test(`${size.join('x')}: an address that does not exist answers 404 with the names, the strips and the covers`, async (t) => {
    const page = await open(t, { size, path: NOWHERE, missing: true })
    assert.equal((await page.request.get(BASE + NOWHERE)).status(), 404)
    assert.equal(await page.title(), 'Not found · Tetsu library')
    assert.equal(await page.getByRole('heading', { level: 1 }).count(), 1)
    const lost = page.locator('.lost')
    assert.ok(await reachable(lost.getByRole('heading', { name: 'There is no page here.' })))
    assert.ok(await reachable(lost.getByRole('link', { name: 'All parts' })))
    assert.deepEqual(await plainLinks(page), [])
    if (phone) assert.deepEqual(await low(page), [])
    assert.equal(await page.locator('.strip').count(), ALL_STYLES.length)
    for (const mode of ['light', 'dark']) {
      if (mode === 'dark') await page.getByRole('button', { name: 'Dark mode' }).click()
      for (const id of ALL_STYLES) {
        await strip(page, id).evaluate((node) => node.click())
        await worn(page, id)
        assert.equal(await sideways(page), 0, id)
        // It is not a cover: there is nothing to return to.
        assert.ok(await reachable(lost.getByRole('heading')), id)
        const colors = await lost.evaluate((n) => {
          const probe = document.body.appendChild(document.createElement('i'))
          probe.style.cssText = 'color:var(--foreground);background:var(--background)'
          const [want, ink, ground] = [probe, n.querySelector('h2'), n.closest('.leaf')].map((x) => getComputedStyle(x))
          const found = [want.color === ink.color, want.backgroundColor === ground.backgroundColor]
          probe.remove()
          return found
        })
        assert.deepEqual(colors, [true, true], `${id} ${mode}`)
      }
    }
  })
}

for (const size of [LAPTOP, PHONE]) {
  const phone = size[0] < 480
  test(`${size[0]}: from an address that does not exist, to all the parts, to one and to each cover`, async (t) => {
    const page = await open(t, { size, path: `${NOWHERE}#start`, missing: true })
    const names = page.getByRole('navigation', { name: 'Components' })
    const panel = async () => phone && (await page.getByRole('button', { name: 'Find a component' }).click())
    const back = page.locator(phone ? '.names-more' : '.back')
    const ways = [
      ['/', 'Tetsu library', () => page.locator('.lost').getByRole('link', { name: 'All parts' }).click()],
      ['/', 'Tetsu library', () => page.getByRole('link', { name: 'Tetsu library' }).click()],
      ['/#calendar', 'calendar', () => panel().then(() => names.getByRole('link', { name: 'calendar', exact: true }).click())],
      ['/#dialog', 'dialog', () => panel().then(() => page.getByRole('textbox', { name: 'Find a component' }).fill('modal')).then(() => page.keyboard.press('Enter'))],
      ['/#start', 'Start', () => page.getByRole('link', { name: 'Start', exact: true }).click()],
      ['/#app-shell', 'App shell', () => panel().then(() => back.getByRole('link', { name: 'App shell' }).click())],
      ['/#packages', 'Packages', () => panel().then(() => back.getByRole('link', { name: 'Packages' }).click())],
    ]
    for (const [path, title, go] of ways) {
      assert.equal(await page.title(), 'Not found · Tetsu library')
      assert.equal(await page.locator('[aria-current=page]').count(), 0)
      await go()
      await page.waitForURL(BASE + path)
      await at(page, title === 'Tetsu library' ? title : `${title} · Tetsu library`)
      await page.goBack()
      await page.locator('.lost').waitFor()
    }
  })
}

test('a saved style and dark mode are worn from the first paint of Not found', async (t) => {
  const page = await open(t, {
    path: NOWHERE,
    missing: true,
    init: () => {
      localStorage.setItem('library-style', 'chicle')
      localStorage.setItem('library-mode', 'dark')
      window.frames_ = new Set()
      const look = () => {
        const chosen = document.querySelector('.strip[aria-checked=true]')?.dataset.strip
        const { style, view } = document.documentElement.dataset
        if (document.querySelector('.lost')) window.frames_.add([chosen, style, view, document.documentElement.classList.contains('dark')].join())
        requestAnimationFrame(look)
      }
      requestAnimationFrame(look)
    },
  })
  assert.deepEqual(await page.evaluate(() => [...window.frames_]), ['chicle,chicle,lost,true'])
})

test('without JavaScript Not found still leads to the parts and to the covers', async (t) => {
  const page = await open(t, { path: NOWHERE, missing: true, javaScriptEnabled: false })
  assert.equal(await page.locator('.lost').getByRole('link', { name: 'All parts' }).getAttribute('href'), '/')
  await page.getByRole('link', { name: 'Start', exact: true }).click()
  assert.equal(page.url(), `${BASE}/#start`)
  assert.ok(await page.locator('#start').isVisible())
})

for (const size of [LAPTOP, PHONE]) {
  test(`${size[0]}: with the text at 200% the covers and Not found lose nothing`, async (t) => {
    for (const path of ['/#start', '/#packages', NOWHERE]) {
      const page = await open(t, { size, path, missing: path === NOWHERE })
      await page.addStyleTag({ content: 'html{font-size:200%}' })
      assert.equal(await sideways(page), 0)
      const cut = await page.locator('.scroll').evaluate((box) => {
        const { right } = box.getBoundingClientRect()
        const outside = [...box.querySelectorAll('.page *, .lost *')].filter((n) => n.getBoundingClientRect().right > right + 1)
        return [box.scrollWidth - box.clientWidth, ...outside.map((n) => n.outerHTML.slice(0, 80))]
      })
      assert.deepEqual(cut, [0], path)
      const last = page.locator('.scroll a:visible').last()
      await last.scrollIntoViewIfNeeded()
      assert.ok(await last.evaluate((n) => n.getBoundingClientRect().height > 0))
    }
  })
}
