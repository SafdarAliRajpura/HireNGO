// The versions of the Terms of Service and Privacy Policy that people accept at sign-up. Each one
// is the "last updated" date its page shows (client/src/data/legal/), and a test keeps them equal,
// so a new date on a page means a new version here.
export const LEGAL_VERSIONS = {
  terms: '2026-12-16',
  privacy: '2026-12-16',
}

/** The consent records for someone accepting both documents now (docs/MVP_SPEC.md, 7.1). */
export function currentConsents(at = new Date()) {
  return Object.entries(LEGAL_VERSIONS).map(([kind, version]) => ({ kind, version, at }))
}
