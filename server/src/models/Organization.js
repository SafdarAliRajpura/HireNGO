import mongoose from 'mongoose'
import { CATEGORIES } from '../constants/jobOptions.js'
import {
  BADGES,
  DOCUMENT_KINDS,
  EMAIL_MAX_LENGTH,
  FOUNDED_YEAR_MIN,
  IMPACT_LABEL_MAX_LENGTH,
  IMPACT_MAX,
  IMPACT_VALUE_MAX_LENGTH,
  LEGAL_TYPES,
  ORGANIZATION_STATUSES,
  ORG_CAUSES_MAX,
  ORG_CAUSES_MIN,
  ORG_DESCRIPTION_MAX_LENGTH,
  ORG_MISSION_MAX_LENGTH,
  ORG_NAME_MAX_LENGTH,
  REGISTRATION_NUMBER_MAX_LENGTH,
  SOCIAL_LINK_MAX_LENGTH,
  SOCIAL_NETWORK_IDS,
  VERIFICATION_STATUSES,
  WEBSITE_MAX_LENGTH,
} from '../constants/organizations.js'
import { MAX_DOCUMENTS } from '../constants/files.js'
import { DECISION_REASON_IDS } from '../constants/verification.js'
import { CITY_MAX_LENGTH, INDIAN_STATES } from '../constants/places.js'
import { ORG_SDGS_MAX, ORG_SDGS_MIN, SDG_MAX, SDG_MIN, sdgsForCauses } from '../constants/sdgs.js'

const { ObjectId } = mongoose.Schema.Types

const documentSchema = new mongoose.Schema(
  {
    kind: { type: String, enum: DOCUMENT_KINDS, required: true },
    file: { type: ObjectId, ref: 'File', required: true },
  },
  { _id: false },
)

// One impact figure on the public profile, such as { value: '1,200', label: 'children taught' }.
const impactSchema = new mongoose.Schema(
  {
    value: { type: String, required: true, trim: true, maxlength: IMPACT_VALUE_MAX_LENGTH },
    label: { type: String, required: true, trim: true, maxlength: IMPACT_LABEL_MAX_LENGTH },
  },
  { _id: false },
)

// The organization's page on each social network, or null.
const socialSchema = new mongoose.Schema(
  Object.fromEntries(
    SOCIAL_NETWORK_IDS.map((network) => [network, { type: String, trim: true, maxlength: SOCIAL_LINK_MAX_LENGTH, default: null }]),
  ),
  { _id: false },
)

const verificationSchema = new mongoose.Schema(
  {
    status: { type: String, enum: VERIFICATION_STATUSES, default: 'unsubmitted' },
    darpanId: { type: String, trim: true, default: null },
    registrationNumber: { type: String, trim: true, maxlength: REGISTRATION_NUMBER_MAX_LENGTH, default: null },
    documents: {
      type: [documentSchema],
      default: [],
      validate: { validator: (list) => list.length <= MAX_DOCUMENTS, message: `At most ${MAX_DOCUMENTS} documents.` },
    },
    submittedAt: { type: Date, default: null },
    reviewedAt: { type: Date, default: null },
    reviewedBy: { type: ObjectId, default: null },
    // Why it was rejected or revoked, shown to the NGO: one of the reasons, and the moderator's note.
    reasonCode: { type: String, enum: [...DECISION_REASON_IDS, null], default: null },
    reason: { type: String, default: null },
    // Other organizations with the same Darpan ID or registration number. For moderators only.
    possibleDuplicates: { type: [{ type: ObjectId, ref: 'Organization' }], default: [] },
  },
  { _id: false },
)

// An NGO on HireNGO, made in NGO onboarding by its Owner (docs/MVP_SPEC.md, 7.3). Only verified,
// active organizations have a public profile, and only their open roles are listed.
const organizationSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: ORG_NAME_MAX_LENGTH },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, match: /^[a-z0-9]+(?:-[a-z0-9]+)*$/ },
    legalType: { type: String, enum: LEGAL_TYPES, required: true },
    description: { type: String, required: true, trim: true, maxlength: ORG_DESCRIPTION_MAX_LENGTH },
    // The richer public profile, set at /org/profile.
    mission: { type: String, trim: true, maxlength: ORG_MISSION_MAX_LENGTH, default: null },
    impact: {
      type: [impactSchema],
      default: [],
      validate: { validator: (list) => list.length <= IMPACT_MAX, message: `At most ${IMPACT_MAX} impact figures.` },
    },
    statesServed: { type: [{ type: String, enum: INDIAN_STATES }], default: [] },
    social: { type: socialSchema, default: () => ({}) },
    logo: { type: ObjectId, ref: 'File', default: null },
    website: { type: String, trim: true, maxlength: WEBSITE_MAX_LENGTH, default: null },
    // For HireNGO staff only; never public.
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: EMAIL_MAX_LENGTH },
    phone: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true, maxlength: CITY_MAX_LENGTH },
    state: { type: String, required: true, enum: INDIAN_STATES },
    foundedYear: { type: Number, min: FOUNDED_YEAR_MIN, default: null },
    causes: {
      type: [{ type: String, enum: CATEGORIES }],
      validate: {
        validator: (list) => list.length >= ORG_CAUSES_MIN && list.length <= ORG_CAUSES_MAX,
        message: `Pick ${ORG_CAUSES_MIN} to ${ORG_CAUSES_MAX} causes.`,
      },
    },
    // The UN Sustainable Development Goals it works towards, by number, lowest first.
    sdgs: {
      type: [{ type: Number, min: SDG_MIN, max: SDG_MAX }],
      validate: {
        validator: (list) => list.length >= ORG_SDGS_MIN && list.length <= ORG_SDGS_MAX,
        message: `Pick ${ORG_SDGS_MIN} to ${ORG_SDGS_MAX} goals.`,
      },
    },
    status: { type: String, enum: ORGANIZATION_STATUSES, default: 'active' },
    suspension: { reason: String, by: ObjectId, at: Date },
    // Set when the owner closes the organization (POST /orgs/:orgId/close).
    closure: { by: ObjectId, at: Date },
    verification: { type: verificationSchema, default: () => ({}) },
    // Set by a moderator on approval.
    badges: { type: [{ type: String, enum: BADGES }], default: [] },
    openRoleCount: { type: Number, default: 0, min: 0 },
    createdBy: { type: ObjectId, required: true },
  },
  { timestamps: true, collection: 'organizations' },
)

// An organization without goals (a new one that named none, or one from before goals existed)
// takes the ones its causes work towards.
organizationSchema.pre('validate', function fillGoals() {
  if (!this.sdgs?.length) this.sdgs = sdgsForCauses(this.causes)
})

organizationSchema.index({ 'verification.darpanId': 1 })
organizationSchema.index({ 'verification.status': 1, 'verification.submittedAt': 1 })
organizationSchema.index({ status: 1, 'verification.status': 1, causes: 1, state: 1 })

export default mongoose.model('Organization', organizationSchema)
