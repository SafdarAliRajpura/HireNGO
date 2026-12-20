import { Plus, X } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { onboarding } from '../../data/onboarding.js'
import { MAX_SKILLS, addSkill, suggestedSkills } from '../../lib/talentProfile.js'
import Button from '../forms/Button.jsx'
import TextField from '../forms/TextField.jsx'
import CheckChip from './CheckChip.jsx'

const LEGEND = 'text-sm font-semibold text-fg'

/**
 * Step 3: the skills listed so far (each with a remove button), a field to type a skill, and
 * suggestions for the chosen causes as chips. Adding, removing and any problem are announced.
 * text is the typed skill, kept by the parent so Continue can add what is still in the field.
 * error: the problem with the typed skill. onError(message) reports one from Add or a chip
 * (null clears it); those stay beside the field and out of the error summary. headingAs: the
 * level of the "Your skills" heading (h2 on its own page, h3 inside a section).
 */
export default function SkillsStep({ copy, id, headingAs: Heading = 'h2', skills, causes, onChange, text, onTextChange, error, onError }) {
  const suggestionsId = useId()
  const inputRef = useRef(null)
  const listRef = useRef(null)
  // After a removal: which remove button should take focus once the list has re-rendered.
  const focusAfterRemove = useRef(null)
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
      onError(result.error)
      setAnnouncement(result.error)
      return
    }
    onChange(result.skills)
    onTextChange('')
    onError(null)
    setAnnouncement(`${result.skills.at(-1)} ${copy.added}`)
  }

  function remove(skill, index) {
    focusAfterRemove.current = index
    onChange(skills.filter((item) => item !== skill))
    onError(null)
    setAnnouncement(`${skill} ${copy.removed}`)
  }

  function pick(skill, on) {
    if (on) {
      const result = addSkill(skills, skill)
      if (result.error) {
        onError(result.error)
        setAnnouncement(result.error)
        return
      }
      onChange(result.skills)
    } else {
      // The listed skill may differ in case from the suggestion ("teaching" typed by hand).
      onChange(skills.filter((item) => item.toLowerCase() !== skill.toLowerCase()))
    }
    onError(null)
    setAnnouncement(`${skill} ${on ? copy.added : copy.removed}`)
  }

  const listed = new Set(skills.map((skill) => skill.toLowerCase()))
  const suggestions = suggestedSkills(causes)

  return (
    <div className="space-y-8">
      <section aria-labelledby={`${id}-chosen`}>
        <div className="flex items-baseline justify-between gap-4">
          <Heading id={`${id}-chosen`} className={`font-sans tracking-normal ${LEGEND}`}>
            {copy.chosen}
          </Heading>
          <p className="text-sm text-fg-muted">
            {skills.length} {onboarding.of} {MAX_SKILLS}
          </p>
        </div>
        {skills.length === 0 ? (
          <p className="mt-3 rounded-2xl border border-dashed border-border px-4 py-3 text-sm text-fg-muted">
            {copy.none}
          </p>
        ) : (
          <ul ref={listRef} className="mt-3 flex flex-wrap gap-2">
            {skills.map((skill, index) => (
              <li
                key={skill}
                className="inline-flex items-center gap-1 rounded-full bg-indigo py-1 pr-1 pl-3.5 text-sm font-semibold text-bg dark:bg-accent dark:text-indigo"
              >
                {skill}
                <button
                  type="button"
                  aria-label={`${copy.remove} ${skill}`}
                  onClick={() => remove(skill, index)}
                  className="inline-flex size-8 items-center justify-center rounded-full transition-colors hover:bg-bg/15 focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none motion-reduce:transition-none dark:hover:bg-indigo/15 dark:focus-visible:ring-indigo"
                >
                  <X aria-hidden="true" className="size-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="flex items-end gap-2">
        <TextField
          ref={inputRef}
          id={id}
          label={copy.input.label}
          hint={copy.input.hint}
          error={error}
          className="min-w-0 flex-1"
          name="skill"
          autoComplete="off"
          enterKeyHint="done"
          value={text}
          onChange={(event) => {
            onTextChange(event.target.value)
            if (error) onError(null)
          }}
          onKeyDown={(event) => {
            if (event.key !== 'Enter' || event.nativeEvent.isComposing) return
            event.preventDefault()
            add()
          }}
        />
        <Button variant="secondary" icon={Plus} onClick={add} className="shrink-0">
          {copy.input.button}
        </Button>
      </div>

      <fieldset aria-describedby={causes.length > 0 ? `${suggestionsId}-hint` : undefined}>
        <legend className={LEGEND}>{copy.suggestions}</legend>
        {causes.length > 0 && (
          <p id={`${suggestionsId}-hint`} className="mt-1 text-sm text-fg-muted">
            {copy.suggestionsHint}
          </p>
        )}
        <div className="mt-3 flex flex-wrap gap-2">
          {suggestions.map((skill) => (
            <CheckChip
              key={skill}
              name="suggestedSkills"
              value={skill}
              label={skill}
              checked={listed.has(skill.toLowerCase())}
              onChange={(on) => pick(skill, on)}
            />
          ))}
        </div>
      </fieldset>

      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>
    </div>
  )
}
