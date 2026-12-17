/** One titled card of the form kit page, laying its fields out in two columns from 768px. */
export default function KitSection({ title, children }) {
  return (
    <section className="rounded-3xl border border-border bg-surface p-6 shadow-soft sm:p-8">
      <h2 className="font-sans text-lg font-bold tracking-normal">{title}</h2>
      <div className="mt-6 grid gap-6 md:grid-cols-2">{children}</div>
    </section>
  )
}
