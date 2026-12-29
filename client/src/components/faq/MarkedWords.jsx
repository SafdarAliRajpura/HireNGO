import { markParts } from '../../lib/markParts.js'

/** Text with the search words marked in marigold, so a reader sees why a question matched. */
export default function MarkedWords({ text, words }) {
  if (!words?.length) return text
  return markParts(text, words).map((part, index) =>
    part.marked ? (
      <mark key={index} className="rounded-sm bg-accent/30 px-0.5 text-fg">
        {part.text}
      </mark>
    ) : (
      part.text
    ),
  )
}
