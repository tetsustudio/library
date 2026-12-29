import { ArrowRightIcon } from 'lucide-react'
import { CommandLine, CopyCommand } from '@/components/copy-command'
import { ViewLink } from '@/components/frame-controls'
import { ALL_STYLES } from '@/lib/styles'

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

// The front cover, open.
export function StartPage() {
  return (
    <div id="start" className="page page-start site">
      <h2 data-view-title tabIndex={-1}>
        Start
      </h2>
      <p>
        Basic components install as source through a shadcn registry. Heavy pieces (tables, reader, editor) ship as npm
        packages and update with Dependabot. Everything reads the same CSS variables, so a style from{' '}
        <a href="https://style.tetsustudio.com">style.tetsustudio.com</a> themes all of it. Pick one of the {ALL_STYLES.length}{' '}
        styles.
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
      <ViewLink to="app-shell" className="wide main">
        App shell
        <ArrowRightIcon aria-hidden />
      </ViewLink>
    </div>
  )
}

// The back cover, open: two sections, each one with its own address.
export function BackPage() {
  return (
    <div className="page page-back site">
      <div id="app-shell">
        <h2 data-view-title tabIndex={-1}>
          App shell
        </h2>
        <p>
          One block, seven app structures (docked, floating, inset, bare, rail, dock, topnav) keyed on{' '}
          <code>&lt;html data-shell&gt;</code>. Navigation, current path, link component and header slot come in as props.
        </p>
        <div className="alone">
          <CopyCommand command="npx shadcn@latest add https://library.tetsustudio.com/r/app-shell.json" />
        </div>
        <a href="/app-shell" className="wide">
          Open the live demo
          <ArrowRightIcon aria-hidden />
        </a>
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
        <span>MIT</span>
        <a href="https://github.com/tetsustudio/library">github.com/tetsustudio/library</a>
        <span>
          registry at <a href="/r/registry.json">/r/registry.json</a>
        </span>
      </footer>
    </div>
  )
}
