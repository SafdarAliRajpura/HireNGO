import { markParts } from '../../lib/adminRoles.js'

/**
 * Text with the words the scam checks matched marked, so a moderator sees them at a glance. The
 * marks only help the eye: "What the checks found" lists every match in words.
 */
export default function MarkedText({ text, matches }) {
  if (!matches?.length) return text
  return markParts(text, matches).map((part, index) =>
    part.marked ? (
      <mark
        key={index}
        className="rounded-sm bg-madder/15 px-0.5 text-fg underline decoration-madder decoration-2 underline-offset-2"
      >
        {part.text}
      </mark>
    ) : (
      part.text
    ),
  )
}
