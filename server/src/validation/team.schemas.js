import mongoose from 'mongoose'
import { z } from 'zod'
import { EMAIL_MAX_LENGTH, ORG_NAME_MAX_LENGTH } from '../constants/organizations.js'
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

const closeMessage = 'Type the name of the organization to confirm.'

/**
 * POST /api/v1/orgs/:orgId/close: the organization's name, typed by the owner to confirm. Spaces
 * are tidied here; the controller compares it with the name, ignoring case.
 */
export const closeBody = z.strictObject({
  name: z
    .string({ error: closeMessage })
    .transform((value) => value.trim().replace(/\s+/g, ' '))
    .pipe(z.string().min(1, closeMessage).max(ORG_NAME_MAX_LENGTH, closeMessage)),
})
