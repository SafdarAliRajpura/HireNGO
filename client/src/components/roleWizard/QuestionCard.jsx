import { Plus, Trash2, X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { roleWizard } from '../../data/roleWizard.js'
import { ROLE_LIMITS, withKind } from '../../lib/roleWizard.js'
import Button from '../forms/Button.jsx'
import CheckboxField from '../forms/CheckboxField.jsx'
import FieldMessage from '../forms/FieldMessage.jsx'
import SelectField from '../forms/SelectField.jsx'
import TextField from '../forms/TextField.jsx'
import { FOCUS_RING, describedBy } from '../forms/fieldStyles.js'

const copy = roleWizard.questions
const REMOVE_CHOICE = `inline-flex size-11 shrink-0 items-center justify-center rounded-full text-fg-muted transition-colors hover:bg-bg hover:text-fg motion-reduce:transition-none ${FOCUS_RING}`

/**
 * One screening question: what kind of answer it takes, the question, its choices (for a choice
 * question, two to six), the answer the NGO hopes for, and whether it must be answered. The
 * first choice's field carries the id the error summary links to. A new choice's field takes
 * focus; after a choice is removed focus moves to the choice now in its place.
 */
export default function QuestionCard({ question, number, errors, idOf, onChange, onRemove }) {
  const key = (part) => `questions.${question.id}.${part}`
  const optionId = (index) => (index === 0 ? idOf(key('options')) : `${idOf(key('options'))}-${index}`)
  const focusOption = useRef(null)
  const optionsError = errors[key('options')]
  const optionsMessageId = optionsError ? `${idOf(key('options'))}-message` : null

  useEffect(() => {
    if (focusOption.current === null) return
    const index = Math.min(focusOption.current, question.options.length - 1)
    focusOption.current = null
    document.getElementById(optionId(index))?.focus()
  })

  const change = (fields) => onChange({ ...question, ...fields })

  function changeOption(index, value) {
    const options = question.options.map((option, position) => (position === index ? value : option))
    // The hoped-for answer follows its choice as it is reworded.
    const preferred = question.preferred && question.preferred === question.options[index] ? value : question.preferred
    change({ options, preferred })
  }

  function addOption() {
    focusOption.current = question.options.length
    change({ options: [...question.options, ''] })
  }

  function removeOption(index) {
    focusOption.current = index
    const removed = question.options[index]
    change({
      options: question.options.filter((_, position) => position !== index),
      preferred: question.preferred === removed ? '' : question.preferred,
    })
  }

  const answers =
    question.kind === 'yesno'
      ? copy.preferred.yesno
      : [...new Set(question.options.map((option) => option.trim()).filter(Boolean))].map((option) => ({
          value: option,
          label: option,
        }))

  return (
    <fieldset className="rounded-3xl border border-border bg-bg/50 p-5 sm:p-6">
      <legend className="sr-only">{copy.legend(number)}</legend>
      <div className="flex items-center justify-between gap-4">
        <p aria-hidden="true" className="text-xs font-semibold tracking-[0.2em] whitespace-nowrap text-accent-ink uppercase">
          {copy.legend(number)}
        </p>
        <Button variant="quiet" icon={Trash2} onClick={onRemove} className="-mr-3 px-3! text-sm">
          {copy.removeLabel}
          <span className="sr-only"> {number}</span>
        </Button>
      </div>

      <div className="mt-4 space-y-6">
        <SelectField
          id={idOf(key('kind'))}
          label={copy.kind.label}
          options={copy.kind.options}
          placeholder={false}
          value={question.kind}
          onChange={(event) => onChange(withKind(question, event.target.value))}
        />
        <TextField
          id={idOf(key('prompt'))}
          label={copy.prompt.label}
          hint={copy.prompt.hint}
          error={errors[key('prompt')]}
          autoComplete="off"
          value={question.prompt}
          onChange={(event) => change({ prompt: event.target.value })}
        />

        {question.kind === 'choice' && (
          <fieldset aria-describedby={describedBy(optionsMessageId)}>
            <legend className="text-sm font-semibold text-fg">{copy.options.legend}</legend>
            <FieldMessage id={optionsMessageId} kind="error">
              {optionsError}
            </FieldMessage>
            <ol className="mt-3 space-y-3">
              {question.options.map((option, index) => (
                // Choices have no ids of their own; their place in the list is what they are.
                <li key={index} className="flex items-end gap-2">
                  <TextField
                    id={optionId(index)}
                    label={copy.options.label(index + 1)}
                    autoComplete="off"
                    className="min-w-0 flex-1"
                    aria-invalid={optionsError && !option.trim() ? true : undefined}
                    value={option}
                    onChange={(event) => changeOption(index, event.target.value)}
                  />
                  {question.options.length > ROLE_LIMITS.optionsMin && (
                    <button
                      type="button"
                      aria-label={copy.options.remove(index + 1)}
                      onClick={() => removeOption(index)}
                      className={REMOVE_CHOICE}
                    >
                      <X aria-hidden="true" className="size-5" />
                    </button>
                  )}
                </li>
              ))}
            </ol>
            {question.options.length < ROLE_LIMITS.optionsMax && (
              <Button variant="quiet" icon={Plus} onClick={addOption} className="mt-2 -ml-3 px-3! text-sm">
                {copy.options.add}
              </Button>
            )}
          </fieldset>
        )}

        {question.kind !== 'text' && (
          <SelectField
            id={idOf(key('preferred'))}
            label={copy.preferred.label}
            hint={copy.preferred.hint}
            optional
            options={answers}
            placeholder={copy.preferred.none}
            value={question.preferred.trim()}
            onChange={(event) => change({ preferred: event.target.value })}
          />
        )}

        <CheckboxField
          id={idOf(key('required'))}
          label={copy.required.label}
          checked={question.required}
          onChange={(event) => change({ required: event.target.checked })}
        />
      </div>
    </fieldset>
  )
}
