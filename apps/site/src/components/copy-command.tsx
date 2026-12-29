'use client'

import { useRef, useState } from 'react'
import { CheckIcon, CircleXIcon, CopyIcon } from 'lucide-react'

const BUTTON = {
  rest: { label: 'Copy command', icon: CopyIcon },
  copied: { label: 'Copied', icon: CheckIcon },
  failed: { label: 'Could not copy', icon: CircleXIcon },
}

export function CopyCommand({ command }: { command: string }) {
  const [state, setState] = useState<keyof typeof BUTTON>('rest')
  const code = useRef<HTMLElement>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const { label, icon: Icon } = BUTTON[state]
  const failed = state === 'failed'

  async function copy() {
    clearTimeout(timer.current)
    // A second failure has to be announced again, so the first note goes away before the new try.
    if (failed) setState('rest')
    try {
      await navigator.clipboard.writeText(command)
      setState('copied')
      timer.current = setTimeout(() => setState('rest'), 1400)
    } catch {
      // Blocked by the browser, or a page without https. The reader can still copy by hand.
      setState('failed')
      if (code.current) getSelection()?.selectAllChildren(code.current)
    }
  }

  return (
    <div className="command">
      <code ref={code}>{command}</code>
      <button type="button" aria-label={label} onClick={copy}>
        <Icon />
      </button>
      {failed && <p role="alert">Could not copy. The command is selected: copy it by hand.</p>}
    </div>
  )
}
