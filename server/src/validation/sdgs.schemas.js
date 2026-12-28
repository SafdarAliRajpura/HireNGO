import { z } from 'zod'
import { SDG_MAX, SDG_MIN } from '../constants/sdgs.js'

const goalMessage = `Unknown goal. Use goal numbers from ${SDG_MIN} to ${SDG_MAX}.`

/**
 * A list of UN Sustainable Development Goal numbers, as an NGO's profile and a role send them:
 * kept without repeats, lowest first, and min to max long.
 */
export function sdgList({ min, max, tooFew, tooMany }) {
  return z
    .array(z.int({ error: goalMessage }).min(SDG_MIN, goalMessage).max(SDG_MAX, goalMessage), {
      error: 'Goals must be a list of goal numbers.',
    })
    .transform((list) => [...new Set(list)].sort((a, b) => a - b))
    .pipe(z.array(z.number()).min(min, tooFew).max(max, tooMany))
}
