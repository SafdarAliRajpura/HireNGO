/** One label and value in a review's details list; wide spans both columns. */
export default function DetailRow({ label, wide = false, children }) {
  return (
    <div className={wide ? '@md:col-span-2' : ''}>
      <dt className="text-sm font-semibold text-fg">{label}</dt>
      <dd className="mt-1 text-fg">{children}</dd>
    </div>
  )
}
