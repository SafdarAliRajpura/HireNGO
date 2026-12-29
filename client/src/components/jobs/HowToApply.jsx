import { Check, Copy, ExternalLink, Mail } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { pages } from '../../data/pages.js'
import { composeLinks } from '../../lib/applyLinks.js'
import { copyText } from '../../lib/clipboard.js'
import { rolePath } from '../../lib/jobFormat.js'

const copy = pages.jobDetail.apply
const how = copy.how
const COPIED_FOR_MS = 2500
const FOCUS_RING =
  'focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-surface focus-visible:outline-none'
// Small outlined pills for the copy button and the places to write the email.
const PILL = `inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full border border-border bg-surface px-4 text-sm font-semibold text-fg transition-colors hover:border-accent hover:text-accent-ink motion-reduce:transition-none ${FOCUS_RING}`
const LABEL = 'text-xs font-semibold tracking-[0.12em] text-fg-muted uppercase'

/**
 * "How to apply", shown when "Apply now" is pressed: the address to write to (with a button to
 * copy it), the subject, what to include, and links that start the email in Gmail, Outlook or the
 * device's own email app with all of it filled in. A mailto: link alone does nothing where no
 * email app is set up, so the address is always there to copy. It takes focus when it opens.
 */
export default function HowToApply({ job }) {
  const headingRef = useRef(null)
  const timer = useRef(null)
  const [copied, setCopied] = useState(null) // null, 'done' or 'failed'

  useEffect(() => {
    headingRef.current?.focus()
    return () => clearTimeout(timer.current)
  }, [])

  const ngo = job.organization.name
  const subject = copy.subject(job.title)
  const body = how.body({ ngo, title: job.title, url: `${window.location.origin}${rolePath(job)}`, cv: job.requiresCv })
  const links = composeLinks({ to: job.applyEmail, subject, body })
  const webLinks = [
    { id: 'gmail', label: how.gmail, href: links.gmail },
    { id: 'outlook', label: how.outlook, href: links.outlook },
  ]

  async function copyAddress() {
    clearTimeout(timer.current)
    setCopied((await copyText(job.applyEmail)) ? 'done' : 'failed')
    timer.current = setTimeout(() => setCopied(null), COPIED_FOR_MS)
  }

  return (
    <div className="mt-5 rounded-2xl border border-dashed border-border bg-bg/60 p-4">
      <h3 ref={headingRef} tabIndex={-1} className="font-sans text-base font-semibold text-fg focus:outline-none">
        {how.heading}
      </h3>
      <p className="mt-1 text-sm text-fg-muted">{how.intro(ngo)}</p>

      <dl className="mt-4 space-y-3 text-sm">
        <div>
          <dt className={LABEL}>{how.to}</dt>
          <dd className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-2">
            <span className="min-w-0 font-semibold break-all text-fg select-all">{job.applyEmail}</span>
            <button type="button" onClick={copyAddress} aria-label={how.copyLabel} className={PILL}>
              {copied === 'done' ? <Check className="size-4 text-leaf" /> : <Copy className="size-4" />}
              {how.copy}
            </button>
          </dd>
        </div>
        <div>
          <dt className={LABEL}>{how.subject}</dt>
          <dd className="mt-1 text-fg">{subject}</dd>
        </div>
        <div>
          <dt className={LABEL}>{how.include}</dt>
          <dd className="mt-1 text-fg">{job.requiresCv ? how.withCv : how.withoutCv}</dd>
        </div>
      </dl>

      <p className={`mt-4 ${LABEL}`}>{how.writeIn}</p>
      <ul className="mt-2 flex flex-wrap gap-2">
        {webLinks.map(({ id, label, href }) => (
          <li key={id}>
            <a href={href} target="_blank" rel="noopener noreferrer" className={PILL}>
              {label}
              <ExternalLink className="size-3.5" />
              <span className="sr-only">{how.newTab}</span>
            </a>
          </li>
        ))}
        <li>
          <a href={links.app} className={PILL}>
            <Mail className="size-4" />
            {how.app}
          </a>
        </li>
      </ul>

      {/* Always in the page, so the change is announced. */}
      <p role="status" className={`mt-2 min-h-5 text-sm font-semibold ${copied === 'failed' ? 'text-madder' : 'text-leaf'}`}>
        {copied === 'done' && how.copied}
        {copied === 'failed' && how.copyFailed}
      </p>
    </div>
  )
}
