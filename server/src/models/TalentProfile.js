import mongoose from 'mongoose'
import { CATEGORIES, WORK_MODES } from '../constants/jobOptions.js'
import { CITY_MAX_LENGTH, INDIAN_STATES } from '../constants/places.js'
import {
  ABOUT_MAX_LENGTH,
  EMPLOYER_MAX_LENGTH,
  EXPERIENCE_SUMMARY_MAX_LENGTH,
  HEADLINE_MAX_LENGTH,
  HOURS_PER_WEEK_MAX,
  HOURS_PER_WEEK_MIN,
  INSTITUTION_MAX_LENGTH,
  LANGUAGE_LEVELS,
  LANGUAGE_MAX_LENGTH,
  LINK_LABEL_MAX_LENGTH,
  LINK_URL_MAX_LENGTH,
  MAX_EDUCATION,
  MAX_EXPERIENCE,
  MAX_LANGUAGES,
  MAX_LINKS,
  MAX_SKILLS,
  QUALIFICATION_MAX_LENGTH,
  ROLE_TITLE_MAX_LENGTH,
  SKILL_MAX_LENGTH,
  TALENT_INTENTS,
} from '../constants/talentProfile.js'

const atMost = (max, message) => ({ validator: (list) => list.length <= max, message })

// A month, as "2024-06".
const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/

const languageSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: LANGUAGE_MAX_LENGTH },
    level: { type: String, enum: LANGUAGE_LEVELS, required: true },
  },
  { _id: false },
)

// A job or volunteering role. end is null while it is current.
const experienceSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: ROLE_TITLE_MAX_LENGTH },
    organization: { type: String, required: true, trim: true, maxlength: EMPLOYER_MAX_LENGTH },
    start: { type: String, required: true, match: MONTH },
    end: { type: String, match: MONTH, default: null },
    current: { type: Boolean, default: false },
    summary: { type: String, maxlength: EXPERIENCE_SUMMARY_MAX_LENGTH, default: null },
  },
  { _id: false },
)

// year is when the course ended or will end, and may be left out.
const educationSchema = new mongoose.Schema(
  {
    institution: { type: String, required: true, trim: true, maxlength: INSTITUTION_MAX_LENGTH },
    qualification: { type: String, required: true, trim: true, maxlength: QUALIFICATION_MAX_LENGTH },
    year: { type: Number, default: null },
  },
  { _id: false },
)

const linkSchema = new mongoose.Schema(
  {
    label: { type: String, required: true, trim: true, maxlength: LINK_LABEL_MAX_LENGTH },
    url: { type: String, required: true, maxlength: LINK_URL_MAX_LENGTH },
  },
  { _id: false },
)

// A job seeker's or volunteer's profile, one per talent account (docs/MVP_SPEC.md, 7.2).
// Onboarding fills intents, causes, skills, availability and location; the profile editor
// changes those and the rest. Every onboarding step can be skipped, so every field may be empty.
// The handle and visibility wait for the public talent page; until then every profile is
// private, seen only by NGOs the person applies to.
const talentProfileSchema = new mongoose.Schema(
  {
    // The users collection belongs to the sign-in service, so this holds its _id without a ref.
    user: { type: mongoose.Schema.Types.ObjectId, required: true, unique: true },
    intents: [{ type: String, enum: TALENT_INTENTS }],
    causes: {
      type: [{ type: String, enum: CATEGORIES }],
      validate: atMost(CATEGORIES.length, 'Pick each cause once.'),
    },
    skills: {
      type: [{ type: String, trim: true, maxlength: SKILL_MAX_LENGTH }],
      validate: atMost(MAX_SKILLS, `A profile can list up to ${MAX_SKILLS} skills.`),
    },
    availability: {
      hoursPerWeek: { type: Number, min: HOURS_PER_WEEK_MIN, max: HOURS_PER_WEEK_MAX, default: null },
      modes: [{ type: String, enum: WORK_MODES }],
    },
    location: {
      city: { type: String, trim: true, maxlength: CITY_MAX_LENGTH, default: null },
      state: { type: String, enum: INDIAN_STATES, default: null },
    },
    headline: { type: String, trim: true, maxlength: HEADLINE_MAX_LENGTH, default: null },
    about: { type: String, maxlength: ABOUT_MAX_LENGTH, default: null },
    languages: {
      type: [languageSchema],
      validate: atMost(MAX_LANGUAGES, `A profile can list up to ${MAX_LANGUAGES} languages.`),
    },
    experience: {
      type: [experienceSchema],
      validate: atMost(MAX_EXPERIENCE, `A profile can list up to ${MAX_EXPERIENCE} roles.`),
    },
    education: {
      type: [educationSchema],
      validate: atMost(MAX_EDUCATION, `A profile can list up to ${MAX_EDUCATION} courses.`),
    },
    links: {
      type: [linkSchema],
      validate: atMost(MAX_LINKS, `A profile can list up to ${MAX_LINKS} links.`),
    },
    // The current CV, a PDF. Applications will keep the CV they were sent with.
    cv: { type: mongoose.Schema.Types.ObjectId, ref: 'File', default: null },
    completeness: { type: Number, min: 0, max: 100, default: 0 },
    // When the person finished onboarding; null until then.
    onboardedAt: { type: Date, default: null },
  },
  { timestamps: true, collection: 'talentProfiles' },
)

// For finding people by cause. MongoDB cannot put two array fields in one index, so the
// spec's { causes, intents } index is on causes alone; intents has only three values.
talentProfileSchema.index({ causes: 1 })

export default mongoose.model('TalentProfile', talentProfileSchema)
