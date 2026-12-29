import { ArrowRight, CalendarClock, CalendarRange, Clock, GraduationCap, HandCoins, MapPin, ShieldCheck } from 'lucide-react'
import { useId } from 'react'
import { Link } from 'react-router'
import { areaRoots } from '../../data/areaRoots.js'
import { fellowshipTerms } from '../../data/fellowships.js'
import { pages } from '../../data/pages.js'
import { roleWizard } from '../../data/roleWizard.js'
import {
  formatCohortStart,
  formatCommitment,
  formatCredit,
  formatDuration,
  formatMonths,
  formatPlace,
  openToLabels,
} from '../../lib/jobFormat.js'
import { previewRole } from '../../lib/roleWizard.js'
import ApplyPanel from '../jobs/ApplyPanel.jsx'
import CauseTag from '../jobs/CauseTag.jsx'
import DetailSection from '../jobs/DetailSection.jsx'
import NgoPanel from '../jobs/NgoPanel.jsx'
import TypeBadge from '../jobs/TypeBadge.jsx'
import { FOCUS_RING } from '../forms/fieldStyles.js'

const copy = roleWizard.preview
const sections = pages.jobDetail.sections
const EYEBROW = 'text-xs font-semibold tracking-[0.2em] text-accent-ink uppercase'
const VERIFICATION_PATH = `${areaRoots.ngo}/verification`
const yesNo = Object.fromEntries(roleWizard.questions.preferred.yesno.map((answer) => [answer.value, answer.label]))

/**
 * Step 5: the role as its page will show it (the same sections, apply card and NGO card), then
 * its screening questions, which the page does not show, and a reminder of the house rules the
 * scam checks look for. A draft of an organization that is not verified yet says why it cannot
 * be published, with a link to verification.
 */
export default function PreviewStep({ form, role, org, draft, verified }) {
  const titleId = useId()
  const applyId = useId()
  const ngoId = useId()
  const questionsId = useId()
  const job = previewRole(form, { role, org })
  const ngo = { ...org, verified, profile: false }
  const facts = [
    { id: 'place', Icon: MapPin, text: formatPlace(job) },
    { id: 'commitment', Icon: Clock, text: formatCommitment(job) },
  ]
  if (job.type === 'internship') {
    const duration = formatDuration(job.internship)
    const credit = formatCredit(job.internship)
    if (duration) facts.push({ id: 'duration', Icon: CalendarRange, text: duration })
    if (credit) facts.push({ id: 'credit', Icon: GraduationCap, text: credit })
  }
  if (job.type === 'fellowship') {
    const months = formatMonths(job.fellowship)
    const starts = formatCohortStart(job.fellowship)
    if (months) facts.push({ id: 'months', Icon: CalendarRange, text: months })
    if (starts) facts.push({ id: 'starts', Icon: CalendarClock, text: fellowshipTerms.startsOn(starts) })
  }

  return (
    <div className="space-y-10">
      <section aria-labelledby={titleId} className="rounded-3xl border border-dashed border-border bg-bg p-5 sm:p-8">
        <p className={EYEBROW}>{copy.label}</p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <CauseTag category={job.category} />
          <TypeBadge type={job.type} />
        </div>
        <h2 id={titleId} className="mt-4 text-[clamp(1.75rem,4vw,2.5rem)] leading-tight break-words text-balance">
          {job.title}
        </h2>
        <p className="mt-3 text-fg-muted">
          {copy.at} <span className="font-semibold text-fg">{org.name}</span>
        </p>
        {job.summary && <p className="mt-4 text-lg text-fg">{job.summary}</p>}
        <ul className="mt-5 flex flex-wrap gap-2">
          {facts.map(({ id, Icon, text }) => (
            <li
              key={id}
              className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3.5 py-1.5 text-sm font-semibold text-fg"
            >
              <Icon aria-hidden="true" className="size-4 text-fg-muted" />
              {text}
            </li>
          ))}
        </ul>

        <div className="mt-10 space-y-10">
          <DetailSection title={sections.about} paragraphs={job.description} />
          <DetailSection title={sections.responsibilities} items={job.responsibilities} />
          <DetailSection title={sections.requirements} items={job.requirements} />
          {job.type === 'fellowship' && <DetailSection title={fellowshipTerms.openTo} items={openToLabels(job.fellowship)} />}
          <DetailSection title={sections.skills} chips={job.skills} />
          <DetailSection title={sections.benefits} items={job.benefits} />
        </div>

        <div className="mt-10 space-y-6">
          <ApplyPanel job={job} headingId={applyId} preview />
          <NgoPanel ngo={ngo} headingId={ngoId} />
        </div>
      </section>

      {job.questions.length > 0 && (
        <section aria-labelledby={questionsId}>
          <h2 id={questionsId} className="text-2xl">
            {copy.questions.heading}
          </h2>
          <p className="mt-2 text-sm text-fg-muted">{copy.questions.note}</p>
          <ol className="mt-4 space-y-3">
            {job.questions.map((question, index) => {
              const details = [
                question.kind === 'choice'
                  ? `${copy.questions.kinds.choice}: ${question.options.join(' / ')}`
                  : copy.questions.kinds[question.kind],
                question.required && copy.questions.required,
                question.preferred && copy.questions.preferred(yesNo[question.preferred] ?? question.preferred),
              ].filter(Boolean)
              return (
                <li key={question.id} className="rounded-2xl border border-border bg-bg/50 p-4">
                  <p className="font-semibold break-words text-fg">
                    {index + 1}. {question.prompt}
                  </p>
                  <p className="mt-1 text-sm break-words text-fg-muted">{details.join(' · ')}</p>
                </li>
              )
            })}
          </ol>
        </section>
      )}

      <section aria-label={copy.rules.title} className="rounded-2xl border border-border bg-bg/50 p-5">
        <p className="flex items-center gap-2 font-semibold text-fg">
          <HandCoins aria-hidden="true" className="size-5 shrink-0 text-accent-ink" />
          {copy.rules.title}
        </p>
        <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-fg-muted marker:text-accent">
          {copy.rules.points.map((point) => (
            <li key={point}>{point}</li>
          ))}
        </ul>
      </section>

      {draft && !verified && (
        <div className="rounded-2xl border-2 border-accent/60 bg-accent/10 p-5">
          <p className="flex items-center gap-2 font-semibold text-fg">
            <ShieldCheck aria-hidden="true" className="size-5 shrink-0 text-accent-ink" />
            {copy.unverified.title}
          </p>
          <p className="mt-1 text-sm text-fg-muted">{copy.unverified.body}</p>
          <Link
            to={VERIFICATION_PATH}
            className={`group mt-3 inline-flex min-h-11 items-center gap-2 rounded-full font-semibold text-accent-ink ${FOCUS_RING}`}
          >
            {copy.unverified.link}
            <ArrowRight
              aria-hidden="true"
              className="size-4 transition-transform group-hover:translate-x-1 motion-reduce:transition-none"
            />
          </Link>
        </div>
      )}
    </div>
  )
}
