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

const { ObjectId } = mongoose.Schema.Types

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

// A paid job or volunteer role posted by an organization (docs/MVP_SPEC.md, 7.6). It replaced
// the Job model, whose fields and checks it keeps. The public pages are still /jobs and
// /jobs/:slug.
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
    type: { type: String, enum: JOB_TYPES, required: unlessDraft('Choose a paid job or a volunteer role.') },
    commitment: { type: String, enum: COMMITMENTS, required: unlessDraft('Choose the commitment.') },
    hoursPerWeek: { type: Number, min: 1, max: ROLE_LIMITS.hoursPerWeekMax },
    mode: { type: String, enum: WORK_MODES, required: unlessDraft('Choose where the work happens.') },
    // Remote roles may leave the location out.
    location: { type: locationSchema, default: undefined },
    pay: { type: paySchema, default: undefined },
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

// Paid roles need pay; volunteer openings must not have any. On-site and hybrid roles need a city.
// A draft is checked when it is published instead.
opportunitySchema.pre('validate', function checkOpportunity() {
  if (this.status === 'draft') return
  if (this.type === 'job' && this.pay?.min == null) {
    this.invalidate('pay', 'A paid role needs pay.')
  }
  if (this.type === 'volunteer' && this.pay) {
    this.invalidate('pay', 'A volunteer opening has no pay.')
  }
  if (this.pay?.max != null && this.pay.max < this.pay.min) {
    this.invalidate('pay.max', 'Maximum pay cannot be less than minimum pay.')
  }
  if (this.mode !== 'remote' && !this.location?.city) {
    this.invalidate('location.city', 'On-site and hybrid roles need a city.')
  }
})

export default mongoose.model('Opportunity', opportunitySchema)
