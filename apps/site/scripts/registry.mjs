// Writes registry.json (the shadcn registry manifest) from registry/ui/*.tsx,
// registry/lib/*.ts and registry/blocks/<name>/:
// npm dependencies and sibling items come from each file's imports, so the
// manifest never drifts from the code. `shadcn build` then emits public/r/*.json.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'

const BASE = 'https://library.tetsustudio.com/r'
const VERSIONS = {
  '@ui-sdk/react': '@ui-sdk/react@0.1.0-beta.5',
  'class-variance-authority': 'class-variance-authority@^0.7.1',
  cn: 'cn@^0.4.0',
  'lucide-react': 'lucide-react@^1.16.0',
  '@tetsustudio/tokens': '@tetsustudio/tokens@^0.3.0',
}
const BLOCK_TITLES = { 'app-shell': 'App shell' }
const BLOCK_DESCRIPTIONS = {
  'app-shell': 'Seven app structures (docked, floating, inset, bare, rail, dock, topnav) keyed on <html data-shell>, with navigation, mobile drawer and header slot passed as props.',
}
const TITLES = {
  'date-picker': 'Date picker',
  'dropdown-menu': 'Dropdown menu',
  'input-group': 'Input group',
  'labeled-switch': 'Labeled switch',
  'number-field': 'Number field',
  'radio-group': 'Radio group',
  'skeleton-text': 'Skeleton text',
  'toggle-group': 'Toggle group',
}
const LIB_DESCRIPTIONS = {
  'field-trigger': 'Shared classes for fields that open a popover (combobox, date picker), matching the select trigger.',
}

// Stacking and motion of the toast region (ui-sdk sets the --toast-* variables).
const TOAST_CSS = {
  "[data-slot='toast-region']": {
    position: 'fixed', top: '1rem', left: '50%', 'z-index': '100',
    width: 'min(356px, calc(100vw - 2rem))', height: 'var(--toast-front-height)', translate: '-50% 0',
  },
  "[data-slot='toast-region'][data-expanded]": {
    height: 'calc(var(--toast-stack-height) + (var(--toast-count) - 1) * 12px)',
  },
  "[data-slot='toast']": {
    '--y': 'calc(var(--toast-index) * 12px)', position: 'absolute', 'inset-inline': '0', top: '0',
    'z-index': 'calc(100 - var(--toast-index))', overflow: 'hidden', height: 'var(--toast-height)',
    translate: 'var(--toast-swipe-x, 0px) calc(var(--y) + var(--toast-swipe-y, 0px))',
    scale: 'calc(1 - var(--toast-index) * 0.05)', 'transition-property': 'translate, scale, opacity, height',
    'transition-duration': '400ms', 'user-select': 'none',
  },
  "[data-slot='toast']:not([data-front], [data-expanded])": { height: 'var(--toast-front-height)' },
  "[data-slot='toast'][data-expanded]": { '--y': 'calc(var(--toast-offset) + var(--toast-index) * 12px)', scale: '1' },
  "[data-slot='toast'][data-starting-style], [data-slot='toast'][data-swiping]": { transition: 'none' },
  "[data-slot='toast'][data-starting-style][data-front]": { '--y': '-100%' },
  "[data-slot='toast']:is([data-starting-style]:not([data-front]), [data-ending-style])": { opacity: '0' },
  '@media (prefers-reduced-motion: reduce)': { "[data-slot='toast']": { 'transition-property': 'opacity' } },
}

// npm dependencies and sibling ui items of a source, from its imports. Relative imports
// are the item's own files.
function scan(file, src, deps, siblings) {
  const imports = [...src.matchAll(/from '([^']+)'/g)].map(m => m[1])
  for (const spec of imports) {
    if (spec === 'react' || spec.startsWith('./')) continue
    const sibling = spec.match(/^@\/(?:components\/ui|lib)\/(.+)$/)
    if (sibling) { siblings.add(`${BASE}/${sibling[1]}.json`); continue }
    const pkg = spec.startsWith('@') ? spec.split('/').slice(0, 2).join('/') : spec.split('/')[0]
    if (!VERSIONS[pkg]) throw new Error(`${file}: no pinned version for ${pkg}`)
    deps.add(VERSIONS[pkg])
  }
}

const files = readdirSync('registry/ui').filter(f => f.endsWith('.tsx')).sort()
const items = files.map(file => {
  const name = file.replace(/\.tsx$/, '')
  const src = readFileSync(`registry/ui/${file}`, 'utf8')
  const deps = new Set()
  const siblings = new Set()
  scan(file, src, deps, siblings)
  return {
    name,
    type: 'registry:ui',
    title: TITLES[name] ?? name[0].toUpperCase() + name.slice(1),
    description: `Tetsu ${name} on @ui-sdk/react, styled with the @tetsustudio/tokens variables.`,
    dependencies: [...deps].sort(),
    ...(siblings.size ? { registryDependencies: [...siblings].sort() } : {}),
    files: [{ path: `registry/ui/${file}`, type: 'registry:ui' }],
    ...(name === 'toast' ? { css: { '@layer components': TOAST_CSS } } : {}),
  }
})

// Libs: registry/lib/<name>.ts becomes a registry:lib item installed at lib/<name>.ts.
for (const file of readdirSync('registry/lib').filter(f => f.endsWith('.ts')).sort()) {
  const name = file.replace(/\.ts$/, '')
  const deps = new Set()
  const siblings = new Set()
  scan(file, readFileSync(`registry/lib/${file}`, 'utf8'), deps, siblings)
  items.push({
    name,
    type: 'registry:lib',
    title: TITLES[name] ?? name,
    description: LIB_DESCRIPTIONS[name] ?? `Tetsu ${name} helper.`,
    dependencies: [...deps].sort(),
    ...(siblings.size ? { registryDependencies: [...siblings].sort() } : {}),
    files: [{ path: `registry/lib/${file}`, type: 'registry:lib', target: `lib/${file}` }],
  })
}

// Blocks: registry/blocks/<name>/* becomes one registry:block item installed under
// components/<name>/. Hooks (use-*.ts) are typed registry:hook.
for (const name of readdirSync('registry/blocks').sort()) {
  const dir = `registry/blocks/${name}`
  const deps = new Set()
  const siblings = new Set()
  const blockFiles = readdirSync(dir).sort().map(file => {
    scan(`${name}/${file}`, readFileSync(`${dir}/${file}`, 'utf8'), deps, siblings)
    return {
      path: `${dir}/${file}`,
      type: file.startsWith('use-') ? 'registry:hook' : 'registry:component',
      target: `components/${name}/${file}`,
    }
  })
  items.push({
    name,
    type: 'registry:block',
    title: BLOCK_TITLES[name] ?? name,
    description: BLOCK_DESCRIPTIONS[name] ?? `Tetsu ${name} block.`,
    dependencies: [...deps].sort(),
    registryDependencies: [...siblings].sort(),
    files: blockFiles,
  })
}

items.push({
  name: 'tetsu-theme',
  type: 'registry:style',
  title: 'Tetsu theme',
  description: 'Installs @tetsustudio/tokens and wires its CSS variables into Tailwind v4. Pick a style with <html data-style="...">.',
  dependencies: ['@tetsustudio/tokens', 'tw-animate-css'],
  registryDependencies: [],
  css: {
    "@import '@tetsustudio/tokens/css'": {},
    "@import '@tetsustudio/tokens/tailwind.css'": {},
    "@import 'tw-animate-css'": {},
  },
  files: [],
})

writeFileSync('registry.json', JSON.stringify({
  $schema: 'https://ui.shadcn.com/schema/registry.json',
  name: 'tetsu',
  homepage: 'https://library.tetsustudio.com',
  items,
}, null, 2) + '\n')
console.log(`registry.json: ${items.length} items`)
