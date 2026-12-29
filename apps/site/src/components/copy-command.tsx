'use client'

import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { CheckIcon, CircleXIcon, CopyIcon } from 'lucide-react'
import { useView } from '@/lib/view-store'

const BUTTON = {
  rest: { label: 'Copy command', icon: CopyIcon },
  copied: { label: 'Copied', icon: CheckIcon },
  failed: { label: 'Could not copy', icon: CircleXIcon },
}
const REST: { state: keyof typeof BUTTON; attempt: number } = { state: 'rest', attempt: 0 }

// The note of a failed copy says that its command is selected. The next try, here or in another
// button, takes the selection away, so it takes the note away too.
let dropNote = () => {}

// A command and the button that copies it. The place where it goes lays them out (frame.css).
// `describedBy` is the id of what the command installs; without one, the command itself describes the button.
export function CopyCommand({ command, describedBy }: { command: string; describedBy?: string }) {
  const view = useView()
  const id = useId()
  const code = useRef<HTMLElement>(null)
  const [{ state, attempt }, setResult] = useState(REST)
  const { label, icon: Icon } = BUTTON[state]

  useEffect(() => setResult(REST), [view])
  useEffect(() => {
    if (state !== 'copied') return
    const timer = setTimeout(() => setResult(REST), 1400)
    return () => clearTimeout(timer)
  }, [state, attempt])
  useLayoutEffect(() => {
    if (state !== 'failed' || !code.current) return
    getSelection()?.selectAllChildren(code.current)
    code.current.parentElement?.scrollIntoView({ block: 'nearest' })
  }, [state, attempt])

  async function copy() {
    dropNote()
    try {
      await navigator.clipboard.writeText(command)
      setResult({ state: 'copied', attempt: attempt + 1 })
    } catch {
      // Blocked by the browser, or a page without https. The reader can still copy by hand.
      setResult({ state: 'failed', attempt: attempt + 1 })
      dropNote = () => setResult((now) => (now.state === 'failed' ? { ...now, state: 'rest' } : now))
    }
  }

  return (
    <>
      <code ref={code} id={id}>
        {command}
      </code>
      {/* The key makes it a new note each time, so a second failure is announced too. */}
      {state === 'failed' && (
        <p key={attempt} className="note" role="alert">
          Could not copy. The command is selected: copy it by hand.
        </p>
      )}
      <button type="button" className="copy" data-state={state} aria-describedby={describedBy ?? id} onClick={copy}>
        {label}
        <Icon aria-hidden />
      </button>
    </>
  )
}

// A command in the text of a page.
export function CommandLine({ command }: { command: string }) {
  return (
    <div className="line">
      <CopyCommand command={command} />
    </div>
  )
}
