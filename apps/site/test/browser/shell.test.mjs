import { strict as assert } from 'node:assert'
import { after, before, test } from 'node:test'
import { SHELL_IDS } from '@tetsustudio/tokens'
import { ALL_STYLES } from '../../src/lib/styles.ts'
import { BASE, focused, openPage, openSite, settled, sideways, worn } from './site.mjs'

const SIZES = [
  [1440, 900],
  [1366, 657],
  [1280, 720],
  // The narrowest window with a sidebar beside the band.
  [768, 1024],
  [390, 844],
  [390, 664],
  [360, 740],
  // Not a size of the design: the narrowest phone.
  [320, 568],
]
const GROUPS = { Work: ['Inbox', 'Reports'], Team: ['People', 'Roles'] }
const ENTRIES = ['Inbox', 'Reports', 'People', 'Roles', 'Settings', 'Home']

let site
before(async () => (site = await openSite()))
after(() => site?.close())

const open = (t, options) => openPage(t, site, { path: '/app-shell', ...options })
const group = (page, name) => page.getByRole('radiogroup', { name, exact: true })
const radio = (page, name, id) => group(page, name).getByRole('radio', { name: id, exact: true })
const chosen = (page, name) => group(page, name).locator('[aria-checked=true]').textContent()
const shellOf = (page) => page.evaluate(() => document.documentElement.dataset.shell)
const styleOf = (page) => page.evaluate(() => document.documentElement.dataset.style)
const title = (page, name) => page.getByRole('heading', { level: 1, name, exact: true }).waitFor()

async function pick(page, shell) {
  await radio(page, 'Shell', shell).click()
  await page.waitForFunction((id) => document.querySelector('main code + code')?.textContent === id, shell)
}
const pickStyle = (page, id) => radio(page, 'Style', id).click().then(() => worn(page, id))

// Presses an entry of the sample app, by the way that each shell has at that width.
async function go(page, shell, entry, wide) {
  const link = (name) => page.getByRole('link', { name, exact: true })
  const inMenu = async (menu) => {
    await page.getByRole('button', { name: menu, exact: true }).click()
    await page.getByRole('menuitem', { name: entry, exact: true }).click()
  }
  const home = Object.keys(GROUPS).find((name) => GROUPS[name].includes(entry))
  if (shell === 'dock') return entry === 'Settings' || (!wide && entry === 'Roles') ? inMenu('More') : link(entry).click()
  if (!wide) {
    await page.getByRole('button', { name: 'Open menu' }).click()
    await settled(page.locator('aside'))
    return link(entry).click()
  }
  if (shell === 'topnav' && home) return inMenu(home)
  if (shell === 'rail' && entry !== 'Settings') await page.getByRole('button', { name: home ?? 'Main', exact: true }).click()
  return link(entry).click()
}

// Whether each brand in sight shows its whole text. The one of the closed menu may still be sliding away.
const brands = (page) =>
  page.evaluate(() => {
    const walk = document.createTreeWalker(document.querySelector('[data-slot=app-shell]'), NodeFilter.SHOW_TEXT)
    const found = []
    while (walk.nextNode()) {
      const node = walk.currentNode
      if (node.data !== 'Acme' || !node.parentElement.checkVisibility() || node.parentElement.closest('[inert]')) continue
      const range = document.createRange()
      range.selectNode(node)
      const text = range.getBoundingClientRect()
      const box = node.parentElement.getBoundingClientRect()
      if (text.right <= 0) continue
      found.push(text.width > 20 && text.width <= box.width + 1 && text.left >= 0 && text.right <= innerWidth)
    }
    return found
  })

for (const size of SIZES)
  test(`${size.join('x')}: in the seven shells every entry opens, and the brand is whole`, async (t) => {
    const page = await open(t, { size })
    const wide = size[0] >= 768
    for (const shell of SHELL_IDS) {
      await pick(page, shell)
      const seen = await brands(page)
      assert.ok(seen.length > 0 && seen.every(Boolean), `${shell}: ${seen}`)
      for (const entry of ENTRIES) {
        await go(page, shell, entry, wide)
        await title(page, entry)
      }
      assert.equal(await sideways(page), 0, shell)
    }
  })

test('the button of the sidebar hides it and brings it back, and the chosen style stays in sight', async (t) => {
  const page = await open(t, { size: [1024, 768] })
  await pickStyle(page, 'zen')
  for (const shell of ['docked', 'floating', 'inset', 'bare', 'rail']) {
    await pick(page, shell)
    for (const inert of [true, false]) {
      await page.getByRole('button', { name: 'Toggle sidebar' }).click()
      assert.equal(await page.locator('aside').evaluate((node) => node.inert), inert, shell)
      await settled(page.locator('.band'))
      const [row, strip] = await Promise.all([page.locator('.strips').boundingBox(), radio(page, 'Style', 'zen').boundingBox()])
      assert.ok(strip.x >= row.x - 1 && strip.x + strip.width <= row.x + row.width + 1, `${shell} ${inert}`)
    }
  }
})

test('a style never changes the shell, a shell never changes the style, and only the style is saved', async (t) => {
  const page = await open(t)
  assert.equal(await page.title(), 'App shell demo · Tetsu library')
  assert.equal(await chosen(page, 'Shell'), 'docked')
  for (const id of ALL_STYLES) {
    await pickStyle(page, id)
    assert.equal(await chosen(page, 'Shell'), 'docked')
  }
  await pickStyle(page, 'papel')
  for (const shell of SHELL_IDS.toReversed()) {
    await pick(page, shell)
    assert.equal(await shellOf(page), shell)
    assert.equal(await chosen(page, 'Shell'), shell)
    assert.equal(await styleOf(page), 'papel')
    assert.equal(await chosen(page, 'Style'), 'papel')
  }
  await pick(page, 'rail')
  await page.getByRole('button', { name: 'Switch to dark mode' }).click()
  await page.getByRole('button', { name: 'Switch to light mode' }).waitFor()
  await page.reload({ waitUntil: 'networkidle' })
  assert.equal(await chosen(page, 'Shell'), 'docked')
  assert.equal(await chosen(page, 'Style'), 'papel')
  assert.equal(await page.getByRole('button', { name: 'Switch to light mode' }).count(), 1)

  await pick(page, 'dock')
  await page.getByRole('link', { name: 'Back to the library' }).click()
  await page.waitForURL(`${BASE}/`)
  await page.locator('.fan').waitFor()
  assert.equal(await shellOf(page), undefined)
  assert.equal(await styleOf(page), 'papel')
})

test('Style and Shell are one Tab stop each, with the focus in sight, and the arrows choose in a circle', async (t) => {
  const page = await open(t)
  await page.getByRole('link', { name: 'Back to the library' }).focus()
  const ring = () => page.evaluate(() => getComputedStyle(document.activeElement).outlineWidth)
  await page.keyboard.press('Tab')
  assert.equal(await focused(page), 'docked')
  assert.equal(await ring(), '3px')
  // Some of these shells put the content in another place of the tree. The focus goes along.
  for (const shell of [...SHELL_IDS.slice(1), 'docked']) {
    await page.keyboard.press('ArrowRight')
    await page.waitForFunction((id) => document.activeElement.textContent === id && document.activeElement.ariaChecked === 'true', shell)
    assert.equal(await shellOf(page), shell)
    assert.equal(await ring(), '3px', shell)
  }
  await page.keyboard.press('ArrowLeft')
  await page.waitForFunction(() => document.activeElement.textContent === 'topnav')
  await page.keyboard.press('Tab')
  assert.equal(await focused(page), 'tetsu')
  assert.equal(await ring(), '3px')
  for (const id of ['vidrio', 'zen', 'bloque']) {
    await page.keyboard.press('ArrowRight')
    await worn(page, id)
    assert.equal(await focused(page), id)
  }
  assert.equal(await shellOf(page), 'topnav')
  await page.keyboard.press('Tab')
  assert.equal(await page.evaluate(() => !document.activeElement.closest('.band')), true, 'the band ends after Style')
})

for (const size of SIZES)
  test(`${size.join('x')}: the band fits, and the bar of dock leaves the end of the content free`, async (t) => {
    const page = await open(t, { size })
    for (const shell of SHELL_IDS) {
      await pick(page, shell)
      await page.waitForTimeout(400) // The sidebar slides, and the row beside it with it.
      const band = await page.evaluate(() => {
        const box = (node) => node.getBoundingClientRect()
        const row = document.querySelector('.strips')
        const strips = [...row.querySelectorAll('.strip')]
        return {
          narrow: strips.filter((node) => box(node).width < 44).length,
          // How much is in sight of the lips cut at each side. A side with none cut has to be an end of the row.
          cut: strips
            .map((node) => (Math.min(box(row).right, box(node).right) - Math.max(box(row).left, box(node).left)) / box(node).width)
            .filter((part) => part > 0.02 && part < 0.98),
          ends: [strips[0], strips.at(-1)].filter((node) => box(node).left >= box(row).left - 1 && box(node).right <= box(row).right + 1).length,
          small: [...document.querySelectorAll('.shells button')].filter((node) => box(node).width < 44 || box(node).height < 44).length,
          spilled: [...document.querySelectorAll('.shells button')].filter((node) => node.scrollWidth > node.clientWidth).length,
          lines: new Set([...document.querySelectorAll('.shells button')].map((node) => box(node).top)).size,
        }
      })
      assert.deepEqual([band.narrow, band.small, band.spilled], [0, 0, 0], shell)
      if (size[0] >= 360) assert.equal(band.lines, 1, shell)
      assert.equal(band.cut.length + band.ends, 2, `${shell}: ${JSON.stringify(band)}`)
      assert.ok(band.cut.every((part) => part > 0.2 && part < 0.8), `${shell}: ${band.cut}`)
    }
    await pick(page, 'dock')
    const [end, bar] = await page.evaluate(() => {
      const main = document.querySelector('main')
      main.scrollTo(0, main.scrollHeight)
      return [main.lastElementChild.lastElementChild.getBoundingClientRect().bottom, document.querySelector('nav').getBoundingClientRect().top]
    })
    assert.ok(end <= bar, `${end} ${bar}`)
  })

test('in the 23 styles, in light and dark, the brand and the band are whole', async (t) => {
  for (const size of [
    [1440, 900],
    [390, 844],
  ]) {
    const page = await open(t, { size })
    for (const id of ALL_STYLES) {
      await pickStyle(page, id)
      for (const shell of ['floating', 'rail', 'topnav']) {
        await pick(page, shell)
        assert.ok((await brands(page)).every(Boolean), `${id} ${shell}`)
        assert.equal(await sideways(page), 0, `${id} ${shell}`)
      }
      await page.getByRole('button', { name: /Switch to (dark|light) mode/ }).click()
    }
  }
})

test('a saved style never paints another one, nor its button of light and dark', async (t) => {
  const page = await open(t, {
    size: [390, 844],
    init: () => {
      if (location.protocol === 'about:') return
      localStorage.setItem('library-style', 'chicle')
      localStorage.setItem('library-mode', 'dark')
      window.frames_ = []
      const look = () => {
        const strip = document.querySelector('.strip[aria-checked=true]')
        const sun = document.querySelector('header .when-dark')
        if (strip && sun)
          window.frames_.push([strip.dataset.strip, document.documentElement.dataset.style, getComputedStyle(sun).display].join())
        requestAnimationFrame(look)
      }
      requestAnimationFrame(look)
    },
  })
  assert.deepEqual(await page.evaluate(() => [...new Set(window.frames_)]), ['chicle,chicle,contents'])
})

test('with the text at twice the size nothing of the band is lost', async (t) => {
  for (const size of [
    [1440, 900],
    [390, 844],
  ]) {
    const page = await open(t, { size })
    await page.evaluate(() => (document.documentElement.style.fontSize = '200%'))
    const spilled = await page
      .locator('.shells button, .band-row > a')
      .evaluateAll((nodes) => nodes.filter((node) => node.scrollWidth > node.clientWidth || node.getBoundingClientRect().right > innerWidth + 1).length)
    assert.equal(spilled, 0)
    assert.equal(await sideways(page), 0)
  }
})
