// Small colour helpers for WCAG contrast checks.

const WHITE_CONTRAST_AA = 4.5

function parseHex(hex) {
  const value = Number.parseInt(hex.replace('#', ''), 16)
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255]
}

function toHex(rgb) {
  return `#${rgb.map((channel) => channel.toString(16).padStart(2, '0')).join('')}`
}

function linearChannel(channel) {
  const value = channel / 255
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
}

/** WCAG relative luminance of an [r, g, b] colour (0 to 255 per channel). */
function luminance([r, g, b]) {
  return 0.2126 * linearChannel(r) + 0.7152 * linearChannel(g) + 0.0722 * linearChannel(b)
}

function contrastWithWhite(rgb) {
  return 1.05 / (luminance(rgb) + 0.05)
}

/** WCAG contrast ratio between two [r, g, b] colours. */
function contrastBetween(a, b) {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (light + 0.05) / (dark + 0.05)
}

// The deepest ink in the palette: indigo night.
const DARK_INK = '#0f1230'

/**
 * White or deep indigo, whichever reads better on the colour, for a number or word printed on
 * a coloured badge (each UN goal colour gets at least 4.5:1 this way).
 */
export function readableInk(hex) {
  const rgb = parseHex(hex)
  return contrastWithWhite(rgb) >= contrastBetween(rgb, parseHex(DARK_INK)) ? '#ffffff' : DARK_INK
}

/** The WCAG contrast ratio between two hex colours, such as 4.52. */
export function contrastRatio(a, b) {
  return contrastBetween(parseHex(a), parseHex(b))
}

/**
 * Returns the colour unchanged when white text on it passes WCAG AA (4.5:1). Otherwise it
 * deepens the colour toward `deep` (indigo by default) just far enough to pass.
 */
export function deepenForWhiteText(hex, deep = '#1b1f4b') {
  const base = parseHex(hex)
  const target = parseHex(deep)
  for (let step = 0; step <= 40; step++) {
    const amount = step / 40
    const mixed = base.map((channel, i) => Math.round(channel + (target[i] - channel) * amount))
    if (contrastWithWhite(mixed) >= WHITE_CONTRAST_AA) return toHex(mixed)
  }
  return deep
}
