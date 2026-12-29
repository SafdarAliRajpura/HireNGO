import { Check, Copy, PenLine } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { contactPage } from '../../data/contact.js'
import { copyText } from '../../lib/clipboard.js'
import { firstName } from '../../lib/contact.js'
import Button from '../forms/Button.jsx'
import { FOCUS_RING } from '../forms/fieldStyles.js'
import StitchBorder from '../thread/StitchBorder.jsx'
import TyingKnot from '../thread/TyingKnot.jsx'
import ButtonLink from '../ui/ButtonLink.jsx'

const copy = contactPage.sent
const COPIED_FOR_MS = 2500

/**
 * What the Contact Us page shows once a message is sent: a knot ties itself, the sender is thanked
 * by name, and their reference sits in a stitched box with a button that copies it. The heading
 * takes focus, so screen readers announce the change. onAnother() brings the form back.
 */
export default function ContactSent({ sent, onAnother }) {
  const headingRef = useRef(null)
  const timer = useRef(null)
  const [copied, setCopied] = useState(null) // null, 'done' or 'failed'
  const heading = copy.heading(firstName(sent.name))

  useEffect(() => {
    headingRef.current?.focus()
    return () => clearTimeout(timer.current)
  }, [])

  async function copyReference() {
    const worked = await copyText(sent.reference)
    setCopied(worked ? 'done' : 'failed')
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setCopied(null), COPIED_FOR_MS)
  }

  return (
    <div>
      <TyingKnot className="h-14 w-20" />
      <p className="mt-6 text-xs font-semibold tracking-[0.2em] text-accent-ink uppercase">{copy.eyebrow}</p>
      <h2 ref={headingRef} tabIndex={-1} className="mt-3 text-3xl leading-tight break-words focus:outline-none sm:text-4xl">
        {heading.lead} <em>{heading.emphasis}</em>
      </h2>
      <p className="mt-4 max-w-xl break-words text-fg-muted">{copy.body(sent.email)}</p>
      <p className="mt-2 max-w-xl text-sm text-fg-muted">{copy.spam}</p>

      <div className="relative mt-8 inline-flex flex-wrap items-center gap-x-6 gap-y-3 rounded-2xl bg-bg/60 py-4 pr-4 pl-5">
        <StitchBorder radius={16} run={false} className="text-accent" />
        <div>
          <p className="text-xs font-semibold tracking-[0.2em] text-accent-ink uppercase">{copy.reference}</p>
          <p className="mt-1 text-2xl font-semibold tracking-[0.15em] text-fg tabular-nums">{sent.reference}</p>
        </div>
        <button
          type="button"
          onClick={copyReference}
          aria-label={copy.copyLabel(sent.reference)}
          className={`inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-fg-muted transition-colors hover:bg-fg/5 hover:text-fg motion-reduce:transition-none ${FOCUS_RING}`}
        >
          {copied === 'done' ? <Check aria-hidden="true" className="size-4 text-leaf" /> : <Copy aria-hidden="true" className="size-4" />}
          {copied === 'done' ? copy.copied : copy.copy}
        </button>
      </div>
      <p className="mt-3 text-sm text-fg-muted">{copy.referenceHint}</p>
      <p role="status" className="text-sm font-semibold text-madder">
        {copied === 'failed' ? copy.copyFailed : ''}
      </p>

      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <ButtonLink to={copy.faq.to}>{copy.faq.label}</ButtonLink>
        <Button variant="secondary" icon={PenLine} onClick={onAnother}>
          {copy.another}
        </Button>
      </div>
    </div>
  )
}
