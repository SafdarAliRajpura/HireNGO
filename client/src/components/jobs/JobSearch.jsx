import { Search, X } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import { pages } from '../../data/pages.js'
import StitchBorder from '../thread/StitchBorder.jsx'

const JOB_SEARCH = pages.jobs.search
const FOCUS_RING =
  'focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-surface focus-visible:outline-none'

/**
 * The listing's search box: a stitched pill like the hero's. It searches on submit (Enter or
 * the button), not on every keystroke. Give it key={query} so it resets when the URL's query changes.
 * copy ({ label, placeholder, submit, clear }) is the jobs listing's unless given, as the NGO
 * directory does.
 */
export default function JobSearch({ query, onSearch, copy = JOB_SEARCH }) {
  const inputId = useId()
  const inputRef = useRef(null)
  const [value, setValue] = useState(query)

  function handleSubmit(event) {
    event.preventDefault()
    onSearch(value.trim())
  }

  function handleClear() {
    setValue('')
    onSearch('')
    inputRef.current?.focus()
  }

  return (
    <form
      role="search"
      onSubmit={handleSubmit}
      className="group relative flex flex-col gap-2 rounded-2xl bg-bg/70 p-2 sm:flex-row sm:items-center sm:rounded-full"
    >
      <StitchBorder
        radius={16}
        run={false}
        className="text-fg/25 transition-colors group-focus-within:text-accent sm:hidden"
      />
      <StitchBorder
        run={false}
        className="hidden text-fg/25 transition-colors group-focus-within:text-accent sm:block"
      />
      <div className="relative flex min-w-0 flex-1 items-center">
        <Search className="pointer-events-none absolute left-4 size-5 text-fg-muted" />
        <label htmlFor={inputId} className="sr-only">
          {copy.label}
        </label>
        <input
          ref={inputRef}
          id={inputId}
          type="search"
          name="q"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder={copy.placeholder}
          autoComplete="off"
          enterKeyHint="search"
          maxLength={100}
          className="h-12 w-full min-w-0 rounded-full bg-transparent pr-12 pl-12 text-fg placeholder:text-fg-muted focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:outline-none [&::-webkit-search-cancel-button]:appearance-none"
        />
        {value && (
          <button
            type="button"
            onClick={handleClear}
            aria-label={copy.clear}
            className={`absolute right-2 grid size-9 place-items-center rounded-full text-fg-muted transition-colors hover:bg-fg/5 hover:text-fg motion-reduce:transition-none ${FOCUS_RING}`}
          >
            <X className="size-4" />
          </button>
        )}
      </div>
      <button
        type="submit"
        className={`thread-shine inline-flex h-12 w-full shrink-0 items-center justify-center rounded-full bg-accent px-7 font-semibold text-indigo sm:w-auto ${FOCUS_RING}`}
      >
        {copy.submit}
      </button>
    </form>
  )
}
