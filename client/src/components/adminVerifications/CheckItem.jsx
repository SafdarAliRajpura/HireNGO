import { CircleCheck, CircleMinus, TriangleAlert } from 'lucide-react'

const LOOKS = {
  ok: { Icon: CircleCheck, className: 'text-leaf' },
  warn: { Icon: TriangleAlert, className: 'text-madder' },
  none: { Icon: CircleMinus, className: 'text-fg-muted' },
}

/** One automatic check: an icon for how it went ('ok', 'warn' or 'none') and what it found. */
export default function CheckItem({ look, children }) {
  const { Icon, className } = LOOKS[look] ?? LOOKS.none
  return (
    <li className="flex items-start gap-3 py-3">
      <Icon className={`mt-0.5 size-5 shrink-0 ${className}`} />
      <div className="min-w-0 flex-1 text-sm text-fg">{children}</div>
    </li>
  )
}
