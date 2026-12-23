import { CircleCheck, TriangleAlert } from 'lucide-react'
import { adminRoles } from '../../data/adminRoles.js'
import { REVIEW_RULES, fieldLabel } from '../../lib/adminRoles.js'

const copy = adminRoles.review.checks

/**
 * What the scam checks found, rule by rule: what the rule looks for, then each match with where
 * it is in the role. The same words are marked in the role below.
 */
export default function ReviewFlags({ flags }) {
  if (flags.length === 0) {
    return (
      <p className="flex items-start gap-2 text-sm text-fg-muted">
        <CircleCheck className="mt-0.5 size-4 shrink-0 text-leaf" />
        {copy.none}
      </p>
    )
  }

  const rules = REVIEW_RULES.filter((rule) => flags.some((flag) => flag.rule === rule))
  return (
    <ul className="space-y-5">
      {rules.map((rule) => {
        const found = flags.filter((flag) => flag.rule === rule && flag.match)
        return (
          <li key={rule} className="flex items-start gap-3">
            <TriangleAlert className="mt-0.5 size-5 shrink-0 text-madder" />
            <div className="min-w-0">
              <p className="font-semibold text-fg">{adminRoles.rules[rule]?.label ?? rule}</p>
              <p className="mt-0.5 text-sm text-fg-muted">{adminRoles.rules[rule]?.detail}</p>
              {found.length > 0 && (
                <ul className="mt-2 space-y-1.5">
                  {found.map((flag) => (
                    <li key={`${flag.field}-${flag.match}`} className="text-sm text-fg">
                      <mark className="rounded-sm bg-madder/15 px-1 break-words text-fg">{flag.match}</mark>
                      {flag.field && <span className="text-fg-muted"> · {copy.where(fieldLabel(flag.field))}</span>}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </li>
        )
      })}
    </ul>
  )
}
