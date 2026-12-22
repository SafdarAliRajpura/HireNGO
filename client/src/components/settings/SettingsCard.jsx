import { useId } from 'react'

/**
 * One card of the settings page: a heading, an optional line under it and its content. Pass
 * headingRef to move focus to the heading (after the row someone acted on goes, say).
 */
export default function SettingsCard({ heading, intro, headingRef, children }) {
  const headingId = useId()

  return (
    <section aria-labelledby={headingId} className="rounded-3xl border border-border bg-surface p-6 shadow-soft sm:p-8">
      <h2
        id={headingId}
        ref={headingRef}
        tabIndex={headingRef ? -1 : undefined}
        className="text-2xl leading-tight focus:outline-none"
      >
        {heading}
      </h2>
      {intro && <p className="mt-2 text-fg-muted">{intro}</p>}
      <div className="mt-6">{children}</div>
    </section>
  )
}
