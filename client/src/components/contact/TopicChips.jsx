import {
  Building,
  BriefcaseBusiness,
  Handshake,
  Lightbulb,
  MessageCircle,
  ShieldExclamationPoint,
  UserRound,
} from 'lucide-react'
import StitchBorder from '../thread/StitchBorder.jsx'
import { describedBy } from '../forms/fieldStyles.js'
import FieldMessage from '../forms/FieldMessage.jsx'

const ICONS = {
  general: MessageCircle,
  roles: BriefcaseBusiness,
  ngo: Building,
  account: UserRound,
  safety: ShieldExclamationPoint,
  partnership: Handshake,
  feedback: Lightbulb,
}

/**
 * The Contact Us topics as a group of radio buttons drawn as pills: the chosen one fills with
 * marigold, with a stitch inside its edge. id goes on the first radio, so an ErrorSummary can link
 * to the group; the arrow keys move between topics, as in any radio group.
 */
export default function TopicChips({ id, name, legend, error, topics, value, onChange }) {
  const errorId = error ? `${id}-error` : null

  return (
    <fieldset aria-describedby={describedBy(errorId)}>
      <legend className="text-sm font-semibold text-fg">{legend}</legend>
      <FieldMessage id={errorId} kind="error">
        {error}
      </FieldMessage>
      <div className="mt-3 flex flex-wrap gap-2">
        {topics.map((topic, index) => {
          const Icon = ICONS[topic.id] ?? MessageCircle
          const checked = value === topic.id
          return (
            <label
              key={topic.id}
              className={`group relative inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition duration-200 ease-thread has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent-ink has-[:focus-visible]:ring-offset-2 has-[:focus-visible]:ring-offset-surface motion-reduce:transition-none ${
                checked
                  ? 'border-accent bg-accent text-indigo shadow-knot'
                  : `bg-surface text-fg-muted hover:-translate-y-0.5 hover:border-accent hover:text-fg motion-reduce:hover:translate-y-0 ${error ? 'border-madder' : 'border-border'}`
              }`}
            >
              {checked && <StitchBorder inset={3} radius="full" run={false} className="text-indigo/40" />}
              <input
                id={index === 0 ? id : undefined}
                type="radio"
                name={name}
                value={topic.id}
                checked={checked}
                onChange={() => onChange(topic.id)}
                aria-invalid={error ? true : undefined}
                className="sr-only"
              />
              <Icon aria-hidden="true" className="size-4 shrink-0" />
              {topic.label}
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}
