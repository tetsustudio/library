import { strict as assert } from 'node:assert'
import { after, before, test } from 'node:test'
import { stripTable } from '../../scripts/strips.mjs'
import { PARTS } from '../../src/lib/parts.ts'
import { ALL_STYLES } from '../../src/lib/styles.ts'
import { BASE, focused, openPage, openSite, sideways, strip, worn } from './site.mjs'

const LAPTOPS = [
  [1440, 900],
  [1366, 657],
  [1280, 720],
  [1144, 720],
]
const PHONES = [
  // Not a size of the design: the narrowest phone, where the strips still have to be 44 px wide.
  [320, 568],
  [390, 844],
  [390, 664],
  [360, 740],
]

let site
before(async () => (site = await openSite()))
after(() => site?.close())

const open = (t, options) => openPage(t, site, options)
const boxes = (page) =>
  page.locator('.strip').evaluateAll((nodes) =>
    nodes.map((node) => {
      const { x, width } = node.getBoundingClientRect()
      return { id: node.dataset.strip, x: x + node.parentElement.parentElement.scrollLeft, width }
    }),
  )

// The names that do not fit in their strip, or that run under its mark.
const cutNames = (page) =>
  page.locator('.strip').evaluateAll((nodes) =>
    nodes
      .filter((node) => {
        const text = document.createRange()
        text.selectNode(node.querySelector('.strip-name').firstChild)
        const chosen = node.ariaChecked === 'true'
        const top = chosen ? node.getBoundingClientRect().top : node.querySelector('.strip-mark').getBoundingClientRect().bottom
        return text.getBoundingClientRect().top < top
      })
      .map((node) => node.dataset.strip),
  )

// The part, the cover and the title that are in sight.
const seen = (page) =>
  page.evaluate(() => ({
    parts: [...document.querySelectorAll('.piece')].filter((n) => n.offsetHeight > 0).map((n) => n.id),
    pages: [...document.querySelectorAll('.page')].filter((n) => n.offsetHeight > 0).map((n) => n.className.split(' ')[1]),
    title: document.title,
  }))
const VIEWS = {
  '/': { parts: PARTS, pages: [], title: 'Tetsu library' },
  '/#calendar': { parts: ['calendar'], pages: [], title: 'calendar · Tetsu library' },
  '/#start': { parts: [], pages: ['page-start'], title: 'Start · Tetsu library' },
  '/#app-shell': { parts: [], pages: ['page-back'], title: 'App shell · Tetsu library' },
  '/#packages': { parts: [], pages: ['page-back'], title: 'Packages · Tetsu library' },
  '/#nothing': { parts: PARTS, pages: [], title: 'Tetsu library' },
}

for (const size of [...LAPTOPS, ...PHONES]) {
  const phone = PHONES.includes(size)

  test(`${size.join('x')}: no style moves a strip, and nothing scrolls sideways`, async (t) => {
    const page = await open(t, { size })
    const start = await boxes(page)
    assert.deepEqual(
      start.map((box) => box.id),
      ALL_STYLES,
    )
    if (phone) {
      assert.ok(start.every((box) => box.width >= 44))
      const shown = size[0] / start[0].width
      assert.ok(shown % 1 > 0.25 && shown % 1 < 0.8, `a strip is always cut: ${shown}`)
    } else {
      // Every strip is in sight at once.
      const inside = await page.locator('.strip').evaluateAll((nodes) =>
        nodes.every((n) => n.getBoundingClientRect().left >= 0 && n.getBoundingClientRect().right <= innerWidth),
      )
      assert.ok(inside)
    }
    assert.deepEqual(await cutNames(page), [])
    for (const id of ALL_STYLES) {
      await strip(page, id).evaluate((node) => node.click())
      await worn(page, id)
      assert.equal(await sideways(page), 0, id)
      const now = await boxes(page)
      for (const [i, box] of now.entries()) {
        assert.ok(Math.abs(box.x - start[i].x) < 1 && Math.abs(box.width - start[i].width) < 0.1, `${id} moved ${box.id}`)
      }
      // The style may change the leaf, never the frame.
      const frame = await page.evaluate(() =>
        ['.brand', '.front h1', '.names h2', '.names dt', '.caption h3', '.caption code'].map((selector) => {
          const s = getComputedStyle(document.querySelector(selector))
          return [s.fontFamily.split(',')[0], s.letterSpacing, s.textTransform, Math.round(Number.parseFloat(s.fontSize) * 100)].join()
        }),
      )
      t.frame ??= frame
      assert.deepEqual(frame, t.frame, id)
      const name = await page.locator('[data-style-name]').evaluate((node) => {
        const box = node.closest('.leaf-head')
        return [node.textContent, box.scrollWidth - box.clientWidth]
      })
      assert.deepEqual(name, [id, 0])
    }
  })

  test(`${size.join('x')}: each view opens by its address, whole and without sideways scroll`, async (t) => {
    const page = await open(t, { size })
    for (const [path, view] of Object.entries(VIEWS)) {
      await page.goto('about:blank')
      await page.goto(BASE + path, { waitUntil: 'networkidle' })
      assert.deepEqual(await seen(page), view, path)
      assert.equal(await sideways(page), 0, path)
      const wide = await page.locator('.scroll').evaluate((node) => node.scrollWidth - node.clientWidth)
      assert.equal(wide, 0, path)
    }
  })
}

test('the strips wear the real colors of their styles, in light and dark', async (t) => {
  const page = await open(t)
  const rgb = (value) =>
    page.evaluate((color) => {
      const node = document.body.appendChild(document.createElement('i'))
      node.style.color = color
      const { color: found } = getComputedStyle(node)
      node.remove()
      return found
    }, value)
  const table = stripTable()
  for (const mode of ['light', 'dark']) {
    if (mode === 'dark') await page.getByRole('button', { name: 'Dark mode' }).click()
    for (const row of table) {
      await strip(page, row.id).evaluate((node) => node.click())
      await worn(page, row.id)
      const tokens = {
        ground: await rgb('var(--background)'),
        ink: await rgb('var(--foreground)'),
        accent: await rgb('var(--brand)'),
      }
      const expected = {}
      for (const key of Object.keys(tokens)) expected[key] = await rgb(row[mode][key])
      assert.deepEqual(tokens, expected, `${row.id} ${mode}`)
      const own = await strip(page, row.id).evaluate((node) => {
        const [back, mark] = [getComputedStyle(node), getComputedStyle(node.querySelector('.strip-mark'))]
        return { ground: back.backgroundColor, ink: back.color, accent: mark.backgroundColor }
      })
      assert.deepEqual(own, expected, `strip ${row.id} ${mode}`)
    }
  }
})

for (const size of [
  [1440, 900],
  [390, 844],
]) {
  test(`${size[0]}: links open the views, Back returns to each one, and the focus is never lost`, async (t) => {
    const page = await open(t, { size })
    const phone = size[0] === 390
    const inNames = async (name) => {
      if (phone) await page.getByRole('button', { name: 'Find a component' }).click()
      await page.getByRole('navigation', { name: 'Components' }).getByRole('link', { name, exact: true }).click()
    }
    await page.locator('.scroll').evaluate((node) => (node.scrollTop = 900))
    const steps = [
      ['/#calendar', () => inNames('calendar')],
      ['/#start', () => page.getByRole('link', { name: 'Start', exact: true }).click()],
      ['/#packages', () => (phone ? inNames('Packages') : page.locator('.back').getByRole('link', { name: 'Packages' }).click())],
      ['/#app-shell', () => (phone ? inNames('App shell') : page.locator('.back').getByRole('link', { name: 'App shell' }).click())],
      ['/#dialog', () => inNames('dialog')],
    ]
    const views = { ...VIEWS, '/#dialog': { parts: ['dialog'], pages: [], title: 'dialog · Tetsu library' } }
    for (const [path, press] of steps) {
      await press()
      assert.deepEqual(await seen(page), views[path], path)
      assert.equal(page.url(), BASE + path)
      assert.equal(await focused(page), views[path].title.split(' · ')[0])
      assert.deepEqual(
        await page.locator('[aria-current=page]:visible').evaluateAll((nodes) => [...new Set(nodes.map((n) => n.hash))]),
        [path.slice(1)],
        path,
      )
      if (phone) assert.equal(await page.locator('#names-panel').isVisible(), false)
    }
    for (const path of ['/#app-shell', '/#packages', '/#start', '/#calendar', '/']) {
      await page.goBack()
      await page.waitForFunction((title) => document.title === title, views[path].title)
      assert.deepEqual(await seen(page), views[path], path)
      // On Back the browser drops the focus for a few milliseconds, after the page has moved it: read it once settled.
      await page.waitForTimeout(100)
      assert.notEqual(await focused(page), 'BODY', path)
    }
    assert.equal(await page.locator('.scroll').evaluate((node) => node.scrollTop), 900, 'the home is where it was')
    await page.goForward()
    await page.waitForFunction(() => document.title.startsWith('calendar'))
    assert.deepEqual((await seen(page)).parts, ['calendar'])
  })
}

test('/app-shell and back: by its link, and with Back', async (t) => {
  const page = await open(t, { path: '/#app-shell' })
  await page.getByRole('link', { name: 'Open the live demo' }).click()
  await page.getByRole('heading', { name: 'Home' }).waitFor()
  await page.goBack()
  await page.waitForFunction(() => document.title === 'App shell · Tetsu library')
  assert.deepEqual(await seen(page), VIEWS['/#app-shell'])
})

test('/app-shell keeps its controls and shares the style and the mode with the library', async (t) => {
  const page = await open(t, { path: '/app-shell' })
  assert.equal(await page.evaluate(() => document.documentElement.classList.contains('dark')), false, 'the first visit is light')
  await strip(page, 'papel').click()
  await worn(page, 'papel')
  await page.getByRole('radio', { name: 'topnav' }).click()
  await page.goto(BASE, { waitUntil: 'networkidle' })
  assert.equal(await strip(page, 'papel').getAttribute('aria-checked'), 'true')
})

test('/#calendar never paints the home first, and a saved style never paints another one', async (t) => {
  const page = await open(t, {
    path: '/#calendar',
    init: () => {
      localStorage.setItem('library-style', 'chicle')
      localStorage.setItem('library-mode', 'dark')
      window.frames_ = []
      const look = () => {
        const parts = [...document.querySelectorAll('.piece')].filter((n) => n.offsetHeight > 0).map((n) => n.id)
        const name = document.querySelector('[data-style-name]')?.textContent
        const chosen = document.querySelector('.strip[aria-checked=true]')?.dataset.strip
        const { style } = document.documentElement.dataset
        if (parts.length || name) window.frames_.push([...parts, name, chosen, style, document.documentElement.className.includes('dark')].join())
        requestAnimationFrame(look)
      }
      requestAnimationFrame(look)
    },
  })
  const frames = await page.evaluate(() => [...new Set(window.frames_)])
  // The strips and the head can arrive before the parts do.
  assert.deepEqual(frames.filter((frame) => frame !== 'chicle,chicle,chicle,true'), ['calendar,chicle,chicle,chicle,true'])
})

// The links are in the page before React starts, and on a slow phone there is time to press one.
for (const [path, press, view] of [
  ['/', 'Start', '/#start'],
  ['/', 'calendar', '/#calendar'],
  ['/#calendar', 'Packages', '/#packages'],
]) {
  test(`${path}: ${press}, pressed before the page has started, opens when it does`, async (t) => {
    const page = await open(t)
    let release
    const held = new Promise((done) => (release = done))
    await page.route('**/_next/static/**/*.js', async (route) => {
      await held
      await route.continue()
    })
    await page.goto('about:blank')
    await page.goto(BASE + path, { waitUntil: 'commit' })
    await page.locator('.fan a', { hasText: new RegExp(`^${press}$`) }).filter({ visible: true }).first().click()
    assert.equal(page.url(), BASE + view)
    release()
    await page.waitForFunction((title) => document.title === title, VIEWS[view].title)
    await page.waitForTimeout(300)
    assert.deepEqual(await seen(page), VIEWS[view])
  })
}

test('ten loads leave no error in the console, in any view', async (t) => {
  const page = await open(t, {
    init: () => {
      if (location.protocol === 'about:') return
      localStorage.setItem('library-style', 'escritorio')
      localStorage.setItem('library-mode', 'dark')
    },
  })
  for (const path of ['/', '/#calendar', '/#start', '/#packages', '/#nothing', '/app-shell', '/', '/#toast', '/#app-shell', '/'])
    await page.goto('about:blank').then(() => page.goto(BASE + path, { waitUntil: 'networkidle' }))
})

test('what was typed in a part survives a change of style and of view', async (t) => {
  const page = await open(t, { path: '/#input' })
  const field = page.locator('#input input').first()
  await field.fill('kept')
  await strip(page, 'brasa').click()
  await worn(page, 'brasa')
  assert.equal(await field.inputValue(), 'kept')
  await page.getByRole('link', { name: 'Start', exact: true }).click()
  await page.getByRole('link', { name: 'All parts' }).click()
  await page.getByRole('button', { name: 'Dark mode' }).click()
  assert.equal(await field.inputValue(), 'kept')
  await page.goBack()
  await page.goBack()
  await page.waitForFunction(() => document.title.startsWith('input'))
  assert.equal(await field.inputValue(), 'kept')
})

test('the strips are one Tab stop, and the arrows choose in a circle', async (t) => {
  const page = await open(t)
  await page.getByRole('button', { name: 'Dark mode' }).focus()
  await page.keyboard.press('Tab')
  assert.equal(await focused(page), 'tetsu')
  await page.keyboard.press('ArrowRight')
  assert.equal(await focused(page), 'vidrio')
  await worn(page, 'vidrio')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('ArrowRight')
  assert.equal(await focused(page), 'bloque')
  await page.keyboard.press('ArrowLeft')
  await page.keyboard.press('ArrowUp')
  assert.equal(await focused(page), 'vidrio')
  await worn(page, 'vidrio')
  assert.equal(await page.locator('.strip[aria-checked=true]').count(), 1)
  assert.equal(await page.locator('.strip[tabindex="0"]').count(), 1)
  await page.keyboard.press('Tab')
  assert.equal(await focused(page), 'GitHub')
})

test('a strip pressed on a cover goes back to the last part, and adds nothing to the history', async (t) => {
  const page = await open(t, { path: '/#calendar' })
  await page.getByRole('link', { name: 'Start', exact: true }).click()
  const length = await page.evaluate(() => history.length)
  await strip(page, 'papel').click()
  await worn(page, 'papel')
  assert.deepEqual((await seen(page)).parts, ['calendar'])
  assert.equal(page.url(), `${BASE}/#calendar`)
  assert.equal(await focused(page), 'papel')
  assert.equal(await page.evaluate(() => history.length), length)
})

test('a style keeps the part in view in its place', async (t) => {
  const page = await open(t)
  await page.locator('#calendar').evaluate((node) => (node.parentElement.scrollTop = node.offsetTop - 40))
  for (const id of ['escritorio', 'zen', 'tetsu']) {
    await strip(page, id).click()
    await worn(page, id)
    const top = await page.locator('#calendar').evaluate((node) => node.offsetTop - node.parentElement.scrollTop)
    assert.ok(Math.abs(top - 40) < 60, `${id}: ${top}`)
  }
})

// The part stays still while the style passes under it (DSN-01). The styles with a smaller root draw a smaller part,
// so what is compared is where its place starts, right under the name of the style.
for (const size of [[360, 740], [375, 812], [390, 664], [390, 844], [430, 932], [600, 844], [1440, 900]]) {
  test(`${size.join('x')}: no style moves the open part`, async (t) => {
    const page = await openPage(t, site, { size, path: '/#calendar' })
    const top = () => page.locator('#calendar').evaluate((node) => Math.round(node.getBoundingClientRect().top))
    const first = await top()
    const moved = {}
    for (const id of ALL_STYLES) {
      await strip(page, id).click()
      await worn(page, id)
      const now = await top()
      if (now !== first) moved[id] = now - first
    }
    assert.deepEqual(moved, {})
  })
}

// A layer of a part lives outside of the leaf: it must not stay over the next view.
const LAYERS = [
  ['dialog', (page) => page.getByRole('button', { name: 'Open dialog' }).click(), '[role=dialog]'],
  ['drawer', (page) => page.getByRole('button', { name: 'Open drawer' }).click(), '[role=dialog]'],
  ['dropdown-menu', (page) => page.getByRole('button', { name: 'Open menu' }).click(), '[role=menu]'],
  ['popover', (page) => page.locator('#popover .spot button').first().click(), '[data-slot=popover-content]'],
  ['select', (page) => page.locator('#select .spot [data-slot=select-trigger]').first().click(), '[data-slot=select-content]'],
  ['combobox', (page) => page.getByRole('combobox', { name: 'Service' }).click(), '[data-slot=combobox-content]'],
  ['date-picker', (page) => page.locator('#date-picker').getByRole('button', { name: 'Open calendar' }).click(), '[data-slot=date-picker-content]'],
]
for (const [part, press, layer] of LAYERS) {
  test(`Back closes what ${part} opened and leaves the focus in the page`, async (t) => {
    const page = await open(t)
    await page.locator('.names').getByRole('link', { name: part, exact: true }).click()
    await press(page)
    await page.locator(layer).filter({ visible: true }).first().waitFor()
    await page.goBack()
    await page.waitForFunction(() => document.title === 'Tetsu library')
    await page.waitForFunction((layer) => ![...document.querySelectorAll(layer)].some((n) => n.checkVisibility()), layer)
    await page.waitForTimeout(300)
    assert.notEqual(await focused(page), 'BODY')
    assert.equal(await page.evaluate(() => getComputedStyle(document.body).pointerEvents), 'auto')
    await strip(page, 'papel').click()
    await worn(page, 'papel')
  })
}

test('390: a toast and then a dialog: both can be used', async (t) => {
  const page = await open(t, { size: [390, 844] })
  await page.getByRole('button', { name: 'Show toast' }).click()
  await page.locator('[data-slot=toast]').first().waitFor()
  await page.getByRole('button', { name: 'Open dialog' }).evaluate((node) => node.click())
  const dialog = page.getByRole('dialog', { name: 'Archive project' })
  await dialog.waitFor()
  await dialog.getByRole('button', { name: 'Cancel' }).click()
  await dialog.waitFor({ state: 'hidden' })
})

test('390: the panel of names opens over the leaf, closes with Escape and gives the focus back', async (t) => {
  const page = await open(t, { size: [390, 844] })
  const button = page.getByRole('button', { name: 'Find a component' })
  await button.click()
  const names = page.locator('#names-panel a:visible')
  assert.equal(await names.count(), PARTS.length + 2)
  for (const box of await names.evaluateAll((nodes) => nodes.map((n) => n.getClientRects()[0].height))) assert.ok(box > 0)
  await page.keyboard.press('Escape')
  await page.locator('#names-panel').waitFor({ state: 'hidden' })
  assert.equal(await focused(page), 'Find a component')
})

test('the first visit downloads no font that is not used', async (t) => {
  const fonts = []
  const context = await site.browser.newContext()
  t.after(() => context.close())
  const page = await context.newPage()
  page.on('request', (request) => request.resourceType() === 'font' && fonts.push(request.url()))
  await page.goto(BASE, { waitUntil: 'networkidle' })
  const loaded = await page.evaluate(() => [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family))
  const text = loaded.filter((family) => !family.startsWith('Lip '))
  assert.deepEqual([...new Set(text)].sort(), ['Golos Text', 'Inter', 'JetBrains Mono'], 'the frame, the style and the numbers of the table')
  assert.equal(new Set(fonts).size, fonts.length)
})

test('with storage blocked everything works, and the choice lasts while the page is open', async (t) => {
  const page = await open(t, {
    path: '/#calendar',
    init: () =>
      Object.defineProperty(window, 'localStorage', {
        get() {
          throw new DOMException('Access is denied for this document.', 'SecurityError')
        },
      }),
  })
  assert.deepEqual(await seen(page), VIEWS['/#calendar'])
  await strip(page, 'zen').click()
  await worn(page, 'zen')
  await page.getByRole('button', { name: 'Dark mode' }).click()
  await page.getByRole('link', { name: 'All parts' }).click()
  assert.deepEqual(await seen(page), VIEWS['/'])
})

test('without JavaScript the parts, Start, App shell and Packages are all in the page', async (t) => {
  const page = await open(t, { javaScriptEnabled: false })
  for (const name of PARTS) assert.ok(await page.locator(`.piece[id="${name}"]`).isVisible(), name)
  for (const id of ['start', 'app-shell', 'packages']) assert.ok(await page.locator(`#${id}`).isVisible(), id)
})

for (const size of [
  [1440, 900],
  [390, 844],
]) {
  test(`${size[0]}: with the text at 200% nothing of the frame is lost`, async (t) => {
    const page = await open(t, { size })
    await page.addStyleTag({ content: 'html{font-size:200%}' })
    assert.equal(await sideways(page), 0)
    const cut = await page.locator('.names, .caption, .front').evaluateAll((nodes) =>
      nodes.filter((n) => n.offsetHeight > 0 && n.scrollWidth > n.clientWidth + 1).map((n) => n.className),
    )
    assert.deepEqual(cut, [])
    assert.deepEqual(await cutNames(page), [])
    // The leaf still has room, and one part alone can be reached whole.
    assert.ok((await page.locator('.scroll').evaluate((n) => n.clientHeight)) > 60)
    await page.evaluate(() => (location.hash = 'calendar'))
    await page.waitForFunction(() => document.title.startsWith('calendar'))
    const part = await page.locator('#calendar').evaluate((n) => {
      const spot = n.querySelector('.spot')
      return [spot.clientHeight > 200, n.parentElement.scrollHeight >= n.offsetHeight, n.parentElement.scrollWidth - n.parentElement.clientWidth]
    })
    assert.deepEqual(part, [true, true, 0])
  })
}
