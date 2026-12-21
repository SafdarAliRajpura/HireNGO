import mongoose from 'mongoose'
import { z } from 'zod'
import { EMAIL_MAX_LENGTH } from '../constants/organizations.js'
import { INVITE_ROLES } from '../constants/team.js'

const roleMessage = 'Choose Admin or Recruiter.'
const emailMessage = 'Enter an email address such as name@example.org.'

const inviteRole = z.enum(INVITE_ROLES, { error: roleMessage })

/** POST /api/v1/orgs/:orgId/invites: who to invite, and as what. */
export const inviteBody = z.strictObject({
  email: z
    .string({ error: emailMessage })
    .transform((value) => value.trim().toLowerCase())
    .pipe(z.email(emailMessage).max(EMAIL_MAX_LENGTH, 'This email address is too long.')),
  role: inviteRole,
})

/** PATCH /api/v1/orgs/:orgId/members/:userId: the member's new role. */
export const memberRoleBody = z.strictObject({
  role: inviteRole,
})

/** POST /api/v1/orgs/:orgId/transfer: the member who becomes the owner. */
export const transferBody = z.strictObject({
  userId: z
    .string({ error: 'Choose who becomes the owner.' })
    .refine((value) => mongoose.isValidObjectId(value), 'Choose who becomes the owner.'),
})
