'use client'

import { MoonIcon, SunIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { chooseStyle, toggleMode, useStyle } from '@/lib/style-store'
import { ALL_STYLES } from '@/lib/styles'

// The two controls of the shell demo, over the same choice as the strips of the home.
export function ThemePicker() {
  const { chosen, dark } = useStyle()

  return (
    <div className="flex items-center gap-2">
      <label className="sr-only" htmlFor="style-picker">
        Style
      </label>
      <select
        id="style-picker"
        value={chosen}
        onChange={(e) => chooseStyle(e.target.value)}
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
        aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
        onClick={toggleMode}
      >
        {dark ? <SunIcon /> : <MoonIcon />}
      </Button>
    </div>
  )
}
