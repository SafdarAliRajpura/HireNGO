import mongoose from 'mongoose'
import File from '../models/File.js'
import TalentProfile from '../models/TalentProfile.js'
import { completenessChecklist, talentCompleteness } from '../rules/talentCompleteness.js'
import { FILE_FIELDS, fileView, removeFile, storeUpload } from '../services/files.js'

// The CV's file, with when it was uploaded.
const CV_FIELDS = `${FILE_FIELDS} createdAt`

/** The CV as the app sees it: { id, name, contentType, size, uploadedAt }, or null. */
function cvView(file) {
  const view = fileView(file)
  return view && { ...view, uploadedAt: file.createdAt }
}

/**
 * The profile as the app sees it. Empty text is '' and no hours or year is null, so forms can
 * use the values as they are. Without a saved profile every field is empty. name is the
 * account's name, which the editor changes too.
 */
function profileView(profile, user) {
  const saved = profile ?? {}
  return {
    name: user.name ?? '',
    headline: saved.headline ?? '',
    about: saved.about ?? '',
    intents: saved.intents ?? [],
    causes: saved.causes ?? [],
    skills: saved.skills ?? [],
    languages: (saved.languages ?? []).map(({ name, level }) => ({ name, level })),
    availability: {
      hoursPerWeek: saved.availability?.hoursPerWeek ?? null,
      modes: saved.availability?.modes ?? [],
    },
    location: {
      city: saved.location?.city ?? '',
      state: saved.location?.state ?? '',
    },
    experience: (saved.experience ?? []).map((item) => ({
      title: item.title,
      organization: item.organization,
      start: item.start,
      end: item.end ?? null,
      current: Boolean(item.current),
      summary: item.summary ?? '',
    })),
    education: (saved.education ?? []).map(({ institution, qualification, year }) => ({
      institution,
      qualification,
      year: year ?? null,
    })),
    links: (saved.links ?? []).map(({ label, url }) => ({ label, url })),
    cv: cvView(saved.cv),
    // Worked out again here, since the name lives on the account and can change on its own.
    completeness: talentCompleteness({ name: user.name, profile: saved }),
    checklist: completenessChecklist({ name: user.name, profile: saved }),
    onboarded: Boolean(saved.onboardedAt),
  }
}

/** The person's profile with its CV, or null before the first save. */
function loadProfile(userId) {
  return TalentProfile.findOne({ user: userId }).populate('cv', CV_FIELDS).lean()
}

/**
 * Sets fields on the person's profile, making it if need be, and keeps its stored completeness
 * in step. Returns { before, after }: the profile as it was (null if new) and as it is now.
 */
async function update(user, fields) {
  const before = await TalentProfile.findOneAndUpdate(
    { user: user.id },
    { $set: fields },
    { upsert: true, returnDocument: 'before', runValidators: true, setDefaultsOnInsert: true },
  ).lean()
  const after = await loadProfile(user.id)
  const completeness = talentCompleteness({ name: user.name, profile: after })
  if (after.completeness !== completeness) {
    after.completeness = completeness
    await TalentProfile.updateOne({ _id: after._id }, { $set: { completeness } })
  }
  return { before, after }
}

/** Sends { profile }, never cached. */
function send(res, profile, user) {
  res.set('Cache-Control', 'no-store')
  res.json({ profile: profileView(profile, user) })
}

/**
 * GET /api/v1/me/profile (talent)
 * Returns { profile }, empty for someone who has not saved one yet.
 */
export async function getProfile(req, res) {
  send(res, await loadProfile(req.user.id), req.user)
}

/**
 * PUT /api/v1/me/profile (talent)
 * Saves onboarding's fields from the body (see talentProfileBody) and returns { profile } with
 * its completeness. onboarded: true records when onboarding finished, the first time only.
 * (A plain $min cannot do that: MongoDB sorts null before every date, so it would keep the null.)
 */
export async function saveProfile(req, res) {
  const { onboarded, intents, causes, skills, availability, location } = req.valid.body
  const { after: profile } = await update(req.user, {
    intents,
    causes,
    skills,
    availability,
    // Empty text is stored as null, so a missing city or state means the same thing everywhere.
    location: { city: location.city || null, state: location.state || null },
  })

  // The first finish records the time; later ones keep it. (The filter also leaves alone a time
  // that another request set a moment ago.)
  if (onboarded && !profile.onboardedAt) {
    profile.onboardedAt = new Date()
    await TalentProfile.updateOne({ _id: profile._id, onboardedAt: null }, { $set: { onboardedAt: profile.onboardedAt } })
  }

  send(res, profile, req.user)
}

/**
 * PATCH /api/v1/me/profile (talent)
 * Changes the fields in the body (see talentProfilePatch), each part of the editor sending its
 * own, and returns { profile }. name changes the account's name.
 */
export async function updateProfile(req, res) {
  const { name, ...fields } = req.valid.body
  const user = { id: req.user.id, name: req.user.name }

  if (name !== undefined && name !== user.name) {
    await mongoose.connection.db
      .collection('users')
      .updateOne({ _id: new mongoose.Types.ObjectId(user.id) }, { $set: { name, updatedAt: new Date() } })
    user.name = name
  }
  if (fields.location) {
    fields.location = { city: fields.location.city || null, state: fields.location.state || null }
  }

  const { after } = await update(user, fields)
  send(res, after, user)
}

/**
 * PUT /api/v1/me/profile/cv (talent)
 * A PDF of up to 5 MB becomes the CV and returns { profile }. The CV it replaces is deleted.
 * When applications arrive, each will keep its own copy of the CV it was sent with.
 */
export async function putCv(req, res) {
  const file = await storeUpload(req, { purpose: 'cv' })
  let saved
  try {
    saved = await update(req.user, { cv: file._id })
  } catch (error) {
    await removeFile(file)
    throw error
  }
  if (saved.before?.cv) await removeFile(await File.findById(saved.before.cv))
  send(res, saved.after, req.user)
}

/** DELETE /api/v1/me/profile/cv (talent): deletes the CV and returns { profile }. */
export async function deleteCv(req, res) {
  const { before, after } = await update(req.user, { cv: null })
  if (before?.cv) await removeFile(await File.findById(before.cv))
  send(res, after, req.user)
}
