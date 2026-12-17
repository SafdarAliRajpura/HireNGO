import Knot from '../thread/Knot.jsx'

/** A full-screen pulsing knot, while the signed-in area or the account loads. */
export default function ShellLoader({ label }) {
  return (
    <div role="status" className="grid min-h-screen place-items-center bg-bg">
      <Knot size="lg" />
      <span className="sr-only">{label}</span>
    </div>
  )
}
