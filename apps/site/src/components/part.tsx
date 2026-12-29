'use client'

import { createContext, use, type ReactNode } from 'react'
import { USES } from '@/lib/parts'
import { CopyCommand } from './copy-command'
import { ViewLink } from './frame-controls'

export const Needs = createContext<Record<string, string>>({})

// One part: its demo on the ground of the style, and its caption on the paper of the site. The 29 stay mounted in
// every view, and the address only hides the others, so nothing typed or chosen in a demo is lost.
// The caption is one too: frame.css shows its short form in the list and the whole one when the part is alone.
export function Part({ name, children }: { name: string; children: ReactNode }) {
  const needs = use(Needs)[name]
  const title = `${name}-title`

  return (
    <section id={name} className="piece">
      <div
        className="spot"
        // The links of the pagination demo point to its own address. Trying them must not change the view.
        onClickCapture={(event) => (event.target as Element).closest('a[href^="#"]') && event.preventDefault()}
      >
        {children}
      </div>
      <div className="caption site">
        <h3 id={title} data-view-title tabIndex={-1}>
          <ViewLink to={name}>{name}</ViewLink>
        </h3>
        <p className="use">{USES[name]}</p>
        {needs && <p className="needs">needs {needs}</p>}
        <a className="file" href={`/r/${name}.json`}>
          /r/{name}.json
        </a>
        <CopyCommand command={`npx shadcn@latest add https://library.tetsustudio.com/r/${name}.json`} describedBy={title} />
      </div>
    </section>
  )
}
