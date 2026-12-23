import { Plus, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { roleWizard } from '../../data/roleWizard.js'
import { ROLE_LIMITS } from '../../lib/roleWizard.js'
import Button from '../forms/Button.jsx'
import TextField from '../forms/TextField.jsx'

const copy = roleWizard.fields.skills
const MAX = ROLE_LIMITS.skills

/** The skill typed, added to the list, or why it cannot be. */
function addSkill(skills, typed) {
  const skill = typed.trim().replace(/\s+/g, ' ')
  if (!skill) return { error: copy.empty }
  if ([...skill].length > ROLE_LIMITS.skillLength) return { error: copy.tooLong(ROLE_LIMITS.skillLength) }
  if (skills.some((item) => item.toLowerCase() === skill.toLowerCase())) return { error: copy.repeated }
  if (skills.length >= MAX) return { error: copy.full(MAX) }
  return { skills: [...skills, skill] }
}

/**
 * The role's skills as chips, each with a remove button, and a field to add one (Enter or Add).
 * id goes on the field. error is the step's problem with the list; a problem with the skill
 * typed shows in its place. Adding and removing are read out, and after a removal focus moves to
 * the next chip's button, or to the field.
 */
export default function SkillChips({ id, skills, error, onChange }) {
  const inputRef = useRef(null)
  const listRef = useRef(null)
  const focusAfterRemove = useRef(null)
  const [text, setText] = useState('')
  const [problem, setProblem] = useState(null)
  const [announcement, setAnnouncement] = useState('')

  useEffect(() => {
    const index = focusAfterRemove.current
    if (index === null) return
    focusAfterRemove.current = null
    const buttons = listRef.current?.querySelectorAll('button') ?? []
    const target = buttons[Math.min(index, buttons.length - 1)] ?? inputRef.current
    target?.focus()
  }, [skills])

  function add() {
    const result = addSkill(skills, text)
    if (result.error) {
      setProblem(result.error)
      setAnnouncement(result.error)
      return
    }
    onChange(result.skills)
    setText('')
    setProblem(null)
    setAnnouncement(`${result.skills.at(-1)} ${copy.added}`)
  }

  function remove(skill, index) {
    focusAfterRemove.current = index
    onChange(skills.filter((item) => item !== skill))
    setProblem(null)
    setAnnouncement(`${skill} ${copy.removed}`)
  }

  return (
    <section aria-labelledby={`${id}-heading`}>
      <div className="flex items-baseline justify-between gap-4">
        <h2 id={`${id}-heading`} className="font-sans text-sm font-semibold tracking-normal text-fg">
          {copy.heading}
        </h2>
        <p className="text-sm text-fg-muted">{copy.count(skills.length, MAX)}</p>
      </div>
      {skills.length === 0 ? (
        <p className="mt-3 rounded-2xl border border-dashed border-border px-4 py-3 text-sm text-fg-muted">{copy.none}</p>
      ) : (
        <ul ref={listRef} className="mt-3 flex flex-wrap gap-2">
          {skills.map((skill, index) => (
            <li
              key={skill}
              className="inline-flex max-w-full items-center gap-1 rounded-full bg-indigo py-1 pr-1 pl-3.5 text-sm font-semibold text-bg dark:bg-accent dark:text-indigo"
            >
              <span className="min-w-0 break-words">{skill}</span>
              <button
                type="button"
                aria-label={`${copy.remove} ${skill}`}
                onClick={() => remove(skill, index)}
                className="inline-flex size-8 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-bg/15 focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none motion-reduce:transition-none dark:hover:bg-indigo/15 dark:focus-visible:ring-indigo"
              >
                <X aria-hidden="true" className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-4 flex items-end gap-2">
        <TextField
          ref={inputRef}
          id={id}
          label={copy.label}
          hint={copy.hint(MAX)}
          error={problem ?? error}
          className="min-w-0 flex-1"
          name="skill"
          autoComplete="off"
          enterKeyHint="done"
          value={text}
          onChange={(event) => {
            setText(event.target.value)
            if (problem) setProblem(null)
          }}
          onKeyDown={(event) => {
            if (event.key !== 'Enter' || event.nativeEvent.isComposing) return
            event.preventDefault()
            add()
          }}
        />
        <Button variant="secondary" icon={Plus} onClick={add} className="shrink-0">
          {copy.add}
        </Button>
      </div>
      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>
    </section>
  )
}
