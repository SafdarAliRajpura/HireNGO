import { ExternalLink } from 'lucide-react'
import { displayUrl } from '../../lib/orgProfile.js'

const LINK =
  'group inline-flex min-h-10 max-w-full items-start gap-2 rounded-lg py-1 text-sm focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-surface focus-visible:outline-none'

/** The profile's links, each opening in a new tab, with its label and a short form of its address. */
export default function ProfileLinks({ links, newTab }) {
  return (
    <ul className="space-y-1">
      {links.map((link) => (
        <li key={`${link.label}-${link.url}`} className="min-w-0">
          <a href={link.url} target="_blank" rel="noopener noreferrer" className={LINK}>
            <ExternalLink className="mt-0.5 size-4 shrink-0 text-accent-ink" />
            <span className="min-w-0">
              <span className="font-semibold text-fg underline decoration-accent/50 decoration-1 underline-offset-4 group-hover:decoration-2">
                {link.label}
              </span>
              <span className="block break-all text-fg-muted">{displayUrl(link.url)}</span>
            </span>
            <span className="sr-only"> {newTab}</span>
          </a>
        </li>
      ))}
    </ul>
  )
}
