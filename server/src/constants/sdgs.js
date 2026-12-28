// The UN's 17 Sustainable Development Goals (SDGs), by number. Their names and colours are in
// client/src/data/sdgs.js.

export const SDG_IDS = Array.from({ length: 17 }, (_, index) => index + 1)
export const SDG_MIN = 1
export const SDG_MAX = 17

// An NGO works towards 1 to 5 goals; a role towards up to 3 (at least 1 once it is published).
export const ORG_SDGS_MIN = 1
export const ORG_SDGS_MAX = 5
export const ROLE_SDGS_MAX = 3

// The goals each cause works towards, closest first. They give a new NGO, and a role from the
// sample data or from before goals existed, a starting set the NGO can change.
export const CAUSE_SDGS = {
  education: [4],
  healthcare: [3],
  environment: [13, 15],
  'women-empowerment': [5, 8],
  'child-welfare': [16, 3, 2],
  'disaster-relief': [11, 13],
  'animal-welfare': [15],
  'rural-development': [1, 2, 8],
}

/**
 * The goals that match some causes, up to `max`, in number order. Each cause's closest goal
 * comes before any cause's second, so every cause is matched before the list fills up.
 */
export function sdgsForCauses(causes = [], max = ORG_SDGS_MAX) {
  const lists = causes.map((cause) => CAUSE_SDGS[cause] ?? [])
  const longest = Math.max(0, ...lists.map((list) => list.length))
  const picked = []
  for (let rank = 0; rank < longest && picked.length < max; rank += 1) {
    for (const list of lists) {
      const goal = list[rank]
      if (goal && !picked.includes(goal) && picked.length < max) picked.push(goal)
    }
  }
  return picked.sort((a, b) => a - b)
}
