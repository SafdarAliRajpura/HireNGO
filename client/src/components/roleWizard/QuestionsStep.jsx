import { Plus } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { roleWizard } from '../../data/roleWizard.js'
import { ROLE_LIMITS, newQuestion } from '../../lib/roleWizard.js'
import Button from '../forms/Button.jsx'
import QuestionCard from './QuestionCard.jsx'

const copy = roleWizard.questions
const MAX = ROLE_LIMITS.questions

/**
 * Step 4: up to five screening questions, each in its own card, and a button to add one. A new
 * question's text field takes focus; after a removal focus moves to the next question, or to the
 * add button. Both are read out.
 */
export default function QuestionsStep({ form, errors, idOf, onChange }) {
  const { questions } = form
  const addId = idOf('questions-add')
  const focusNext = useRef(null) // the id to focus once the list has changed
  const [announcement, setAnnouncement] = useState('')

  useEffect(() => {
    if (!focusNext.current) return
    const target = document.getElementById(focusNext.current)
    focusNext.current = null
    target?.focus()
  }, [questions])

  function add() {
    const question = newQuestion()
    focusNext.current = idOf(`questions.${question.id}.prompt`)
    onChange('questions', [...questions, question])
    setAnnouncement(copy.added(questions.length + 1))
  }

  function update(next) {
    onChange(
      'questions',
      questions.map((question) => (question.id === next.id ? next : question)),
    )
  }

  function remove(index) {
    const after = questions[index + 1] ?? questions[index - 1]
    focusNext.current = after ? idOf(`questions.${after.id}.prompt`) : addId
    onChange(
      'questions',
      questions.filter((_, position) => position !== index),
    )
    setAnnouncement(copy.removed(index + 1))
  }

  return (
    <div>
      <p id={idOf('questions')} tabIndex={-1} className="text-sm font-semibold text-fg focus:outline-none">
        {copy.count(questions.length, MAX)}
      </p>
      {questions.length === 0 ? (
        <p className="mt-3 rounded-2xl border border-dashed border-border px-4 py-3 text-sm text-fg-muted">{copy.none}</p>
      ) : (
        <ol className="mt-4 space-y-6">
          {questions.map((question, index) => (
            <li key={question.id}>
              <QuestionCard
                question={question}
                number={index + 1}
                errors={errors}
                idOf={idOf}
                onChange={update}
                onRemove={() => remove(index)}
              />
            </li>
          ))}
        </ol>
      )}

      <div className="mt-6">
        {questions.length < MAX ? (
          <Button id={addId} variant="secondary" icon={Plus} onClick={add}>
            {copy.add}
          </Button>
        ) : (
          <p id={addId} tabIndex={-1} className="text-sm text-fg-muted focus:outline-none">
            {copy.full(MAX)}
          </p>
        )}
      </div>
      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>
    </div>
  )
}
