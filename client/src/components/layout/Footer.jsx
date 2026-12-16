import { ArrowUp, Mail, MapPin } from 'lucide-react'
import { motion } from 'motion/react'
import { useId } from 'react'
import { footer } from '../../data/footer.js'
import { footerLinks } from '../../data/footerLinks.js'
import { navbar } from '../../data/navbar.js'
import { site } from '../../data/site.js'
import useScrollTo from '../../hooks/useScrollTo.js'
import { fadeUp, reveal, stagger } from '../../lib/motion.js'
import Logo from '../brand/Logo.jsx'
import Selvedge from '../thread/Selvedge.jsx'
import NewsletterForm from '../ui/NewsletterForm.jsx'
import ThreadLink from '../transitions/ThreadLink.jsx'
import SocialLinks from '../ui/SocialLinks.jsx'
import FooterLink from './FooterLink.jsx'

const YEAR = new Date().getFullYear()

const WRAPPER = 'mx-auto max-w-7xl px-4 sm:px-6 lg:px-8'
const EYEBROW = 'font-sans text-xs font-semibold tracking-[0.2em] text-accent-ink uppercase'
const FOCUS_RING =
  'focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-indigo focus-visible:outline-none'

// The site statement, split around the word set in italic marigold.
const [statementLead, statementTrail] = site.statement.split(footer.statementEmphasis)

/**
 * The site footer: a deep indigo band in both themes (data-theme="dark" scopes the night
 * colours to it), opening with a woven selvedge and ending on a giant cropped wordmark.
 */
export default function Footer() {
  const newsletterHeadingId = useId()
  const scrollTo = useScrollTo()

  const backToTop = () => {
    scrollTo('top')
    // Keyboard focus goes back to the top of the page content as well, without a second jump.
    document.getElementById('main')?.focus({ preventScroll: true })
  }

  return (
    <footer data-theme="dark" className="relative overflow-hidden bg-indigo text-fg">
      <Selvedge />

      <div className={`${WRAPPER} pt-16 md:pt-24`}>
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:items-end lg:gap-16">
          <p className="type-display max-w-3xl text-[clamp(2.25rem,5vw,4.5rem)] leading-[1.05] font-medium">
            {statementLead}
            <em className="text-accent-ink [font-variation-settings:'SOFT'_50,'WONK'_1]">
              {footer.statementEmphasis}
            </em>
            {statementTrail}
          </p>
          <div>
            <h2 id={newsletterHeadingId} className={EYEBROW}>
              {footer.newsletterHeading}
            </h2>
            <NewsletterForm aria-labelledby={newsletterHeadingId} className="mt-4" />
          </div>
        </div>

        <motion.div
          variants={stagger}
          {...reveal}
          className="mt-14 grid gap-10 border-t-2 border-dashed border-fg/15 pt-14 sm:grid-cols-2 lg:grid-cols-4"
        >
          <motion.div variants={fadeUp}>
            <ThreadLink to="/" aria-label={navbar.homeLabel} className={`inline-flex rounded-full ${FOCUS_RING}`}>
              <Logo />
            </ThreadLink>
            <p className="mt-4 text-fg/70">{site.tagline}</p>
            <address className="mt-6 space-y-3 not-italic">
              <p className="flex items-center gap-3">
                <Mail className="size-4 shrink-0 text-accent-ink" />
                <FooterLink to={`mailto:${site.email}`}>{site.email}</FooterLink>
              </p>
              <p className="flex items-center gap-3 text-fg/70">
                <MapPin className="size-4 shrink-0 text-accent-ink" />
                {site.location}
              </p>
            </address>
            <SocialLinks label={footer.socialsLabel} className="mt-6" />
          </motion.div>

          {footerLinks.map((group) => (
            <motion.div key={group.title} variants={fadeUp}>
              <h2 className={EYEBROW}>{group.title}</h2>
              <ul className="mt-5 space-y-3">
                {group.links.map((link) => (
                  <li key={link.label}>
                    <FooterLink to={link.to}>{link.label}</FooterLink>
                  </li>
                ))}
              </ul>
            </motion.div>
          ))}
        </motion.div>

        <div className="mt-14 flex flex-col gap-4 border-t border-border py-6 text-sm text-fg/70 md:flex-row md:items-center md:justify-between">
          <p>
            © {YEAR} {footer.rights}
          </p>
          <ul className="flex gap-6">
            {footer.bottomLinks.map((link) => (
              <li key={link.to}>
                <FooterLink to={link.to}>{link.label}</FooterLink>
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={backToTop}
            className={`group inline-flex items-center gap-2 self-start rounded-full py-1 font-semibold text-fg transition-colors hover:text-accent-ink md:self-auto ${FOCUS_RING}`}
          >
            <ArrowUp className="size-4 transition-transform duration-300 ease-thread motion-safe:group-hover:-translate-y-0.5" />
            {footer.backToTop}
          </button>
        </div>
      </div>

      {/* Decorative: the name woven large into the cloth, cropped by the bottom edge. */}
      <p
        aria-hidden="true"
        className="type-display pointer-events-none -mb-[0.24em] text-center text-[18vw] leading-none font-semibold whitespace-nowrap text-fg opacity-[0.06] select-none"
      >
        {footer.wordmark}
      </p>
    </footer>
  )
}
