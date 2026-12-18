import mongoose from 'mongoose'
import { CATEGORIES, WORK_MODES } from '../constants/jobOptions.js'
import { CITY_MAX_LENGTH, INDIAN_STATES } from '../constants/places.js'
import {
  HOURS_PER_WEEK_MAX,
  HOURS_PER_WEEK_MIN,
  MAX_SKILLS,
  SKILL_MAX_LENGTH,
  TALENT_INTENTS,
} from '../constants/talentProfile.js'

const atMost = (max, message) => ({ validator: (list) => list.length <= max, message })

// A job seeker's or volunteer's profile, one per talent account (docs/MVP_SPEC.md, 7.2).
// Onboarding fills intents, causes, skills, availability and location; the profile editor
// adds the other fields later. Every onboarding step can be skipped, so every field may be empty.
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
