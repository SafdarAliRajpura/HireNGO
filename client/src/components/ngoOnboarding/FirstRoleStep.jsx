import Knot from '../thread/Knot.jsx'

/**
 * Step 3: what posting the first role will look like. Posting opens in Phase 2, so this step
 * only looks ahead; finishing it opens the organization's home.
 */
export default function FirstRoleStep({ copy }) {
  return (
    <div>
      <p className="inline-flex items-center gap-2 rounded-full border border-border bg-bg/60 px-3 py-1.5 text-xs font-semibold tracking-[0.2em] text-accent-ink uppercase">
        <Knot size="sm" pulse="once" />
        {copy.soon}
      </p>
      <ul className="mt-6 space-y-4">
        {copy.points.map((point) => (
          <li key={point} className="flex gap-3 text-fg">
            <span aria-hidden="true" className="mt-2.5 size-1.5 shrink-0 rounded-full bg-accent" />
            {point}
          </li>
        ))}
      </ul>
    </div>
  )
}
