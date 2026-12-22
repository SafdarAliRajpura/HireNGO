import { ArrowDown, Info } from 'lucide-react'
import { motion } from 'motion/react'
import { useId, useState } from 'react'
import { orgProfile } from '../../data/orgProfile.js'
import { fadeUp, stagger } from '../../lib/motion.js'
import { ORG_ADMIN_ROLES, logoProblem } from '../../lib/ngoOrganization.js'
import {
  PROFILE_SECTIONS,
  previewOf,
  saveSection,
  sectionDraft,
  sectionFailure,
  validateSection,
} from '../../lib/orgProfile.js'
import useSession from '../../session/useSession.js'
import ProfilePreview from './ProfilePreview.jsx'
import ProfileSection from './ProfileSection.jsx'
import ProfileSectionFields from './ProfileSectionFields.jsx'
import ProfileSectionSummary from './ProfileSectionSummary.jsx'
import ProfileVisibility from './ProfileVisibility.jsx'

const EYEBROW = 'text-xs font-semibold tracking-[0.2em] text-accent-ink uppercase'
const NO_PROBLEMS = { fields: {}, message: null }

function without(object, key) {
  const { [key]: _removed, ...rest } = object
  return rest
}

/**
 * The NGO profile editor at /org/profile: a card for each part of the profile, beside a preview
 * of the public profile that follows what is typed. Each card opens on its own and saves only its
 * own fields; several may be open at once. Owners and admins edit; recruiters only read.
 * initialOrg and role come from GET /me/organization.
 */
export default function ProfileEditor({ initialOrg, role }) {
  const [org, setOrg] = useState(initialOrg)
  // The draft of each open section, by section id.
  const [drafts, setDrafts] = useState({})
  const [problems, setProblems] = useState({})
  // Failed saves by section; each one moves focus to that section's error summary.
  const [attempts, setAttempts] = useState({})
  const [busy, setBusy] = useState(null)
  const [announcement, setAnnouncement] = useState('')
  const { refresh } = useSession()
  const baseId = useId()
  const previewId = `${baseId}-preview`
  const canEdit = ORG_ADMIN_ROLES.includes(role)

  const idFor = (sectionId) => (key) => `${baseId}-${sectionId}-${key.replaceAll('.', '-')}`
  const change = (sectionId, patch) => setDrafts((current) => ({ ...current, [sectionId]: { ...current[sectionId], ...patch } }))
  const setProblem = (sectionId, problem) => setProblems((current) => ({ ...current, [sectionId]: problem }))

  function open(sectionId) {
    setDrafts((current) => ({ ...current, [sectionId]: sectionDraft(sectionId, org) }))
    setProblem(sectionId, NO_PROBLEMS)
    setAnnouncement('')
  }

  function close(sectionId) {
    setDrafts((current) => without(current, sectionId))
    setProblems((current) => without(current, sectionId))
  }

  function fail(sectionId, problem) {
    setProblem(sectionId, problem)
    setAttempts((current) => ({ ...current, [sectionId]: (current[sectionId] ?? 0) + 1 }))
  }

  async function save(sectionId, event) {
    event.preventDefault()
    if (busy) return
    const draft = drafts[sectionId]
    const fields = validateSection(sectionId, draft, org)
    if (Object.keys(fields).length > 0) {
      fail(sectionId, { fields, message: null })
      return
    }
    setBusy(sectionId)
    try {
      setOrg(await saveSection(org, sectionId, draft))
      close(sectionId)
      setAnnouncement(orgProfile.saved(orgProfile.sections[sectionId].title))
    } catch (error) {
      // A lapsed session is refreshed, and the page then sends them to log in.
      if (error.status === 401) refresh()
      else fail(sectionId, sectionFailure(sectionId, error, draft))
    } finally {
      setBusy(null)
    }
  }

  function pickLogo(file) {
    const problem = logoProblem(file)
    if (problem) {
      setProblem('logo', { fields: { logo: problem }, message: null })
      return
    }
    change('logo', { file, remove: false })
    setProblem('logo', NO_PROBLEMS)
  }

  return (
    <motion.div variants={stagger} initial="hidden" animate="visible">
      <motion.p variants={fadeUp} className={EYEBROW}>
        {orgProfile.eyebrow}
      </motion.p>
      <motion.h1 variants={fadeUp} className="mt-3 text-[clamp(2rem,4vw,2.75rem)] leading-tight text-balance">
        {orgProfile.heading.lead} <em>{orgProfile.heading.emphasis}</em>
      </motion.h1>
      <motion.p variants={fadeUp} className="mt-3 max-w-2xl text-fg-muted">
        {orgProfile.intro}
      </motion.p>
      <ProfileVisibility status={org.verification?.status} canEdit={canEdit} slug={org.slug} />
      {!canEdit && (
        <motion.p variants={fadeUp} className="mt-4 flex max-w-3xl items-start gap-2.5 text-sm text-fg-muted">
          <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-accent-ink" />
          {orgProfile.readOnly}
        </motion.p>
      )}
      <motion.a
        variants={fadeUp}
        href={`#${previewId}`}
        className="mt-5 inline-flex items-center gap-1.5 rounded-sm text-sm font-semibold text-accent-ink underline decoration-1 underline-offset-4 hover:decoration-2 focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-bg focus-visible:outline-none xl:hidden"
      >
        {orgProfile.jumpToPreview}
        <ArrowDown className="size-4" />
      </motion.a>

      <div className="mt-8 grid gap-8 xl:grid-cols-[minmax(0,1fr)_22rem] xl:items-start">
        <div className="min-w-0 space-y-6">
          {PROFILE_SECTIONS.map((sectionId) => {
            const draft = drafts[sectionId]
            const problem = problems[sectionId] ?? NO_PROBLEMS
            const fieldId = idFor(sectionId)
            return (
              <ProfileSection
                key={sectionId}
                title={orgProfile.sections[sectionId].title}
                canEdit={canEdit}
                editing={Boolean(draft)}
                busy={busy === sectionId}
                errors={problem.fields}
                message={problem.message}
                failedAttempts={attempts[sectionId] ?? 0}
                idFor={fieldId}
                onEdit={() => open(sectionId)}
                onCancel={() => close(sectionId)}
                onSubmit={(event) => save(sectionId, event)}
                summary={<ProfileSectionSummary sectionId={sectionId} org={org} />}
              >
                {draft && (
                  <ProfileSectionFields
                    sectionId={sectionId}
                    draft={draft}
                    org={org}
                    errors={problem.fields}
                    idFor={fieldId}
                    onChange={(patch) => change(sectionId, patch)}
                    onPickLogo={pickLogo}
                    onRemoveLogo={() => change('logo', { file: null, remove: Boolean(org.logo) })}
                  />
                )}
              </ProfileSection>
            )
          })}
        </div>
        <motion.div variants={fadeUp} className="min-w-0 xl:sticky xl:top-24">
          <ProfilePreview id={previewId} org={previewOf(org, drafts)} />
        </motion.div>
      </div>

      <p role="status" className="sr-only">
        {announcement}
      </p>
    </motion.div>
  )
}
