import { motion } from 'motion/react'
import { team } from '../../data/team.js'
import useAccountApi from '../../hooks/useAccountApi.js'
import { fadeUp, stagger } from '../../lib/motion.js'
import { canManageTeam, membersApi } from '../../lib/team.js'
import Button from '../forms/Button.jsx'
import Knot from '../thread/Knot.jsx'
import CloseOrganization from './CloseOrganization.jsx'
import InvitesPanel from './InvitesPanel.jsx'
import MemberList from './MemberList.jsx'

const EYEBROW = 'text-xs font-semibold tracking-[0.2em] text-accent-ink uppercase'

/**
 * The team page for an organization that exists: the members, and for its owner and admins
 * the invite form and the invites waiting beside them (below them on smaller screens). A
 * recruiter sees the members only, with a note that only owners and admins change the team.
 * The owner also gets the card for closing the organization, at the end.
 */
export default function TeamEditor({ org, role }) {
  const members = useAccountApi(membersApi(org.id))
  const manager = canManageTeam(role)

  return (
    <motion.div variants={stagger} initial="hidden" animate="visible">
      <motion.p variants={fadeUp} className={EYEBROW}>
        {team.eyebrow}
      </motion.p>
      <motion.h1 variants={fadeUp} className="mt-3 text-[clamp(2rem,4vw,2.75rem)] leading-tight text-balance">
        {team.heading.lead} <em>{team.heading.emphasis}</em>
      </motion.h1>
      <motion.p variants={fadeUp} className="mt-3 max-w-2xl text-fg-muted">
        {team.intro}
      </motion.p>
      {!manager && (
        <motion.p variants={fadeUp} className="mt-3 max-w-2xl text-sm text-fg-muted">
          {team.readOnly}
        </motion.p>
      )}

      <motion.div
        variants={fadeUp}
        className={`mt-8 grid items-start gap-6 ${manager ? 'xl:grid-cols-[minmax(0,1fr)_24rem]' : 'max-w-3xl'}`}
      >
        <div>
          {members.status === 'loading' && (
            <p className="flex items-center gap-3 px-2 text-sm text-fg-muted">
              <Knot size="sm" />
              {team.members.loading}
            </p>
          )}
          {members.status === 'error' && (
            <div role="alert" className="rounded-3xl border border-border bg-surface p-6 shadow-soft sm:p-8">
              <p className="text-fg-muted">{team.loadFailed.body}</p>
              <Button variant="secondary" onClick={members.retry} className="mt-4">
                {team.loadFailed.action}
              </Button>
            </div>
          )}
          {members.status === 'success' && <MemberList key={members.dataPath} org={org} initialTeam={members.data} />}
        </div>
        {manager && <InvitesPanel org={org} />}
      </motion.div>

      {role === 'owner' && (
        <motion.div variants={fadeUp} className="mt-6 xl:max-w-[calc(100%-25.5rem)]">
          <CloseOrganization org={org} />
        </motion.div>
      )}
    </motion.div>
  )
}
