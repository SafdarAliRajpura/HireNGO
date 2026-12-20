import { ArrowDown, LockKeyhole } from 'lucide-react'
import { motion } from 'motion/react'
import { useEffect, useId, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import { talentProfile } from '../../data/talentProfile.js'
import usePrefersReducedMotion from '../../hooks/usePrefersReducedMotion.js'
import { fadeUp, stagger } from '../../lib/motion.js'
import {
  PROFILE_SECTIONS,
  cvProblem,
  previewOf,
  saveSection,
  sectionDraft,
  sectionFailure,
  sectionToOpen,
  validateSection,
} from '../../lib/talentProfileEditor.js'
import useSession from '../../session/useSession.js'
import ProfileSection from '../orgProfile/ProfileSection.jsx'
import ProfileStrength from './ProfileStrength.jsx'
import TalentPreview from './TalentPreview.jsx'
import TalentSectionFields from './TalentSectionFields.jsx'
import TalentSectionSummary from './TalentSectionSummary.jsx'

const EYEBROW = 'text-xs font-semibold tracking-[0.2em] text-accent-ink uppercase'
const NO_PROBLEMS = { fields: {}, message: null }

function without(object, key) {
  const { [key]: _removed, ...rest } = object
  return rest
}

/**
 * The talent profile editor at /app/profile: how complete the profile is, then a card for each
 * part of it beside a preview of what NGOs see, which follows what is typed. Each card opens on
 * its own and saves only its own fields; several may be open at once. ?edit=cv opens a card
 * straight away, as the home's links do. initialProfile comes from GET /me/profile.
 */
export default function TalentProfileEditor({ initialProfile }) {
  const [profile, setProfile] = useState(initialProfile)
  // The draft of each open section, by section id.
  const [drafts, setDrafts] = useState({})
  const [problems, setProblems] = useState({})
  // Failed saves by section; each one moves focus to that section's error summary.
  const [attempts, setAttempts] = useState({})
  const [busy, setBusy] = useState(null)
  const [announcement, setAnnouncement] = useState('')
  const [searchParams, setSearchParams] = useSearchParams()
  const { refresh } = useSession()
  const reducedMotion = usePrefersReducedMotion()
  const baseId = useId()
  const previewId = `${baseId}-preview`
  const requested = useRef(sectionToOpen(searchParams.get('edit')))
  // A section to bring into view once it has rendered open.
  const scrollTarget = useRef(null)

  const sectionId = (id) => `${baseId}-${id}`
  const idFor = (id) => (key) => `${baseId}-${id}-${key.replaceAll('.', '-')}`
  const change = (id, patch) => setDrafts((current) => ({ ...current, [id]: { ...current[id], ...patch } }))
  const setProblem = (id, problem) => setProblems((current) => ({ ...current, [id]: problem }))

  // Brings an opened section's card to the top of the view. Opening it already moved focus to
  // its first field, which may have scrolled only far enough to show that field.
  useEffect(() => {
    if (!scrollTarget.current) return
    document.getElementById(sectionId(scrollTarget.current))?.scrollIntoView({
      block: 'start',
      behavior: reducedMotion ? 'auto' : 'smooth',
    })
    scrollTarget.current = null
  })

  /** Opens a section from elsewhere on the page (the meter's button) and brings it into view. */
  function openAndShow(id) {
    scrollTarget.current = id
    if (drafts[id]) {
      document.getElementById(sectionId(id))?.querySelector('input:not([type="hidden"]), select, textarea, button')?.focus()
      setAnnouncement('')
    } else {
      open(id)
    }
  }

  function open(id) {
    setDrafts((current) => ({ ...current, [id]: sectionDraft(id, profile) }))
    setProblem(id, NO_PROBLEMS)
    setAnnouncement('')
  }

  // A link such as /app/profile?edit=cv opens that section once, then leaves the address clean
  // without scrolling back to the top.
  useEffect(() => {
    const id = requested.current
    if (!id) return
    requested.current = null
    scrollTarget.current = id
    setDrafts((current) => (current[id] ? current : { ...current, [id]: sectionDraft(id, initialProfile) }))
    setSearchParams(
      (params) => {
        params.delete('edit')
        return params
      },
      { replace: true, state: { keepScroll: true } },
    )
  }, [initialProfile, setSearchParams])

  function close(id) {
    setDrafts((current) => without(current, id))
    setProblems((current) => without(current, id))
  }

  function fail(id, problem) {
    setProblem(id, problem)
    setAttempts((current) => ({ ...current, [id]: (current[id] ?? 0) + 1 }))
  }

  async function save(id, event) {
    event.preventDefault()
    if (busy) return
    const draft = drafts[id]
    const fields = validateSection(id, draft)
    if (Object.keys(fields).length > 0) {
      fail(id, { fields, message: null })
      return
    }
    setBusy(id)
    try {
      const saved = await saveSection(profile, id, draft)
      setProfile(saved)
      close(id)
      setAnnouncement(talentProfile.saved(talentProfile.sections[id].title))
      // The name shows in the top bar too.
      if (saved.name !== profile.name) refresh()
    } catch (error) {
      // A lapsed session is refreshed, and the page then sends them to log in.
      if (error.status === 401) refresh()
      else fail(id, sectionFailure(id, error, draft))
    } finally {
      setBusy(null)
    }
  }

  function pickCv(file) {
    const problem = cvProblem(file)
    if (problem) {
      setProblem('cv', { fields: { cv: problem }, message: null })
      return
    }
    change('cv', { file, remove: false })
    setProblem('cv', NO_PROBLEMS)
  }

  return (
    <motion.div variants={stagger} initial="hidden" animate="visible">
      <motion.p variants={fadeUp} className={EYEBROW}>
        {talentProfile.eyebrow}
      </motion.p>
      <motion.h1 variants={fadeUp} className="mt-3 text-[clamp(2rem,4vw,2.75rem)] leading-tight text-balance">
        {talentProfile.heading.lead} <em>{talentProfile.heading.emphasis}</em>
      </motion.h1>
      <motion.p variants={fadeUp} className="mt-3 max-w-2xl text-fg-muted">
        {talentProfile.intro}
      </motion.p>
      <motion.p variants={fadeUp} className="mt-4 flex max-w-3xl items-start gap-2.5 text-sm text-fg-muted">
        <LockKeyhole aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-accent-ink" />
        {talentProfile.privacy}
      </motion.p>

      <ProfileStrength profile={profile} onOpen={openAndShow} />

      <motion.a
        variants={fadeUp}
        href={`#${previewId}`}
        className="mt-5 inline-flex items-center gap-1.5 rounded-sm text-sm font-semibold text-accent-ink underline decoration-1 underline-offset-4 hover:decoration-2 focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-bg focus-visible:outline-none xl:hidden"
      >
        {talentProfile.jumpToPreview}
        <ArrowDown className="size-4" />
      </motion.a>

      <div className="mt-8 grid gap-8 xl:grid-cols-[minmax(0,1fr)_22rem] xl:items-start">
        <div className="min-w-0 space-y-6">
          {PROFILE_SECTIONS.map((id) => {
            const draft = drafts[id]
            const problem = problems[id] ?? NO_PROBLEMS
            const fieldId = idFor(id)
            return (
              <ProfileSection
                key={id}
                id={sectionId(id)}
                title={talentProfile.sections[id].title}
                canEdit
                editing={Boolean(draft)}
                busy={busy === id}
                errors={problem.fields}
                message={problem.message}
                failedAttempts={attempts[id] ?? 0}
                idFor={fieldId}
                onEdit={() => open(id)}
                onCancel={() => close(id)}
                onSubmit={(event) => save(id, event)}
                summary={<TalentSectionSummary sectionId={id} profile={profile} />}
              >
                {draft && (
                  <TalentSectionFields
                    sectionId={id}
                    draft={draft}
                    profile={profile}
                    errors={problem.fields}
                    idFor={fieldId}
                    onChange={(patch) => change(id, patch)}
                    onPickCv={pickCv}
                    onRemoveCv={() => change('cv', { file: null, remove: Boolean(profile.cv) })}
                  />
                )}
              </ProfileSection>
            )
          })}
        </div>
        <motion.div variants={fadeUp} className="min-w-0 xl:sticky xl:top-24">
          <TalentPreview id={previewId} profile={previewOf(profile, drafts)} />
        </motion.div>
      </div>

      <p role="status" className="sr-only">
        {announcement}
      </p>
    </motion.div>
  )
}
