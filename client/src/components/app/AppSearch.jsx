import { Search } from 'lucide-react'
import { useId, useState } from 'react'
import { useNavigate } from 'react-router'
import { appShell } from '../../data/appAreas.js'

const FOCUS_RING =
  'focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-bg focus-visible:outline-none'

/** The top bar's search for areas that have one: it opens `search.to` with the words as `q`. */
export default function AppSearch({ search, className = '' }) {
  const inputId = useId()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const copy = appShell.search

  function handleSubmit(event) {
    event.preventDefault()
    const words = query.trim()
    navigate(words ? `${search.to}?${new URLSearchParams({ q: words })}` : search.to)
  }

  return (
    <form role="search" onSubmit={handleSubmit} className={`relative ${className}`}>
      <label htmlFor={inputId} className="sr-only">
        {copy.label}
      </label>
      <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-fg-muted" />
      <input
        id={inputId}
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder={copy.placeholder}
        enterKeyHint="search"
        className={`h-11 w-full rounded-full border border-border bg-surface pr-4 pl-11 text-sm text-fg transition-colors placeholder:text-fg-muted hover:border-fg-muted ${FOCUS_RING}`}
      />
    </form>
  )
}
