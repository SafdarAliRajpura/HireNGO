// Names the browser and operating system in a User-Agent header, for the list of devices an
// account is signed in on. The first pattern that matches wins, so the order matters: Edge,
// Opera and Samsung Internet also say "Chrome", Chrome on iPhone says "Safari", and so on.

const BROWSERS = [
  ['Edge', /\bEdg(?:e|A|iOS)?\//],
  ['Opera', /\bOPR\/|\bOpera\b/],
  ['Samsung Internet', /\bSamsungBrowser\//],
  ['Firefox', /\bFirefox\/|\bFxiOS\//],
  ['Chrome', /\bChrome\/|\bCriOS\//],
  ['Safari', /\bVersion\/[\d.]+.*\bSafari\//],
]

const SYSTEMS = [
  ['Windows', /\bWindows\b/],
  ['Android', /\bAndroid\b/],
  ['iPhone', /\biPhone\b/],
  ['iPad', /\biPad\b/],
  ['ChromeOS', /\bCrOS\b/],
  ['macOS', /\bMac OS X\b|\bMacintosh\b/],
  ['Linux', /\bLinux\b/],
]

function firstMatch(patterns, text) {
  return patterns.find(([, pattern]) => pattern.test(text))?.[0] ?? null
}

/** { browser, os } named from a User-Agent, each null when it is missing or not recognised. */
export function describeDevice(userAgent) {
  const text = typeof userAgent === 'string' ? userAgent : ''
  return { browser: firstMatch(BROWSERS, text), os: firstMatch(SYSTEMS, text) }
}
