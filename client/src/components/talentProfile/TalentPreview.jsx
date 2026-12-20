import { MapPin } from 'lucide-react'
import { useId } from 'react'
import { workModes } from '../../data/jobOptions.js'
import { talentProfile } from '../../data/talentProfile.js'
import { initials } from '../../lib/initials.js'
import { intentNames, languageNames } from '../../lib/talentProfileEditor.js'
import CauseTag from '../jobs/CauseTag.jsx'
import WovenPattern from '../thread/WovenPattern.jsx'
import CvFile from './CvFile.jsx'
import EducationList from './EducationList.jsx'
import ExperienceList from './ExperienceList.jsx'
import ProfileLinks from './ProfileLinks.jsx'

const copy = talentProfile.preview
const EYEBROW = 'text-xs font-semibold tracking-[0.2em] text-accent-ink uppercase'
const PART = 'mt-6 border-t border-border pt-5'
const PART_LABEL = 'mb-3 text-xs font-semibold tracking-[0.14em] text-fg-muted uppercase'
const listFormat = new Intl.ListFormat('en-IN', { style: 'long', type: 'disjunction' })

/**
 * The profile as an NGO sees it when someone applies, drawn from `profile`: the saved profile
 * with any open section's draft laid over it (see previewOf), so it follows what is typed.
 * Parts with nothing in them stay out. id lets the page link to it.
 */
export default function TalentPreview({ profile, id }) {
  const headingId = useId()
  const place = [profile.location.city, profile.location.state].filter(Boolean).join(', ')
  const modes = workModes.filter((mode) => profile.availability.modes.includes(mode.id)).map((mode) => mode.label)
  const lookingFor = [
    intentNames(profile.intents),
    profile.availability.hoursPerWeek && copy.hours(profile.availability.hoursPerWeek),
    modes.length > 0 && listFormat.format(modes),
  ].filter(Boolean)

  return (
    <section id={id} aria-labelledby={headingId} className="scroll-mt-24 rounded-3xl border border-border bg-surface p-4 shadow-soft sm:p-5">
      <div className="px-2 pt-2">
        <p className={EYEBROW}>{copy.label}</p>
        <h2 id={headingId} className="mt-2 text-xl leading-snug">
          {copy.title}
        </h2>
        <p className="mt-1 text-sm text-fg-muted">{copy.note}</p>
      </div>

      <div className="mt-5 overflow-hidden rounded-2xl border border-border bg-bg">
        <div aria-hidden="true" className="relative h-20 bg-indigo">
          <WovenPattern color="var(--accent)" weftColor="#efe8d8" density={0.9} opacity={0.14} />
        </div>
        <div className="px-5 pb-6">
          <span
            aria-hidden="true"
            className="relative -mt-8 inline-flex size-16 items-center justify-center rounded-full border-4 border-bg bg-accent text-lg font-bold text-indigo shadow-soft"
          >
            {initials(profile.name)}
          </span>
          <p className="type-display mt-3 text-2xl leading-tight font-medium break-words text-fg">{profile.name}</p>
          {profile.headline && <p className="mt-1 break-words text-fg">{profile.headline}</p>}
          {place && (
            <p className="mt-1.5 inline-flex items-center gap-1.5 text-sm text-fg-muted">
              <MapPin className="size-4 shrink-0 text-accent-ink" />
              {place}
            </p>
          )}

          {profile.about && (
            <div className={PART}>
              <p className={PART_LABEL}>{copy.about}</p>
              <p className="text-sm leading-relaxed break-words whitespace-pre-line text-fg">{profile.about}</p>
            </div>
          )}

          {profile.experience.length > 0 && (
            <div className={PART}>
              <p className={PART_LABEL}>{copy.experience}</p>
              <ExperienceList items={profile.experience} compact />
            </div>
          )}

          {profile.education.length > 0 && (
            <div className={PART}>
              <p className={PART_LABEL}>{copy.education}</p>
              <EducationList items={profile.education} compact />
            </div>
          )}

          {profile.skills.length > 0 && (
            <div className={PART}>
              <p className={PART_LABEL}>{copy.skills}</p>
              <ul className="flex flex-wrap gap-1.5">
                {profile.skills.map((skill) => (
                  <li key={skill} className="rounded-full border border-border bg-surface px-2.5 py-0.5 text-sm text-fg">
                    {skill}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {profile.languages.length > 0 && (
            <div className={PART}>
              <p className={PART_LABEL}>{copy.languages}</p>
              <p className="text-sm text-fg">{languageNames(profile.languages)}</p>
            </div>
          )}

          {(lookingFor.length > 0 || profile.causes.length > 0) && (
            <div className={PART}>
              <p className={PART_LABEL}>{copy.lookingFor}</p>
              {lookingFor.length > 0 && <p className="text-sm text-fg first-letter:uppercase">{lookingFor.join(' · ')}</p>}
              {profile.causes.length > 0 && (
                <ul className={`flex flex-wrap gap-2 ${lookingFor.length > 0 ? 'mt-3' : ''}`}>
                  {profile.causes.map((cause) => (
                    <li key={cause}>
                      <CauseTag category={cause} />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {profile.links.length > 0 && (
            <div className={PART}>
              <p className={PART_LABEL}>{copy.online}</p>
              <ProfileLinks links={profile.links} newTab={copy.newTab} />
            </div>
          )}

          {profile.cv && (
            <div className={PART}>
              <p className={PART_LABEL}>{copy.cv}</p>
              <CvFile copy={talentProfile.sections.cv.field} file={profile.cv} />
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
