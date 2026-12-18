/** Up to two initials for an avatar: "Asha Rao" gives "AR", "asha" gives "A". */
export function initials(name) {
  const words = typeof name === 'string' ? name.trim().split(/\s+/).filter(Boolean) : []
  if (words.length === 0) return '?'
  const letters = words.length === 1 ? [words[0]] : [words[0], words[words.length - 1]]
  return letters.map((word) => [...word][0].toUpperCase()).join('')
}
