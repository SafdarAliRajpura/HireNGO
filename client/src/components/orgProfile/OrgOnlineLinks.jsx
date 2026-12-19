import { SiFacebook, SiInstagram, SiX, SiYoutube } from '@icons-pack/react-simple-icons'
import { Globe } from 'lucide-react'
import { orgProfile } from '../../data/orgProfile.js'
import { SOCIAL_NETWORK_IDS, displayUrl } from '../../lib/orgProfile.js'
import LinkedInIcon from '../icons/LinkedInIcon.jsx'

// Simple Icons has no LinkedIn logo, so that one is ours.
const ICONS = { facebook: SiFacebook, instagram: SiInstagram, linkedin: LinkedInIcon, x: SiX, youtube: SiYoutube }
const copy = orgProfile.preview
const FOCUS_RING =
  'focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-bg focus-visible:outline-none'

/**
 * An organization's website, as its address beside a globe, then a round link for each social
 * page it has. All open in a new tab. Renders nothing when it has none.
 */
export default function OrgOnlineLinks({ org, className = '' }) {
  const networks = SOCIAL_NETWORK_IDS.filter((network) => org.social?.[network])
  if (!org.website && networks.length === 0) return null

  return (
    <div className={className}>
      {org.website && (
        <a
          href={org.website}
          target="_blank"
          rel="noopener noreferrer"
          className={`inline-flex max-w-full items-center gap-2 rounded-sm text-sm font-semibold break-all text-accent-ink underline decoration-1 underline-offset-4 hover:decoration-2 ${FOCUS_RING}`}
        >
          <Globe aria-hidden="true" className="size-4 shrink-0" />
          {displayUrl(org.website)}
          <span className="sr-only"> {copy.newTab}</span>
        </a>
      )}
      {networks.length > 0 && (
        <ul className={`flex flex-wrap gap-2 ${org.website ? 'mt-3' : ''}`}>
          {networks.map((network) => {
            const Icon = ICONS[network]
            return (
              <li key={network}>
                <a
                  href={org.social[network]}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${copy.social[network]} ${copy.newTab}`}
                  className={`inline-flex size-10 items-center justify-center rounded-full border border-border text-fg-muted transition-colors hover:border-accent hover:text-accent-ink motion-reduce:transition-none ${FOCUS_RING}`}
                >
                  {/* An empty title stops Simple Icons adding a tooltip; the link carries the name. */}
                  <Icon size={18} title="" aria-hidden="true" focusable="false" />
                </a>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
