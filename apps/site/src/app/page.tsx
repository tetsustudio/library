import { VISUAL_STYLES, isStyleId } from '@tetsustudio/tokens'
import { CommandLine } from '@/components/copy-command'
import { Finder } from '@/components/finder'
import { ModeButton, ViewLink, ViewTitle } from '@/components/frame-controls'
import { LeafHead } from '@/components/leaf-head'
import { Showcase } from '@/components/showcase'
import { Strips } from '@/components/strips'
import { PARTS, viewScript } from '@/lib/parts'
import { reach } from '@/lib/reach'
import { ALL_STYLES } from '@/lib/styles'
import registry from '../../registry.json'

const PACKAGES = [
  {
    name: '@tetsustudio/tokens',
    what: `The CSS variable contract, ${ALL_STYLES.length} styles with light and dark palettes, Tailwind v4 mapping and a theme validator.`,
  },
  {
    name: '@tetsustudio/data-grid',
    what: 'Tables with a table and a spreadsheet mode (Glide), optimistic edits, realtime and presence through adapters.',
  },
  {
    name: '@tetsustudio/reader',
    what: 'PDF, EPUB and Markdown reader with progress, translation and OCR through adapters; assets served by your app.',
  },
  {
    name: '@tetsustudio/editor',
    what: 'Collaborative Markdown editor on Milkdown and Yjs, with image upload, spellcheck and a headless server entry.',
  },
  {
    name: '@tetsustudio/feedback-widget',
    what: 'A form or a floating button for bug reports and comments, with a masked screenshot and dictation, sent to the Tetsu feedback service.',
  },
  {
    name: '@tetsustudio/wiki',
    what: 'A client and React components that list and show the Markdown articles of the Tetsu wiki service.',
  },
]

// The other parts that the registry installs with each one: "button", from the address of its file.
const NEEDS = Object.fromEntries(
  registry.items.map((item) => [
    item.name,
    (item.registryDependencies ?? []).map((address) => address.replace(/^.*\/|\.json$/g, '')).join(', '),
  ]),
)

const ABOUT = Object.fromEntries(
  ALL_STYLES.map((id) => [id, isStyleId(id) ? VISUAL_STYLES[id].description.en : 'Gallery theme from style.tetsustudio.com.']),
)

// The server writes the default style and the home. This runs right after the strips, the head and the names, and
// marks in them the saved style and the open view before the first paint. React does the same when it starts.
const markScript = `(() => {
  const { style, anchor } = document.documentElement.dataset
  for (const strip of document.querySelectorAll('.strip')) {
    const chosen = strip.dataset.strip === style
    strip.setAttribute('aria-checked', chosen)
    strip.tabIndex = chosen ? 0 : -1
  }
  document.querySelector('[data-style-name]').textContent = style
  document.querySelector('[data-style-about]').textContent = ${JSON.stringify(ABOUT)}[style]
  if (anchor) for (const link of document.querySelectorAll('a[href="#' + anchor + '"]')) link.setAttribute('aria-current', 'page')
  ;(${reach})(document.querySelector('.strips'), 'instant')
})()`

// The open part, by address. The attribute is there before paint, and with it the part.
const openPart = `${PARTS.map((id) => `html[data-anchor='${id}'] .piece[id='${id}']`).join()}{display:grid}`

// The title depends on the anchor, which the server does not know: <ViewTitle> writes it.
export const metadata = { title: null }

// The window is a fan: the front cover, the strips of the styles and the back cover, with one leaf open among them.
export default function Home() {
  return (
    <div className="fan">
      <ViewTitle />
      <script dangerouslySetInnerHTML={{ __html: viewScript }} />
      <style dangerouslySetInnerHTML={{ __html: openPart }} />

      <header className="front site">
        <ViewLink to="" className="brand">
          Tetsu library
        </ViewLink>
        <h1>Components and tokens for every Tetsu app.</h1>
        <ViewLink to="start" className="cover-link">
          Start
        </ViewLink>
        <ModeButton />
      </header>

      <Strips>
        <ViewLink to="app-shell" className="cover-link site">
          App shell
        </ViewLink>
        <ViewLink to="packages" className="cover-link site">
          Packages
        </ViewLink>
      </Strips>

      <div className="back site">
        <a href="https://github.com/tetsustudio/library" className="cover-link minor">
          GitHub
        </a>
        <ViewLink to="packages" className="cover-link">
          Packages
        </ViewLink>
        <ViewLink to="app-shell" className="cover-link">
          App shell
        </ViewLink>
      </div>

      <main className="leaf">
        <LeafHead about={ABOUT} />
        <Finder />
        <script dangerouslySetInnerHTML={{ __html: markScript }} />

        <div className="scroll" data-scroller tabIndex={-1}>
          <Showcase needs={NEEDS} />

          <div id="start" className="page page-start site">
            <h2 data-view-title tabIndex={-1}>
              Start
            </h2>
            <p>
              Basic components install as source through a shadcn registry. Heavy pieces (tables, reader, editor) ship as npm
              packages and update with Dependabot. Everything reads the same CSS variables, so a style from{' '}
              <a href="https://style.tetsustudio.com">style.tetsustudio.com</a> themes all of it. Pick one of the{' '}
              {ALL_STYLES.length} styles.
            </p>
            <ol>
              <li>
                <span>1. Add the theme (Tailwind v4 app with shadcn set up)</span>
                <CommandLine command="npx shadcn@latest add https://library.tetsustudio.com/r/tetsu-theme.json" />
              </li>
              <li>
                <span>2. Pick a style on the html element</span>
                <CommandLine command={'<html data-style="tetsu" class="dark">'} />
              </li>
              <li>
                <span>3. Add components, or a gallery theme</span>
                <CommandLine command="npx shadcn@latest add https://library.tetsustudio.com/r/button.json" />
                <CommandLine command="@import '@tetsustudio/tokens/themes/vidrio.css';" />
              </li>
            </ol>
          </div>

          <div className="page page-back site">
            <div id="app-shell">
              <h2 data-view-title tabIndex={-1}>
                App shell
              </h2>
              <p>
                One block, seven app structures (docked, floating, inset, bare, rail, dock, topnav) keyed on{' '}
                <code>&lt;html data-shell&gt;</code>. Navigation, current path, link component and header slot come in as props.
              </p>
              <CommandLine command="npx shadcn@latest add https://library.tetsustudio.com/r/app-shell.json" />
              <a href="/app-shell">Open the live demo</a>
            </div>
            <div id="packages">
              <h2 data-view-title tabIndex={-1}>
                Packages
              </h2>
              {PACKAGES.map((p) => (
                <article key={p.name}>
                  <a href={`https://www.npmjs.com/package/${p.name}`}>{p.name}</a>
                  <p>{p.what}</p>
                  <CommandLine command={`npm install ${p.name}`} />
                </article>
              ))}
            </div>
            <footer>
              MIT · <a href="https://github.com/tetsustudio/library">github.com/tetsustudio/library</a> · registry at{' '}
              <a href="/r/registry.json">/r/registry.json</a>
            </footer>
          </div>
        </div>
      </main>
    </div>
  )
}
