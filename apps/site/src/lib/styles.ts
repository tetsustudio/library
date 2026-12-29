import { GALLERY_THEMES, STYLE_IDS } from '@tetsustudio/tokens'

// Every style the site can show: the app styles built into the tokens package
// and the gallery themes (loaded as /themes/<id>.css when picked).
export const ALL_STYLES = [...new Set<string>([...STYLE_IDS, ...GALLERY_THEMES])].sort()
export const GALLERY = new Set<string>(GALLERY_THEMES)
export const STYLE_KEY = 'library-style'
export const MODE_KEY = 'library-mode'
export const DEFAULT_STYLE = 'tetsu'

// A browser can block storage, and then even touching localStorage throws. The site
// keeps working: the choice lasts until the page is closed.
export function save(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  } catch {}
}

// Only gallery themes have a stylesheet of their own; the app styles come with the tokens.
export const themeHref = (style: string) => (GALLERY.has(style) ? `/themes/${style}.css` : null)

// Google Fonts that no stylesheet asks for: gallery themes import their own, except
// vidrio, and the app styles only name them. Each entry lists every weight the style
// uses; without a list Google sends 400 alone and the browser fakes the bold.
const STYLE_FONTS: Record<string, string[]> = {
  vidrio: ['Funnel+Display:wght@300..800', 'Funnel+Sans:wght@300..800', 'Martian+Mono:wght@400;500'],
  isla: ['Geist:wght@400..700'],
  lamina: ['Manrope:wght@400..800'],
  riel: ['IBM+Plex+Sans:wght@400;500;600'],
  dock: ['Bricolage+Grotesque:opsz,wght@12..96,400..800'],
  revista: ['Inter+Tight:wght@400;500;600'],
  mosaico: ['Plus+Jakarta+Sans:wght@400..800'],
  zen: ['Geist:wght@400..700', 'Instrument+Serif'],
  escritorio: ['Space+Mono:wght@400;700', 'Silkscreen'],
}

export const fontsHref = (style: string) =>
  Object.hasOwn(STYLE_FONTS, style)
    ? `https://fonts.googleapis.com/css2?${STYLE_FONTS[style].map((family) => `family=${family}&`).join('')}display=swap`
    : null

export const themeLinkId = (style: string) => `theme-${style}`

// Runs before paint so the page never flashes the default style. A saved style that no longer
// exists opens the default one.
export const bootScript = `(() => {
  const read = (key, fallback) => {
    try {
      return localStorage.getItem(key) || fallback
    } catch {
      return fallback
    }
  }
  const saved = read('${STYLE_KEY}', '')
  const style = ${JSON.stringify(ALL_STYLES)}.includes(saved) ? saved : '${DEFAULT_STYLE}'
  const root = document.documentElement
  root.dataset.style = style
  root.classList.toggle('dark', read('${MODE_KEY}', 'light') === 'dark')
  if (${JSON.stringify(GALLERY_THEMES)}.includes(style)) {
    const link = document.createElement('link')
    link.id = '${themeLinkId('')}' + style
    link.rel = 'stylesheet'
    link.href = '/themes/' + style + '.css'
    document.head.appendChild(link)
  }
})()`
