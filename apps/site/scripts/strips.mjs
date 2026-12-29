// Writes src/app/strips.css: what each closed strip shows of its style. A style applies to the whole
// document, so a strip cannot read the tokens of a style that is not the chosen one. Colors, corners and
// fonts come from @tetsustudio/tokens through the same cascade as in the page. Run `npm run strips` after
// a change of tokens; test/strips.test.mjs fails if the file is old.
import { readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { pathToFileURL } from 'node:url'
import { GALLERY_THEMES, STYLE_IDS } from '@tetsustudio/tokens'

const require = createRequire(import.meta.url)
const css = (path) => readFileSync(require.resolve(`@tetsustudio/tokens/${path}`), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')

// The heading font of each style, as cut in src/app/fonts/strips: [family, weight, size factor].
// The factor makes the names look the same size. They are design decisions, not data of the package.
export const HEADINGS = {
  bloque: ['Archivo Black', 400, 0.82],
  brasa: ['Big Shoulders Display', 800, 1.18],
  caramelo: ['Fredoka', 600, 1],
  chicle: ['Anybody', 800, 0.86],
  consola: ['JetBrains Mono', 700, 0.92],
  dock: ['Bricolage Grotesque', 700, 1],
  escritorio: ['Silkscreen', 400, 0.74],
  hambre: ['Bricolage Grotesque', 600, 1],
  isla: ['Geist', 600, 1],
  laca: ['Bodoni Moda', 600, 1],
  lamina: ['Manrope', 700, 1],
  mosaico: ['Plus Jakarta Sans', 800, 0.92],
  musgo: ['Piazzolla', 500, 1.08],
  origami: ['M PLUS Rounded 1c', 900, 0.95],
  original: ['Nunito', 700, 1],
  papel: ['Newsreader', 500, 1.12],
  plano: ['Archivo', 500, 1],
  recto: ['Inter', 600, 1],
  revista: ['Newsreader', 500, 1.12],
  riel: ['IBM Plex Sans', 600, 1],
  tetsu: ['Inter', 600, 1],
  vidrio: ['Funnel Display', 500, 1],
  zen: ['Instrument Serif', 400, 1.2],
}

// Every declaration of the blocks with exactly this selector.
function declared(text, selector) {
  const found = {}
  for (const [, selectors, body] of text.matchAll(/([^{};]+)\{([^{}]*)\}/g)) {
    if (!selectors.split(',').some((s) => s.trim() === selector)) continue
    for (const [, name, value] of body.matchAll(/([\w-]+)\s*:\s*([^;]+);/g)) found[name] = value.trim()
  }
  return found
}

export function stripTable() {
  const base = css('base.css')
  const styles = css('styles.css')
  const palettes = css('palettes.css')
  return [...new Set([...STYLE_IDS, ...GALLERY_THEMES])].sort().map((id) => {
    const heading = HEADINGS[id]
    if (!heading) throw new Error(`${id}: a new style needs its heading font in scripts/strips.mjs`)
    const own = `html[data-style='${id}']`
    const theme = GALLERY_THEMES.includes(id) ? css(`themes/${id}.css`) : ''
    // The order of the cascade: the layered tokens first, then the theme file, which has no layer.
    const tokens = (dark) => ({
      ...declared(base, ':root'),
      ...declared(styles, ':root'),
      ...(dark && declared(base, '.dark')),
      ...declared(styles, own),
      ...declared(palettes, own),
      ...(dark && declared(palettes, `${own}.dark`)),
      ...declared(theme, own),
      ...(dark && declared(theme, `${own}.dark`)),
    })
    const colors = (t) => ({ ground: t['--background'], ink: t['--foreground'], accent: t['--brand'] })
    const light = tokens(false)
    return {
      id,
      light: colors(light),
      dark: colors(tokens(true)),
      corner: light['--shape-full'],
      font: light['--font-heading'],
      heading,
      // How much the style changes the size of the root, and with it every rem.
      root: Number.parseFloat(light['font-size'] ?? '100%') / 100,
    }
  })
}

const block = (selector, vars) =>
  `${selector} {\n${Object.entries(vars)
    .map(([name, value]) => `  --${name}: ${value};\n`)
    .join('')}}\n`
const slug = (family) => family.toLowerCase().replaceAll(' ', '-')

export function stripsCss(table) {
  // One file per family: a style that asks for another weight of the same family gets this one.
  const fonts = [...new Set(table.map(({ heading: [family] }) => family))].map(
    (family) => `@font-face {
  font-family: 'Lip ${family}';
  font-weight: 1 1000;
  font-display: swap;
  src: url('./fonts/strips/${slug(family)}.woff2') format('woff2');
  unicode-range: U+61-65, U+67-69, U+6b-76, U+7a;
}
`,
  )
  const color = ({ ground, ink, accent }) => ({ 'strip-ground': ground, 'strip-ink': ink, 'strip-accent': accent })
  const strips = table.flatMap(({ id, light, dark, corner, font, heading: [family, weight, size], root }) => [
    block(`[data-strip='${id}'],\nhtml[data-style='${id}'] .leaf`, {
      ...color(light),
      'strip-corner': corner,
      // Only a system font behind it: a web font there would be downloaded for a name that never needs it.
      'strip-font': `'Lip ${family}', ${/(?:sans-serif|serif|monospace)(?=\)?$)/.exec(font)[0]}`,
      'strip-weight': weight,
      'strip-size': size,
    }),
    block(`.dark [data-strip='${id}'],\nhtml[data-style='${id}'].dark .leaf`, color(dark)),
    ...(root === 1 ? [] : [block(`html[data-style='${id}']`, { 'site-rem': `calc(1rem / ${root})` })]),
  ])
  return [
    '/* Generated by scripts/strips.mjs from @tetsustudio/tokens. Do not edit: run `npm run strips`. */\n',
    ...fonts,
    block(':root', { 'strip-count': table.length, 'site-rem': '1rem' }),
    ...strips,
  ].join('\n')
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  writeFileSync('src/app/strips.css', stripsCss(stripTable()))
}
