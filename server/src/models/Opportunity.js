import mongoose from 'mongoose'
import {
  CATEGORIES,
  CLOSED_REASONS,
  COMMITMENTS,
  JOB_TYPES,
  OPPORTUNITY_STATUSES,
  PAY_PERIODS,
  QUESTION_KINDS,
  ROLE_LIMITS,
  WORK_MODES,
} from '../constants/jobOptions.js'
import { EMAIL_MAX_LENGTH } from '../constants/organizations.js'
import {
  REVIEW_DECISIONS,
  REVIEW_RULES,
  ROLE_DECISION_NOTE_MAX_LENGTH,
  ROLE_DECISION_REASON_IDS,
} from '../constants/roleReview.js'
import { ROLE_SDGS_MAX, SDG_MAX, SDG_MIN, sdgsForCauses } from '../constants/sdgs.js'
import { fellowshipSchema } from './Fellowship.js'
import { internshipSchema } from './Internship.js'

const { ObjectId } = mongoose.Schema.Types

const TYPE_MESSAGE = 'Choose the kind of role: a paid job, a volunteer role, an internship or a fellowship.'

// A draft may be saved half written; every other role needs these fields (B6).
const unlessDraft = (message) => [
  function isNotDraft() {
    return this.status !== 'draft'
  },
  message,
]

// Pay for a paid role, in rupees. A stipend or fixed amount leaves max out. A draft may leave
// min out too; the checks below ask for it once the role is published.
const paySchema = new mongoose.Schema(
  {
    min: { type: Number, min: 0 },
    max: { type: Number, min: 0 },
    period: { type: String, enum: PAY_PERIODS, default: 'month' },
  },
  { _id: false },
)

const locationSchema = new mongoose.Schema(
  {
    city: { type: String, trim: true },
    state: { type: String, trim: true },
  },
  { _id: false },
)

// A screening question (7.6). Applicants answer them once applying on HireNGO arrives in Phase 3.
// id is made by the wizard, so answers can point at a question that has been reworded. A choice
// question has its options; preferred is the answer the NGO hopes for, if any.
const questionSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    kind: { type: String, enum: QUESTION_KINDS, required: true },
    prompt: { type: String, trim: true, maxlength: ROLE_LIMITS.promptLength, default: '' },
    options: { type: [String], default: [] },
    required: { type: Boolean, default: false },
    preferred: { type: String, default: null },
  },
  { _id: false },
)

// What the scam checks found (6.6): the rule, where it matched (such as 'description.2') and the
// words, which the moderator sees highlighted. The repeat rule has no field or words.
const reviewFlagSchema = new mongoose.Schema(
  {
    rule: { type: String, enum: REVIEW_RULES, required: true },
    field: { type: String, default: null },
    match: { type: String, default: null },
  },
  { _id: false },
)

// The latest staff review of the role (7.6 and C4): what held it back, the status it came from
// (a draft being published, or a live role whose edit matched a rule) and the moderator's
// decision, with the reason and note the NGO sees when the role is sent back or removed.
const reviewSchema = new mongoose.Schema(
  {
    flags: { type: [reviewFlagSchema], default: [] },
    from: { type: String, enum: ['draft', 'open', 'paused'], required: true },
    flaggedAt: { type: Date, required: true },
    decision: { type: String, enum: [...REVIEW_DECISIONS, null], default: null },
    decidedBy: { type: ObjectId, default: null },
    decidedAt: { type: Date, default: null },
    reasonCode: { type: String, enum: [...ROLE_DECISION_REASON_IDS, null], default: null },
    reason: { type: String, trim: true, maxlength: ROLE_DECISION_NOTE_MAX_LENGTH, default: null },
  },
  { _id: false },
)

// A paid job, volunteer role, internship or fellowship posted by an organization (docs/MVP_SPEC.md,
// 7.6). It replaced the Job model, whose fields and checks it keeps. The public pages are /jobs and
// /jobs/:slug, /internships and /internships/:slug for internships, and /fellowships and
// /fellowships/:slug for fellowships.
const opportunitySchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    },
    organization: { type: ObjectId, ref: 'Organization', required: true },
    // A copy of the organization's name, so search can match it. Kept in step when it is renamed.
    organizationName: { type: String, required: true, trim: true },
    category: { type: String, enum: CATEGORIES, required: unlessDraft('Choose the cause this role serves.') },
    // The UN Sustainable Development Goals it works towards, by number, lowest first.
    sdgs: {
      type: [{ type: Number, min: SDG_MIN, max: SDG_MAX }],
      default: [],
      validate: { validator: (list) => list.length <= ROLE_SDGS_MAX, message: `At most ${ROLE_SDGS_MAX} goals.` },
    },
    type: { type: String, enum: JOB_TYPES, required: unlessDraft(TYPE_MESSAGE) },
    commitment: { type: String, enum: COMMITMENTS, required: unlessDraft('Choose the commitment.') },
    hoursPerWeek: { type: Number, min: 1, max: ROLE_LIMITS.hoursPerWeekMax },
    mode: { type: String, enum: WORK_MODES, required: unlessDraft('Choose where the work happens.') },
    // Remote roles may leave the location out.
    location: { type: locationSchema, default: undefined },
    pay: { type: paySchema, default: undefined },
    // An internship's stipend, length and academic credit (models/Internship.js).
    internship: { type: internshipSchema, default: undefined },
    // A fellowship's stipend, length, cohort start and who can apply (models/Fellowship.js).
    fellowship: { type: fellowshipSchema, default: undefined },
    summary: {
      type: String,
      required: unlessDraft('Write a one-line summary.'),
      trim: true,
      maxlength: ROLE_LIMITS.summary,
    },
    description: { type: [String], default: [] }, // paragraphs
    responsibilities: { type: [String], default: [] },
    requirements: { type: [String], default: [] },
    skills: { type: [String], default: [] },
    benefits: { type: [String], default: [] },
    openings: { type: Number, min: 1, max: ROLE_LIMITS.openingsMax, default: 1 },
    requiresCv: { type: Boolean, default: false },
    // Where "Apply now" sends people until applying on HireNGO arrives (A5). Public, unlike the
    // organization's own contact email, which only staff see.
    applyEmail: { type: String, trim: true, lowercase: true, maxlength: EMAIL_MAX_LENGTH, default: null },
    questions: { type: [questionSchema], default: [] },
    deadline: { type: Date, required: unlessDraft('Set a closing date.') },
    status: { type: String, enum: OPPORTUNITY_STATUSES, default: 'draft' },
    // True only while the role is open and its organization is active and verified: the listing,
    // the NGO profiles and "Roles for you" show only these.
    listed: { type: Boolean, default: false },
    // Empty until the role is first published.
    publishedAt: { type: Date, default: null },
    pausedAt: { type: Date, default: null },
    closedAt: { type: Date, default: null },
    closedReason: { type: String, enum: [...CLOSED_REASONS, null], default: null },
    review: { type: reviewSchema, default: undefined },
    createdBy: { type: ObjectId, required: true },
    updatedBy: { type: ObjectId, default: null },
  },
  { timestamps: true, collection: 'opportunities' },
)

// An organization's roles by status; the listing, newest or closing first; the expiry check.
opportunitySchema.index({ organization: 1, status: 1, updatedAt: -1 })
opportunitySchema.index({ listed: 1, publishedAt: -1 })
opportunitySchema.index({ listed: 1, deadline: 1 })
opportunitySchema.index({ status: 1, deadline: 1 })
// The staff review queues: waiting oldest first, and each decision latest first.
opportunitySchema.index({ status: 1, 'review.flaggedAt': 1 })
opportunitySchema.index({ 'review.decision': 1, 'review.decidedAt': -1 })

// Paid roles need pay; volunteer openings, internships and fellowships must not have any. An
// internship or a fellowship needs its terms, and no other role has them. On-site and hybrid roles need a city. A draft is checked
// when it is published instead.
opportunitySchema.pre('validate', function checkOpportunity() {
  // A live role made without goals (the sample data, say) starts with its cause's. A draft keeps
  // what it was given, even none: the NGO picks them before publishing.
  if (this.isNew && this.status !== 'draft' && this.sdgs.length === 0 && this.category) {
    this.sdgs = sdgsForCauses([this.category], ROLE_SDGS_MAX)
  }
  if (this.status === 'draft') return
  if (this.type === 'job' && this.pay?.min == null) {
    this.invalidate('pay', 'A paid role needs pay.')
  }
  if (this.type === 'volunteer' && this.pay) {
    this.invalidate('pay', 'A volunteer opening has no pay.')
  }
  if (this.type === 'internship') {
    if (this.pay) this.invalidate('pay', 'An internship has a stipend, not pay.')
    const terms = this.internship
    if (terms?.paid == null) this.invalidate('internship.paid', 'Say whether the internship pays a stipend.')
    else if (terms.paid && terms.stipend == null) this.invalidate('internship.stipend', 'A paid internship needs its stipend.')
    if (!terms?.duration) this.invalidate('internship.duration', 'Say how long the internship lasts.')
  } else if (this.internship) {
    this.invalidate('internship', 'Only an internship has internship terms.')
  }
  if (this.type === 'fellowship') {
    if (this.pay) this.invalidate('pay', 'A fellowship has a stipend, not pay.')
    const terms = this.fellowship
    if (terms?.stipend == null) this.invalidate('fellowship.stipend', 'A fellowship needs its monthly stipend.')
    if (!terms?.months) this.invalidate('fellowship.months', 'Say how many months the fellowship lasts.')
    if (!terms?.startDate) this.invalidate('fellowship.startDate', 'Set the date the cohort starts.')
    if (!terms?.openTo?.length) this.invalidate('fellowship.openTo', 'Say who can apply.')
  } else if (this.fellowship) {
    this.invalidate('fellowship', 'Only a fellowship has fellowship terms.')
  }
  if (this.pay?.max != null && this.pay.max < this.pay.min) {
    this.invalidate('pay.max', 'Maximum pay cannot be less than minimum pay.')
  }
  if (this.mode !== 'remote' && !this.location?.city) {
    this.invalidate('location.city', 'On-site and hybrid roles need a city.')
  }
})

export default mongoose.model('Opportunity', opportunitySchema)
