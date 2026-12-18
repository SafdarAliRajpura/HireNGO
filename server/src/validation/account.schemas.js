import { z } from 'zod'
import { SIGN_UP_ACCOUNT_TYPES } from '../constants/accounts.js'

/**
 * POST /api/v1/me/account-type: what email sign-up asks for and Google does not. The messages
 * match sign-up's.
 */
export const accountTypeBody = z.strictObject({
  accountType: z.enum(SIGN_UP_ACCOUNT_TYPES, { error: 'Choose whether you are looking for work or represent an NGO.' }),
  ageConfirmed: z.literal(true, { error: 'Confirm that you are 18 or older.' }),
  acceptedTerms: z.literal(true, { error: 'Accept the Terms of Service and Privacy Policy to continue.' }),
})
