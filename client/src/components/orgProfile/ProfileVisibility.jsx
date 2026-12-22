import { ArrowRight, BadgeCheck, EyeOff, Hourglass } from 'lucide-react'
import { motion } from 'motion/react'
import { orgProfile } from '../../data/orgProfile.js'
import { fadeUp } from '../../lib/motion.js'
import { ngoPath } from '../../lib/ngoDirectory.js'
import { VERIFICATION_STEP_PATH } from '../../lib/orgProfile.js'
import ThreadLink from '../transitions/ThreadLink.jsx'

const ICONS = { unsubmitted: EyeOff, pending: Hourglass, verified: BadgeCheck, rejected: EyeOff }

/**
 * Whether the profile is public yet, from the verification status. Once verified, everyone gets a
 * link to the public profile at /ngos/:slug; before that, owners and admins get a link to
 * verification when it is theirs to send.
 */
export default function ProfileVisibility({ status, canEdit, slug }) {
  const key = orgProfile.visibility[status] ? status : 'unsubmitted'
  const look = orgProfile.visibility[key]
  const Icon = ICONS[key]
  const isPublic = key === 'verified'
  const showAction = Boolean(look.action) && (isPublic ? Boolean(slug) : canEdit)

  return (
    <motion.div
      variants={fadeUp}
      className="mt-6 flex max-w-3xl flex-wrap items-center gap-x-5 gap-y-2 rounded-2xl border border-border bg-surface px-5 py-4 text-sm"
    >
      <p className="flex items-start gap-2.5 text-fg">
        <Icon className={`mt-0.5 size-4 shrink-0 ${key === 'verified' ? 'text-leaf' : 'text-accent-ink'}`} />
        {look.text}
      </p>
      {showAction && (
        <ThreadLink
          to={isPublic ? ngoPath(slug) : VERIFICATION_STEP_PATH}
          className="inline-flex items-center gap-1.5 rounded-sm font-semibold text-accent-ink underline decoration-1 underline-offset-4 hover:decoration-2 focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-surface focus-visible:outline-none"
        >
          {look.action}
          <ArrowRight className="size-4" />
        </ThreadLink>
      )}
    </motion.div>
  )
}
