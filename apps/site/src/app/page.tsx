import { BackPage, StartPage } from '@/components/covers'
import { Fan } from '@/components/fan'
import { ViewTitle } from '@/components/frame-controls'
import { Showcase } from '@/components/showcase'
import { PARTS } from '@/lib/parts'
import registry from '../../registry.json'

// The other parts that the registry installs with each one: "button", from the address of its file.
const NEEDS = Object.fromEntries(
  registry.items.map((item) => [
    item.name,
    (item.registryDependencies ?? []).map((address) => address.replace(/^.*\/|\.json$/g, '')).join(', '),
  ]),
)

// The open part, by address. The attribute is there before paint, and with it the part.
const openPart = `${PARTS.map((id) => `html[data-anchor='${id}'] .piece[id='${id}']`).join()}{display:grid}`

// The title depends on the anchor, which the server does not know: <ViewTitle> writes it.
export const metadata = { title: null }

export default function Home() {
  return (
    <>
      <ViewTitle />
      <style dangerouslySetInnerHTML={{ __html: openPart }} />
      <Fan>
        <Showcase needs={NEEDS} />
        <StartPage />
        <BackPage />
      </Fan>
    </>
  )
}
