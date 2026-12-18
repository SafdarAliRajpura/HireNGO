import TalentProfile from '../models/TalentProfile.js'
import { completenessChecklist, talentCompleteness } from '../rules/talentCompleteness.js'

/**
 * The profile as the app sees it. Empty text is '' and no hours is null, so forms can use
 * the values as they are. Without a saved profile every field is empty.
 */
function profileView(profile, user) {
  const saved = profile ?? {}
  return {
    intents: saved.intents ?? [],
    causes: saved.causes ?? [],
    skills: saved.skills ?? [],
    availability: {
      hoursPerWeek: saved.availability?.hoursPerWeek ?? null,
      modes: saved.availability?.modes ?? [],
    },
    location: {
      city: saved.location?.city ?? '',
      state: saved.location?.state ?? '',
    },
    // Worked out again here, since the name lives on the account and can change on its own.
    completeness: talentCompleteness({ name: user.name, profile: saved }),
    checklist: completenessChecklist({ name: user.name, profile: saved }),
    onboarded: Boolean(saved.onboardedAt),
  }
}

/**
 * GET /api/v1/me/profile (talent)
 * Returns { profile }, empty for someone who has not saved one yet.
 */
export async function getProfile(req, res) {
  const profile = await TalentProfile.findOne({ user: req.user.id }).lean()
  res.set('Cache-Control', 'no-store')
  res.json({ profile: profileView(profile, req.user) })
}

/**
 * PUT /api/v1/me/profile (talent)
 * Saves the whole profile from the body (see talentProfileBody) and returns { profile } with
 * its completeness. onboarded: true records when onboarding finished, the first time only.
 * (A plain $min cannot do that: MongoDB sorts null before every date, so it would keep the null.)
 */
export async function saveProfile(req, res) {
  const { onboarded, intents, causes, skills, availability, location } = req.valid.body
  const fields = {
    intents,
    causes,
    skills,
    availability,
    // Empty text is stored as null, so a missing city or state means the same thing everywhere.
    location: { city: location.city || null, state: location.state || null },
  }

  const completeness = talentCompleteness({ name: req.user.name, profile: fields })
  const profile = await TalentProfile.findOneAndUpdate(
    { user: req.user.id },
    { $set: { ...fields, completeness } },
    { upsert: true, returnDocument: 'after', runValidators: true, setDefaultsOnInsert: true },
  ).lean()

  // The first finish records the time; later ones keep it. (The filter also leaves alone a time
  // that another request set a moment ago.)
  if (onboarded && !profile.onboardedAt) {
    profile.onboardedAt = new Date()
    await TalentProfile.updateOne({ _id: profile._id, onboardedAt: null }, { $set: { onboardedAt: profile.onboardedAt } })
  }

  res.json({ profile: profileView(profile, req.user) })
}
