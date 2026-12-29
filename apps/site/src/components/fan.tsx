import type { ReactNode } from 'react'
import { VISUAL_STYLES, isStyleId } from '@tetsustudio/tokens'
import { Finder } from '@/components/finder'
import { ModeButton, ViewLink } from '@/components/frame-controls'
import { LeafHead } from '@/components/leaf-head'
import { Strips } from '@/components/strips'
import { lostScript, viewScript } from '@/lib/parts'
import { reach } from '@/lib/reach'
import { ALL_STYLES } from '@/lib/styles'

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
  const name = document.querySelector('[data-style-name]')
  if (name) {
    name.textContent = style
    document.querySelector('[data-style-about]').textContent = ${JSON.stringify(ABOUT)}[style]
  }
  if (anchor) for (const link of document.querySelectorAll('a[href="/#' + anchor + '"]')) link.setAttribute('aria-current', 'page')
  ;(${reach})(document.querySelector('.strips'), 'instant')
})()`

// The window is a fan: the front cover, the strips of the styles and the back cover, with one leaf open among them.
// `children` is what the leaf holds. `lost` is for an address that does not exist, where no style is on show.
export function Fan({ lost, children }: { lost?: boolean; children: ReactNode }) {
  return (
    <div className="fan">
      <script dangerouslySetInnerHTML={{ __html: lost ? lostScript : viewScript }} />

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
        <LeafHead about={lost ? undefined : ABOUT} />
        <Finder />
        <script dangerouslySetInnerHTML={{ __html: markScript }} />
        <div className="scroll" data-scroller tabIndex={-1}>
          {children}
        </div>
      </main>
    </div>
  )
}
