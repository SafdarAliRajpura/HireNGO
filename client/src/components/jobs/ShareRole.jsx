import { SiWhatsapp, SiX } from '@icons-pack/react-simple-icons'
import { Check, Link as LinkIcon, Mail, Share2 } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { pages } from '../../data/pages.js'
import LinkedInIcon from '../icons/LinkedInIcon.jsx'
import StitchBorder from '../thread/StitchBorder.jsx'

const copy = pages.jobDetail.share
const COPIED_FOR_MS = 2500

// Round 44px buttons with a stitched ring that turns slowly on hover and focus, like the footer's
// social links.
const ROUND =
  'group relative inline-flex size-11 items-center justify-center rounded-full text-fg transition-colors hover:text-accent-ink focus-visible:text-accent-ink focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-surface focus-visible:outline-none'
const RING =
  'text-fg/30 transition-colors group-hover:text-accent group-focus-visible:text-accent motion-safe:group-hover:animate-stitch-spin motion-safe:group-focus-visible:animate-stitch-spin'

function canShareNatively() {
  return typeof navigator !== 'undefined' && typeof navigator.share === 'function'
}

// For browsers that refuse the clipboard API (an embedded browser, say): copy from a hidden text
// box, then give focus back to the button. Returns whether it worked.
function copyBySelecting(value) {
  const returnFocus = document.activeElement
  const box = document.createElement('textarea')
  box.value = value
  box.setAttribute('readonly', '')
  box.style.position = 'fixed'
  box.style.opacity = '0'
  document.body.append(box)
  box.select()
  let copied = false
  try {
    copied = document.execCommand('copy')
  } catch {
    copied = false
  }
  box.remove()
  returnFocus?.focus?.()
  return copied
}

/**
 * "Share this role": the device's own share sheet where the browser has one, copy link, WhatsApp,
 * LinkedIn, X and email. The link is the role's own page, without the listing's filters.
 */
export default function ShareRole({ job }) {
  const headingId = useId()
  const [copied, setCopied] = useState(null) // null, 'done' or 'failed'
  const timer = useRef(null)
  const nativeShare = canShareNatively()

  useEffect(() => () => clearTimeout(timer.current), [])

  const url = `${window.location.origin}/jobs/${job.slug}`
  const text = copy.text(job.title, job.organization.name)
  const links = [
    {
      id: 'whatsapp',
      label: copy.whatsapp,
      href: `https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`,
      Icon: SiWhatsapp,
      brand: true,
    },
    {
      id: 'linkedin',
      label: copy.linkedin,
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`,
      Icon: LinkedInIcon,
    },
    {
      id: 'x',
      label: copy.x,
      href: `https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`,
      Icon: SiX,
      brand: true,
    },
  ]
  const mailto = `mailto:?subject=${encodeURIComponent(copy.emailSubject(job.title))}&body=${encodeURIComponent(copy.emailBody(text, url))}`

  async function copyLink() {
    clearTimeout(timer.current)
    try {
      await navigator.clipboard.writeText(url)
      setCopied('done')
    } catch {
      setCopied(copyBySelecting(url) ? 'done' : 'failed')
    }
    timer.current = setTimeout(() => setCopied(null), COPIED_FOR_MS)
  }

  async function shareNatively() {
    try {
      await navigator.share({ title: job.title, text, url })
    } catch {
      // Closing the share sheet rejects too; there is nothing to tell the reader.
    }
  }

  return (
    <div role="group" aria-labelledby={headingId}>
      <p id={headingId} className="text-xs font-semibold tracking-[0.2em] text-fg-muted uppercase">
        {copy.heading}
      </p>
      <ul className="mt-3 flex flex-wrap gap-2">
        {nativeShare && (
          <li>
            <button type="button" onClick={shareNatively} aria-label={copy.native} title={copy.native} className={ROUND}>
              <StitchBorder run={false} className={RING} />
              <Share2 className="size-[18px]" />
            </button>
          </li>
        )}
        <li>
          <button
            type="button"
            onClick={copyLink}
            aria-label={copy.copy}
            title={copy.copy}
            className={ROUND}
          >
            <StitchBorder run={false} className={RING} />
            {copied === 'done' ? <Check className="size-[18px] text-leaf" /> : <LinkIcon className="size-[18px]" />}
          </button>
        </li>
        {links.map(({ id, label, href, Icon, brand }) => (
          <li key={id}>
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${label} ${copy.newTab}`}
              title={label}
              className={ROUND}
            >
              <StitchBorder run={false} className={RING} />
              {/* An empty title stops Simple Icons adding its own tooltip; the link carries the name. */}
              {brand ? <Icon size={17} title="" aria-hidden="true" focusable="false" /> : <Icon size={17} />}
            </a>
          </li>
        ))}
        <li>
          <a href={mailto} aria-label={copy.email} title={copy.email} className={ROUND}>
            <StitchBorder run={false} className={RING} />
            <Mail className="size-[18px]" />
          </a>
        </li>
      </ul>
      {/* Always in the page, so the change is announced. */}
      <p role="status" className={`mt-2 min-h-5 text-sm font-semibold ${copied === 'failed' ? 'text-madder' : 'text-leaf'}`}>
        {copied === 'done' && copy.copied}
        {copied === 'failed' && copy.copyFailed}
      </p>
    </div>
  )
}
