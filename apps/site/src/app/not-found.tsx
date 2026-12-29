import { Fan } from '@/components/fan'
import { ViewLink } from '@/components/frame-controls'
import { LOST } from '@/lib/parts'

export const metadata = { title: LOST.title }

// Any address that does not exist, still with status 404: an open leaf without parts, and every way out of it.
export default function NotFound() {
  return (
    <Fan lost>
      <div className="lost site">
        <h2>There is no page here.</h2>
        <ViewLink to="">All parts</ViewLink>
      </div>
    </Fan>
  )
}
