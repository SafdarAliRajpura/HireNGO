// Marking words inside text: the scam checks' matches for moderators, and search words on the
// FAQ page.

/**
 * The text in parts, [{ text, marked }], with every occurrence of the matches marked (any case).
 * Overlapping matches become one marked part.
 */
export function markParts(text, matches = []) {
  if (!text) return []
  const lower = text.toLowerCase()
  const spans = []
  for (const match of matches) {
    const needle = match.toLowerCase()
    if (!needle) continue
    for (let at = lower.indexOf(needle); at !== -1; at = lower.indexOf(needle, at + needle.length)) {
      spans.push([at, at + needle.length])
    }
  }
  spans.sort((a, b) => a[0] - b[0])
  const merged = []
  for (const span of spans) {
    const last = merged.at(-1)
    if (last && span[0] <= last[1]) last[1] = Math.max(last[1], span[1])
    else merged.push([...span])
  }
  const parts = []
  let from = 0
  for (const [start, end] of merged) {
    if (start > from) parts.push({ text: text.slice(from, start), marked: false })
    parts.push({ text: text.slice(start, end), marked: true })
    from = end
  }
  if (from < text.length) parts.push({ text: text.slice(from), marked: false })
  return parts
}
