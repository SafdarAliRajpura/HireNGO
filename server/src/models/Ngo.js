import mongoose from 'mongoose'
import { CATEGORIES } from '../constants/jobOptions.js'

const ngoSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    },
    description: { type: String, required: true, trim: true, maxlength: 600 },
    city: { type: String, required: true, trim: true },
    state: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true, match: /^[^\s@]+@[^\s@]+$/ },
    foundedYear: { type: Number, min: 1800, max: 2100 },
    causes: {
      type: [{ type: String, enum: CATEGORIES }],
      validate: { validator: (causes) => causes.length > 0, message: 'An NGO needs at least one cause.' },
    },
    verified: { type: Boolean, default: false },
  },
  { timestamps: true },
)

export default mongoose.model('Ngo', ngoSchema)
