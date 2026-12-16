import { site } from '../../data/site.js'
import Knot from '../thread/Knot.jsx'

/** Shown while a lazy page loads: a single pulsing knot in the middle of the page. */
export default function PageLoader() {
  return (
    <div role="status" className="grid min-h-[60vh] place-items-center">
      <Knot size="lg" />
      <span className="sr-only">{site.loading}</span>
    </div>
  )
}
