import { orgProfile } from '../../data/orgProfile.js'

/**
 * A section's saved values as labels and values, two across from sm up. items: [{ label, value,
 * wide }]: a wide item spans both columns, and an empty value reads "Not added yet".
 */
export default function SummaryList({ items }) {
  return (
    <dl className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
      {items.map((item) => (
        <div key={item.label} className={`min-w-0 ${item.wide ? 'sm:col-span-2' : ''}`}>
          <dt className="text-sm text-fg-muted">{item.label}</dt>
          <dd className="mt-1 break-words text-fg">
            {item.value || <span className="text-fg-muted italic">{orgProfile.notAdded}</span>}
          </dd>
        </div>
      ))}
    </dl>
  )
}
