import { workModes } from '../../data/jobOptions.js'
import { onboarding } from '../../data/onboarding.js'
import { talentProfile } from '../../data/talentProfile.js'
import { intentNames, languageNames } from '../../lib/talentProfileEditor.js'
import CauseTag from '../jobs/CauseTag.jsx'
import SummaryList from '../orgProfile/SummaryList.jsx'
import CvFile from './CvFile.jsx'
import EducationList from './EducationList.jsx'
import ExperienceList from './ExperienceList.jsx'
import ProfileLinks from './ProfileLinks.jsx'

const sections = talentProfile.sections
const labels = talentProfile.summary
const availabilityCopy = onboarding.steps[3]
const EMPTY = 'text-fg-muted italic'

/** What one profile section holds now, as saved: shown while it is not being edited. */
export default function TalentSectionSummary({ sectionId, profile }) {
  const copy = sections[sectionId]

  switch (sectionId) {
    case 'basics':
      return (
        <SummaryList
          items={[
            { label: copy.name.label, value: profile.name },
            { label: copy.headline.label, value: profile.headline },
          ]}
        />
      )

    case 'about':
      return profile.about ? (
        <p className="leading-relaxed break-words whitespace-pre-line text-fg">{profile.about}</p>
      ) : (
        <p className={EMPTY}>{copy.empty}</p>
      )

    case 'experience':
      return profile.experience.length > 0 ? <ExperienceList items={profile.experience} /> : <p className={EMPTY}>{copy.empty}</p>

    case 'education':
      return profile.education.length > 0 ? <EducationList items={profile.education} /> : <p className={EMPTY}>{copy.empty}</p>

    case 'skills':
      return (
        <SummaryList
          items={[
            {
              label: labels.skills,
              value: profile.skills.length > 0 && (
                <ul className="flex flex-wrap gap-2">
                  {profile.skills.map((skill) => (
                    <li key={skill} className="rounded-full border border-border bg-bg px-3 py-1 text-sm font-semibold text-fg">
                      {skill}
                    </li>
                  ))}
                </ul>
              ),
              wide: true,
            },
            { label: labels.languages, value: languageNames(profile.languages), wide: true },
          ]}
        />
      )

    case 'looking':
      return (
        <SummaryList
          items={[
            { label: labels.lookingFor, value: intentNames(profile.intents), wide: true },
            {
              label: labels.causes,
              value: profile.causes.length > 0 && (
                <ul className="flex flex-wrap gap-2">
                  {profile.causes.map((cause) => (
                    <li key={cause}>
                      <CauseTag category={cause} />
                    </li>
                  ))}
                </ul>
              ),
              wide: true,
            },
          ]}
        />
      )

    case 'availability': {
      const { hoursPerWeek, modes } = profile.availability
      const place = [profile.location.city, profile.location.state].filter(Boolean).join(', ')
      return (
        <SummaryList
          items={[
            { label: availabilityCopy.hours.label, value: hoursPerWeek ? labels.hoursValue(hoursPerWeek) : '' },
            {
              label: labels.modes,
              value: workModes
                .filter((mode) => modes.includes(mode.id))
                .map((mode) => mode.label)
                .join(', '),
            },
            { label: labels.place, value: place, wide: true },
          ]}
        />
      )
    }

    case 'cv':
      return profile.cv ? <CvFile copy={copy.field} file={profile.cv} /> : <p className={EMPTY}>{copy.none}</p>

    case 'links':
      return profile.links.length > 0 ? (
        <ProfileLinks links={profile.links} newTab={talentProfile.preview.newTab} />
      ) : (
        <p className={EMPTY}>{copy.empty}</p>
      )

    default:
      return null
  }
}
