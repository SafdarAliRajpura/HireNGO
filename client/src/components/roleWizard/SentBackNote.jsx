import { MessageSquareWarning } from 'lucide-react'
import { roleReviewReasons } from '../../data/roleReviewReasons.js'
import { roleWizard } from '../../data/roleWizard.js'

const copy = roleWizard.sentBack

/**
 * Above every step of a draft our team sent back from review: the reason and the moderator's
 * note, one paragraph a line, and what to do next. review is { reasonCode, note }.
 */
export default function SentBackNote({ review }) {
  const lines = (review.note ?? '').split('\n').filter((line) => line.trim())
  return (
    <section aria-label={copy.title} className="rounded-2xl border-2 border-madder/40 bg-madder/5 p-5">
      <p className="flex items-center gap-2 font-semibold text-fg">
        <MessageSquareWarning aria-hidden="true" className="size-5 shrink-0 text-madder" />
        {copy.title}
      </p>
      <p className="mt-2 text-sm text-fg">
        <span className="font-semibold">{copy.reason}:</span> {roleReviewReasons[review.reasonCode] ?? roleReviewReasons.other}
      </p>
      {lines.length > 0 && (
        <blockquote className="mt-2 space-y-1 border-l-2 border-madder/50 pl-3 text-sm break-words text-fg">
          {lines.map((line, index) => (
            <p key={index}>{line}</p>
          ))}
        </blockquote>
      )}
      <p className="mt-3 text-sm text-fg-muted">{copy.fix}</p>
    </section>
  )
}
