// The UN Sustainable Development Goals: looking one up by number, reading one from a URL, and
// keeping a picked list in order. The limits match server/src/constants/sdgs.js.
import { sdgs } from '../data/sdgs.js'
import { readableInk } from './color.js'

export const ORG_SDGS_MIN = 1
export const ORG_SDGS_MAX = 5
export const ROLE_SDGS_MAX = 3

// Each goal with the ink its number is printed in on its colour.
const GOALS = sdgs.map((goal) => ({ ...goal, ink: readableInk(goal.colour) }))
const BY_ID = new Map(GOALS.map((goal) => [goal.id, goal]))

export const SDG_IDS = GOALS.map((goal) => goal.id)

/** Every goal, lowest number first, each with its ink. */
export const allSdgs = () => GOALS

/** The goal with this number ({ id, name, colour, ink }), or null. */
export function sdgOf(id) {
  return BY_ID.get(Number(id)) ?? null
}

/** A goal number read from a URL (?sdg=4), or '' when it is missing or unknown. */
export function pickSdg(value) {
  if (typeof value !== 'string' || !/^\d{1,2}$/.test(value)) return ''
  const id = Number(value)
  return BY_ID.has(id) ? id : ''
}

/** The known goal numbers among `ids`, once each, lowest first. */
export function sortSdgs(ids = []) {
  return SDG_IDS.filter((id) => ids.includes(id))
}

/** The list with the goal added (on) or taken out, kept in order. */
export function toggleSdg(list, id, on) {
  return sortSdgs(on ? [...list, id] : list.filter((other) => other !== id))
}
