import { SiFacebook, SiInstagram, SiX, SiYoutube } from '@icons-pack/react-simple-icons'
import { socials } from '../../data/socials.js'
import LinkedInIcon from '../icons/LinkedInIcon.jsx'
import StitchBorder from '../thread/StitchBorder.jsx'

// socials.js names each icon by key. Simple Icons has no LinkedIn logo, so that one is ours.
const ICONS = {
  linkedin: LinkedInIcon,
  instagram: SiInstagram,
  x: SiX,
  facebook: SiFacebook,
  youtube: SiYoutube,
}

/** Round 44px social links with a stitched ring that turns slowly on hover and focus. */
export default function SocialLinks({ label, className = '' }) {
  return (
    <ul aria-label={label} className={`flex flex-wrap gap-3 ${className}`}>
      {socials.map((social) => {
        const Icon = ICONS[social.icon]
        return (
          <li key={social.name}>
            <a
              href={social.href}
              aria-label={social.name}
              target="_blank"
              rel="noopener noreferrer"
              className="group relative inline-flex size-11 items-center justify-center rounded-full text-fg/80 transition-colors hover:text-accent-ink focus-visible:text-accent-ink focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-indigo focus-visible:outline-none"
            >
              <StitchBorder
                run={false}
                className="text-fg/35 transition-colors group-hover:text-accent group-focus-visible:text-accent motion-safe:group-hover:animate-stitch-spin motion-safe:group-focus-visible:animate-stitch-spin"
              />
              {/* An empty title stops Simple Icons adding a tooltip; the link carries the name. */}
              {Icon && <Icon size={18} title="" aria-hidden="true" focusable="false" />}
            </a>
          </li>
        )
      })}
    </ul>
  )
}
