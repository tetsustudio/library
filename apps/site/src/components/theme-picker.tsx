'use client'

import { useEffect, useState } from 'react'
import { MoonIcon, SunIcon } from 'lucide-react'
import { VISUAL_STYLES, isStyleId } from '@tetsustudio/tokens'
import { Button } from '@/components/ui/button'
import { ALL_STYLES, GALLERY, MODE_KEY, STYLE_KEY, themeHref } from '@/lib/styles'

function apply(style: string, mode: string) {
  const root = document.documentElement
  root.dataset.style = style
  root.classList.toggle('dark', mode === 'dark')
  const href = themeHref(style)
  let link = document.getElementById('theme-css') as HTMLLinkElement | null
  if (!href) {
    link?.remove()
  } else {
    if (!link) {
      link = document.createElement('link')
      link.id = 'theme-css'
      link.rel = 'stylesheet'
      document.head.appendChild(link)
    }
    link.href = href
  }
  loadStyleFonts(style)
}

// App styles name the Google Fonts they need; a gallery theme imports its own.
function loadStyleFonts(style: string) {
  if (GALLERY.has(style) || !isStyleId(style)) return
  for (const id of VISUAL_STYLES[style].googleFonts ?? []) {
    const linkId = `font-${id}`
    if (document.getElementById(linkId)) continue
    const font = document.createElement('link')
    font.id = linkId
    font.rel = 'stylesheet'
    font.href = `https://fonts.googleapis.com/css2?family=${id
      .split('-')
      .map((w) => w[0].toUpperCase() + w.slice(1))
      .join('+')}&display=swap`
    document.head.appendChild(font)
  }
}

export function ThemePicker() {
  const [style, setStyle] = useState('tetsu')
  const [mode, setMode] = useState('dark')

  useEffect(() => {
    setStyle(localStorage.getItem(STYLE_KEY) || 'tetsu')
    setMode(localStorage.getItem(MODE_KEY) || 'dark')
    loadStyleFonts(localStorage.getItem(STYLE_KEY) || 'tetsu')
  }, [])

  const choose = (next: string, nextMode = mode) => {
    setStyle(next)
    setMode(nextMode)
    localStorage.setItem(STYLE_KEY, next)
    localStorage.setItem(MODE_KEY, nextMode)
    apply(next, nextMode)
  }

  return (
    <div className="flex items-center gap-2">
      <label className="sr-only" htmlFor="style-picker">
        Style
      </label>
      <select
        id="style-picker"
        value={style}
        onChange={(e) => choose(e.target.value)}
        className="h-9 rounded-md border border-input bg-surface px-2 text-sm"
      >
        {ALL_STYLES.map((id) => (
          <option key={id} value={id}>
            {id}
          </option>
        ))}
      </select>
      <Button
        variant="outline"
        size="icon"
        aria-label={mode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        onClick={() => choose(style, mode === 'dark' ? 'light' : 'dark')}
      >
        {mode === 'dark' ? <SunIcon /> : <MoonIcon />}
      </Button>
    </div>
  )
}
