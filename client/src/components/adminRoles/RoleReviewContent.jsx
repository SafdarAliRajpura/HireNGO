import { ExternalLink } from 'lucide-react'
import { adminRoles } from '../../data/adminRoles.js'
import { matchesByField } from '../../lib/adminRoles.js'
import { fellowshipTerms } from '../../data/fellowships.js'
import { internshipTerms } from '../../data/internships.js'
import {
  causeOf,
  creditAnswer,
  formatCohortStart,
  formatCommitment,
  formatDate,
  formatDuration,
  formatFellowshipStipend,
  formatMonths,
  formatPay,
  formatPlace,
  formatStipend,
  openToLabels,
  rolePath,
} from '../../lib/jobFormat.js'
import DetailRow from '../adminVerifications/DetailRow.jsx'
import MarkedText from './MarkedText.jsx'

const copy = adminRoles.review.role
const SUBHEADING = 'text-sm font-semibold text-fg'
const LINK =
  'inline-flex items-center gap-1.5 rounded-sm font-semibold text-accent-ink underline decoration-accent/50 underline-offset-4 hover:decoration-accent focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-surface focus-visible:outline-none'
const FLAGGED = 'rounded-sm bg-madder/15 px-0.5 text-fg underline decoration-madder decoration-2 underline-offset-2'

/** "2027-01-22" as a date in the reader's calendar, so the day never shifts. */
function dayOf(text) {
  const [year, month, day] = text.split('-').map(Number)
  return formatDate(new Date(year, month - 1, day))
}

/**
 * The role as its page would show it, for the moderator to read: the details, then every part
 * of the text with the words the checks matched marked in place, and the screening questions.
 */
export default function RoleReviewContent({ role, flags, showsPublicPage }) {
  const matches = matchesByField(flags)
  const at = (field) => matches.get(field)
  const payFlagged = flags.some((flag) => flag.field === 'pay')
  const pay = role.type === 'job' && role.pay ? formatPay(role.pay) : null
  const stipendFlagged = flags.some((flag) => flag.field === `${role.type}.stipend`)
  let stipend = null
  if (role.type === 'internship') stipend = formatStipend(role.internship)
  else if (role.type === 'fellowship') stipend = formatFellowshipStipend(role.fellowship)
  const openTo = role.type === 'fellowship' ? openToLabels(role.fellowship) : []

  const list = (field) =>
    role[field]?.length > 0 && (
      <section>
        <h3 className={SUBHEADING}>{copy[field]}</h3>
        <ul className="mt-2 list-disc space-y-1.5 pl-5 text-fg marker:text-accent">
          {role[field].map((text, index) => (
            <li key={index}>
              <MarkedText text={text} matches={at(`${field}.${index}`)} />
            </li>
          ))}
        </ul>
      </section>
    )

  return (
    <div className="space-y-8">
      <dl className="grid gap-6 @md:grid-cols-2">
        <DetailRow label={copy.type}>{copy.types[role.type] ?? copy.notGiven}</DetailRow>
        <DetailRow label={copy.cause}>{role.category ? causeOf(role.category).label : copy.notGiven}</DetailRow>
        <DetailRow label={copy.commitment}>{role.commitment ? formatCommitment(role) : copy.notGiven}</DetailRow>
        <DetailRow label={copy.place}>{role.mode ? formatPlace(role) : copy.notGiven}</DetailRow>
        {role.type === 'job' && (
          <DetailRow label={copy.pay}>
            {pay && payFlagged ? (
              <mark className="rounded-sm bg-madder/15 px-0.5 text-fg underline decoration-madder decoration-2 underline-offset-2">{pay}</mark>
            ) : (
              (pay ?? copy.notGiven)
            )}
          </DetailRow>
        )}
        {role.type === 'internship' && (
          <>
            <DetailRow label={internshipTerms.stipend}>
              {stipend && stipendFlagged ? (
                <mark className="rounded-sm bg-madder/15 px-0.5 text-fg underline decoration-madder decoration-2 underline-offset-2">{stipend}</mark>
              ) : (
                (stipend ?? copy.notGiven)
              )}
            </DetailRow>
            <DetailRow label={internshipTerms.duration}>{formatDuration(role.internship) ?? copy.notGiven}</DetailRow>
            <DetailRow label={internshipTerms.credit}>{creditAnswer(role.internship)}</DetailRow>
          </>
        )}
        {role.type === 'fellowship' && (
          <>
            <DetailRow label={fellowshipTerms.stipend}>
              {stipend && stipendFlagged ? <mark className={FLAGGED}>{stipend}</mark> : (stipend ?? copy.notGiven)}
            </DetailRow>
            <DetailRow label={fellowshipTerms.length}>{formatMonths(role.fellowship) ?? copy.notGiven}</DetailRow>
            <DetailRow label={fellowshipTerms.starts}>{formatCohortStart(role.fellowship) ?? copy.notGiven}</DetailRow>
            <DetailRow label={fellowshipTerms.openTo}>{openTo.length > 0 ? openTo.join(', ') : copy.notGiven}</DetailRow>
          </>
        )}
        <DetailRow label={copy.openings}>{role.openings ?? copy.notGiven}</DetailRow>
        <DetailRow label={copy.deadline}>{role.deadline ? dayOf(role.deadline) : copy.notGiven}</DetailRow>
        <DetailRow label={copy.cv}>{role.requiresCv ? copy.cvAsked : copy.cvNotAsked}</DetailRow>
        <DetailRow label={copy.applyEmail} wide>
          <span className="break-all">{role.applyEmail ?? copy.notGiven}</span>
        </DetailRow>
      </dl>

      {showsPublicPage && (
        <a href={rolePath(role)} target="_blank" rel="noreferrer" className={LINK}>
          {copy.publicPage}
          <ExternalLink className="size-4" />
          <span className="sr-only"> {copy.newTab}</span>
        </a>
      )}

      {role.summary && (
        <section>
          <h3 className={SUBHEADING}>{copy.summary}</h3>
          <p className="mt-2 text-fg">
            <MarkedText text={role.summary} matches={at('summary')} />
          </p>
        </section>
      )}

      {role.description?.length > 0 && (
        <section>
          <h3 className={SUBHEADING}>{copy.description}</h3>
          <div className="mt-2 space-y-3 text-fg">
            {role.description.map((text, index) => (
              <p key={index}>
                <MarkedText text={text} matches={at(`description.${index}`)} />
              </p>
            ))}
          </div>
        </section>
      )}

      {list('responsibilities')}
      {list('requirements')}

      {role.skills?.length > 0 && (
        <section>
          <h3 className={SUBHEADING}>{copy.skills}</h3>
          <ul className="mt-2 flex flex-wrap gap-2">
            {role.skills.map((skill, index) => (
              <li key={index} className="rounded-full border border-border bg-bg px-3 py-1 text-sm text-fg">
                <MarkedText text={skill} matches={at(`skills.${index}`)} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {list('benefits')}

      {role.questions?.length > 0 && (
        <section>
          <h3 className={SUBHEADING}>{copy.questions}</h3>
          <ol className="mt-2 space-y-3">
            {role.questions.map((question, index) => (
              <li key={question.id} className="rounded-2xl border border-border bg-bg/60 p-4">
                <p className="font-semibold text-fg">
                  {index + 1}. <MarkedText text={question.prompt} matches={at(`questions.${index}.prompt`)} />
                </p>
                {question.kind === 'choice' && (
                  <ul className="mt-2 flex flex-wrap gap-2">
                    {question.options.map((option, n) => (
                      <li key={n} className="rounded-full border border-border px-3 py-1 text-sm text-fg">
                        <MarkedText text={option} matches={at(`questions.${index}.options.${n}`)} />
                      </li>
                    ))}
                  </ul>
                )}
                <p className="mt-2 text-sm text-fg-muted">
                  {[copy.kinds[question.kind], question.required && copy.required, question.preferred && copy.preferred(question.preferred)]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  )
}
