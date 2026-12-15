import { strict as assert } from 'node:assert'
import { existsSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import {
  COLOR_THEME_PRESETS,
  GALLERY_THEMES,
  OPTIONAL_THEME_VARIABLES,
  REQUIRED_THEME_VARIABLES,
  SHELL_IDS,
  styleShell,
  STYLE_IDS,
  VISUAL_STYLES,
  contrastRatio,
  isShellId,
  parseThemeCss,
  readableOn,
  validateTheme,
} from '../dist/index.js'

test('every palette meets AA contrast', () => {
  for (const p of COLOR_THEME_PRESETS) {
    assert.ok(contrastRatio(p.foreground, p.background) >= 4.5, `${p.style}/${p.id} fg on bg`)
    assert.ok(contrastRatio(p.foreground, p.surface) >= 4.5, `${p.style}/${p.id} fg on surface`)
    assert.ok(contrastRatio(p.accent, p.surface) >= 3, `${p.style}/${p.id} accent on surface`)
    assert.ok(contrastRatio(readableOn(p.accent), p.accent) >= 4.5, `${p.style}/${p.id} text on accent`)
  }
})

test('every style has a light and dark default palette', () => {
  for (const id of STYLE_IDS) {
    const { defaultFamily } = VISUAL_STYLES[id]
    for (const mode of ['light', 'dark']) {
      assert.ok(
        COLOR_THEME_PRESETS.some((p) => p.style === id && p.id === `${defaultFamily}-${mode}`),
        `${id} ${mode}`,
      )
    }
  }
})

test('generated palettes.css passes the contract for every style', () => {
  const css = readFileSync('dist/css/palettes.css', 'utf8')
  for (const id of STYLE_IDS) {
    assert.deepEqual(validateTheme(parseThemeCss(css, id)), [], id)
  }
})

test('validator reports missing variables and low contrast', () => {
  const css = `
    html[data-style='x'] { --background: #ffffff; --surface: #ffffff; --foreground: #777777; --brand: #ffffff; }
    html[data-style='x'].dark { --background: #000000; }
  `
  const problems = validateTheme(parseThemeCss(css, 'x')).map((p) => `${p.mode}: ${p.message}`)
  assert.ok(problems.includes('light: missing --brand-foreground'))
  assert.ok(problems.some((m) => m.startsWith('light: --foreground on --background contrast')))
  assert.ok(problems.some((m) => m.startsWith('light: --brand on --surface contrast')))
})

test('validator requires a dark block', () => {
  const css = `html[data-style='y'] { --background:#fff; --surface:#fff; --foreground:#000; --brand:#1d4ed8; --brand-foreground:#fff; }`
  const problems = validateTheme(parseThemeCss(css, 'y'))
  assert.deepEqual(problems.map((p) => p.mode), ['dark'])
})

test('required variables are the five base tones', () => {
  assert.deepEqual([...REQUIRED_THEME_VARIABLES], [
    '--background', '--surface', '--foreground', '--brand', '--brand-foreground',
  ])
})

test('package exports point at built files', () => {
  const pkg = JSON.parse(readFileSync('package.json', 'utf8'))
  for (const [key, target] of Object.entries(pkg.exports)) {
    const file = (typeof target === 'string' ? target : target.import).replace('*', 'tetsu.css')
    assert.ok(existsSync(file), `${key} -> ${file}`)
  }
})

test('every gallery theme passes the contract', () => {
  assert.ok(GALLERY_THEMES.length >= 14)
  for (const id of GALLERY_THEMES) {
    const css = readFileSync(`dist/themes/${id}.css`, 'utf8')
    assert.deepEqual(validateTheme(parseThemeCss(css, id)), [], id)
  }
})

test('shell ids and the shell of every style', () => {
  assert.deepEqual([...SHELL_IDS], ['docked', 'floating', 'inset', 'bare', 'rail', 'dock', 'topnav'])
  assert.ok(isShellId('rail'))
  assert.ok(!isShellId('sidebar'))
  const expected = {
    original: 'docked', recto: 'docked', papel: 'docked', bloque: 'docked', caramelo: 'docked',
    tetsu: 'docked', vidrio: 'docked',
    isla: 'floating', lamina: 'inset', riel: 'rail', dock: 'dock', chicle: 'topnav',
    consola: 'topnav', revista: 'topnav', mosaico: 'topnav', zen: 'bare', escritorio: 'floating',
  }
  assert.deepEqual(Object.fromEntries(STYLE_IDS.map((id) => [id, VISUAL_STYLES[id].shell])), expected)
})

test('a style without shell falls back to docked', () => {
  assert.equal(styleShell(undefined), 'docked')
  assert.equal(styleShell({}), 'docked')
  assert.equal(styleShell({ shell: 'nope' }), 'docked')
  assert.equal(styleShell(VISUAL_STYLES.riel), 'rail')
})

test('shell surface variables are optional contract and set where the style needs them', () => {
  for (const v of ['--shell-header', '--shell-header-foreground', '--shell-active', '--shell-active-foreground']) {
    assert.ok(OPTIONAL_THEME_VARIABLES.includes(v), v)
  }
  const css = readFileSync('dist/css/styles.css', 'utf8')
  const block = (id) => css.slice(css.indexOf(`/* shell surfaces: ${id} */`))
  assert.match(block('chicle'), /--shell-header:\s*var\(--brand\)/)
  for (const id of ['isla', 'riel', 'escritorio']) assert.match(block(id), /--shell-active:/, id)
})

test('the ten shell styles are app styles', () => {
  for (const id of ['isla', 'lamina', 'riel', 'dock', 'chicle', 'consola', 'revista', 'mosaico', 'zen', 'escritorio']) {
    assert.ok(STYLE_IDS.includes(id), id)
    assert.ok(VISUAL_STYLES[id].accentIsPrimary, `${id} accent is primary`)
  }
  for (const id of ['riel', 'consola']) assert.equal(VISUAL_STYLES[id].defaultMode, 'dark', id)
})

test('every style block exists in styles.css and palette families are unique', () => {
  const css = readFileSync('dist/css/styles.css', 'utf8')
  for (const id of STYLE_IDS) {
    if (id !== 'original') assert.ok(css.includes(`html[data-style='${id}']`), id)
  }
  const families = COLOR_THEME_PRESETS.map((p) => `${p.style}/${p.id}`)
  assert.equal(new Set(families).size, families.length)
})

// The CSS of the styles, as the browser merges it: every rule that targets exactly
// `html[data-style='<style>']` (or its `:not(.dark)` light variant), a later rule winning.
const stylesCss = readFileSync(new URL('../dist/css/styles.css', import.meta.url), 'utf8').replace(
  /\/\*[\s\S]*?\*\//g,
  '',
)
const baseCss = readFileSync(new URL('../dist/css/base.css', import.meta.url), 'utf8')

function declarations(selector) {
  const found = new Map()
  for (const [, selectors, body] of stylesCss.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (!selectors.split(',').some((part) => part.trim() === selector)) continue
    for (const declaration of body.split(';')) {
      const colon = declaration.indexOf(':')
      if (colon > 0) found.set(declaration.slice(0, colon).trim(), declaration.slice(colon + 1).trim())
    }
  }
  return found
}

function mix(foreground, background, percent) {
  const channel = (hex, start) => parseInt(hex.slice(start, start + 2), 16)
  const value = (start) =>
    Math.round((channel(foreground, start) * percent + channel(background, start) * (100 - percent)) / 100)
      .toString(16)
      .padStart(2, '0')
  return `#${value(1)}${value(3)}${value(5)}`
}

function resolve(palette, name) {
  const base = declarations(`html[data-style='${palette.style}']`)
  const light = palette.mode === 'light' ? declarations(`html[data-style='${palette.style}']:not(.dark)`) : new Map()
  const fallback = baseCss.match(new RegExp(`${name}: ([^;]+);`))?.[1]
  const value = light.get(name) ?? base.get(name) ?? declarations(':root').get(name) ?? fallback
  const tone = { background: palette.background, foreground: palette.foreground, 'muted-foreground': null }
  const mixed = value?.match(/color-mix\(in srgb, var\(--foreground\) (\d+)%, var\(--background\)\)/)
  if (mixed) return mix(palette.foreground, palette.background, Number(mixed[1]))
  const reference = value?.match(/^var\(--([a-z-]+)\)$/)?.[1]
  if (reference && reference in tone) return tone[reference] ?? resolve(palette, `--${reference}`)
  if (value?.startsWith('#')) return value
  throw new Error(`cannot resolve ${name} (${value}) for ${palette.style}/${palette.id}`)
}

test('secondary text meets AA on the background and the surface of every palette', () => {
  for (const p of COLOR_THEME_PRESETS) {
    if (p.mutedMix) continue
    const muted = resolve(p, '--muted-foreground')
    assert.ok(contrastRatio(muted, p.background) >= 4.5, `${p.style}/${p.id} muted on bg`)
    assert.ok(contrastRatio(muted, p.surface) >= 4.5, `${p.style}/${p.id} muted on surface`)
  }
})

// Original keeps the default white thumb on purpose.
test('the off switch thumb shows on its track in every palette but original', () => {
  for (const p of COLOR_THEME_PRESETS.filter((palette) => palette.style !== 'original')) {
    const thumb = resolve(p, '--switch-thumb-off')
    const track = resolve(p, '--input')
    assert.ok(contrastRatio(thumb, track) >= 3, `${p.style}/${p.id} thumb ${thumb} on track ${track}`)
  }
})
