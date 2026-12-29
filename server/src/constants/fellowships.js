// Fellowships (docs/MVP_SPEC.md, 7.6): the terms only a fellowship has, and the listing's filters
// for them. The ids match client/src/data/fellowships.js.

export const FELLOWSHIP_LIMITS = {
  // How long a fellowship lasts, in whole months.
  monthsMin: 6,
  monthsMax: 24,
  // The cohort starts on or after the closing date, and at most this many days from today.
  startMaxDays: 365,
}

// Who can apply, in the order the wizard and the role's page list them.
export const FELLOWSHIP_AUDIENCES = ['students', 'graduates', 'postgraduates', 'professionals']

// The listing's length filter (?duration=), in whole months, both ends included.
export const FELLOWSHIP_DURATION_BANDS = {
  '6-12': { min: 6, max: 12 },
  '13-18': { min: 13, max: 18 },
  '19-24': { min: 19, max: 24 },
}

// The listing's start filter (?starts=): cohorts starting within this many months from today.
export const FELLOWSHIP_STARTS = ['3', '6']
