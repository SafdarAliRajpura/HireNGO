import mongoose from 'mongoose'
import {
  CATEGORIES,
  COMMITMENTS,
  JOB_STATUSES,
  JOB_TYPES,
  PAY_PERIODS,
  WORK_MODES,
} from '../constants/jobOptions.js'

// Pay for a paid role, in rupees. A stipend or fixed amount leaves max out.
const paySchema = new mongoose.Schema(
  {
    min: { type: Number, required: true, min: 0 },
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

const jobSchema = new mongoose.Schema(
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
    ngo: { type: mongoose.Schema.Types.ObjectId, ref: 'Ngo', required: true, index: true },
    category: { type: String, enum: CATEGORIES, required: true, index: true },
    type: { type: String, enum: JOB_TYPES, required: true },
    commitment: { type: String, enum: COMMITMENTS, required: true },
    hoursPerWeek: { type: Number, min: 1, max: 60 },
    mode: { type: String, enum: WORK_MODES, required: true },
    // Remote roles may leave the location out.
    location: { type: locationSchema, default: undefined },
    pay: { type: paySchema, default: undefined },
    summary: { type: String, required: true, trim: true, maxlength: 240 },
    description: { type: [String], default: [] }, // paragraphs
    responsibilities: { type: [String], default: [] },
    requirements: { type: [String], default: [] },
    skills: { type: [String], default: [] },
    benefits: { type: [String], default: [] },
    openings: { type: Number, min: 1, default: 1 },
    postedAt: { type: Date, default: Date.now },
    deadline: { type: Date, required: true },
    status: { type: String, enum: JOB_STATUSES, default: 'open' },
  },
  { timestamps: true },
)

// The listing shows open roles whose deadline has not passed, newest or closing first.
jobSchema.index({ status: 1, deadline: 1 })
jobSchema.index({ status: 1, postedAt: -1 })

// Paid roles need pay; volunteer openings must not have any. On-site and hybrid roles need a city.
jobSchema.pre('validate', function checkJob() {
  if (this.type === 'job' && !this.pay) {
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

export default mongoose.model('Job', jobSchema)
