import { Link } from 'react-router'
import { adminVerifications } from '../../data/adminVerifications.js'
import { listNames } from '../../lib/adminVerifications.js'
import CheckItem from './CheckItem.jsx'
import StatusPill from './StatusPill.jsx'

const copy = adminVerifications.review.checks
/**
 * The automatic checks (C3): the Darpan ID's format, other NGOs that share the Darpan ID or
 * registration number (each linking to its own review), and whether the contact email is on
 * the website's domain. Problems are marked in madder; each says what it found in words.
 */
export default function ReviewChecks({ checks, reviewHref }) {
  const { duplicates, emailDomain } = checks
  return (
    <ul className="divide-y divide-border">
      <CheckItem look={checks.darpanId === 'ok' ? 'ok' : 'warn'}>{copy.darpanId[checks.darpanId] ?? copy.darpanId.bad}</CheckItem>
      <CheckItem look={duplicates.length === 0 ? 'ok' : 'warn'}>
        {duplicates.length === 0 ? (
          copy.duplicates.none
        ) : (
          <>
            <p>{copy.duplicates.some(duplicates.length)}</p>
            <ul className="mt-2 space-y-2">
              {duplicates.map((duplicate) => (
                <li key={duplicate.id} className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <Link
                    to={reviewHref(duplicate.id)}
                    className="font-semibold text-accent-ink underline decoration-accent/60 underline-offset-4 hover:decoration-accent-ink focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-surface focus-visible:outline-none"
                  >
                    {duplicate.name}
                  </Link>
                  <StatusPill status={duplicate.status} />
                  <span className="text-fg-muted">
                    {copy.duplicates.same(listNames(duplicate.matches, copy.duplicates.matches))}
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
      </CheckItem>
      <CheckItem look={emailDomain.result === 'match' ? 'ok' : emailDomain.result === 'mismatch' ? 'warn' : 'none'}>
        {emailDomain.result === 'match'
          ? copy.emailDomain.match(emailDomain.domain)
          : emailDomain.result === 'mismatch'
            ? copy.emailDomain.mismatch(emailDomain.domain, emailDomain.host)
            : copy.emailDomain['no-website']}
      </CheckItem>
    </ul>
  )
}
