import { Loader2, Send } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useId, useRef, useState } from 'react'
import { newsletter } from '../../data/newsletter.js'
import { ease } from '../../lib/motion.js'
import TyingKnot from '../thread/TyingKnot.jsx'

// Deliberately simple: something@something.tld, with no spaces.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const SIMULATED_DELAY_MS = 800

const FOCUS_RING =
  'focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-bg focus-visible:outline-none'

const SWAP = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.4, ease } },
  exit: { opacity: 0, y: -8, transition: { duration: 0.25, ease } },
}

/**
 * Email sign-up with inline validation. Extra props (such as aria-labelledby) go on the <form>.
 * The request is simulated for now; see the TODO in handleSubmit.
 */
export default function NewsletterForm({ className = '', ...formProps }) {
  const inputId = useId()
  const messageId = useId()
  const formRef = useRef(null)
  const inputRef = useRef(null)
  const successRef = useRef(null)
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState('idle') // 'idle' | 'loading' | 'success' | 'error'
  const [message, setMessage] = useState('')

  const isLoading = status === 'loading'
  const isInvalid = status === 'error'

  // The form row is removed on success; if focus was in it, hand focus to the thank-you note.
  useEffect(() => {
    if (status === 'success' && formRef.current?.contains(document.activeElement)) {
      successRef.current?.focus()
    }
  }, [status])

  async function handleSubmit(event) {
    event.preventDefault()
    if (isLoading) return

    const value = email.trim()
    if (!EMAIL_PATTERN.test(value)) {
      setStatus('error')
      setMessage(newsletter.invalid)
      inputRef.current?.focus()
      return
    }

    setStatus('loading')
    setMessage(newsletter.loading)
    // TODO: replace this simulated request with the real call once the endpoint exists:
    // await fetch('/api/newsletter', { method: 'POST', headers: { 'Content-Type': 'application/json' },
    //   body: JSON.stringify({ email: value }) }), then show an error message if it fails.
    await new Promise((resolve) => setTimeout(resolve, SIMULATED_DELAY_MS))
    setStatus('success')
    setMessage(newsletter.success)
  }

  function handleChange(event) {
    setEmail(event.target.value)
    // Clear the error as soon as they start fixing it.
    if (isInvalid) {
      setStatus('idle')
      setMessage('')
    }
  }

  return (
    <div className={className}>
      {/* Both states share one grid cell, so they crossfade in place. */}
      <div className="grid">
        <AnimatePresence initial={false}>
          {status === 'success' ? (
            <motion.div
              key="success"
              ref={successRef}
              tabIndex={-1}
              {...SWAP}
              className="flex min-h-12 items-center gap-3 [grid-area:1/1] focus:outline-none"
            >
              <TyingKnot className="h-7 w-10 shrink-0" />
              {/* Announced by the live region below, so screen readers do not hear it twice. */}
              <p aria-hidden="true" className="font-semibold text-fg">
                {newsletter.success}
              </p>
            </motion.div>
          ) : (
            <motion.form
              key="form"
              ref={formRef}
              noValidate
              onSubmit={handleSubmit}
              {...SWAP}
              {...formProps}
              className="flex flex-col gap-3 [grid-area:1/1] sm:flex-row"
            >
              <label htmlFor={inputId} className="sr-only">
                {newsletter.label}
              </label>
              <input
                ref={inputRef}
                id={inputId}
                type="email"
                name="email"
                required
                autoComplete="email"
                placeholder={newsletter.placeholder}
                value={email}
                onChange={handleChange}
                aria-invalid={isInvalid || undefined}
                aria-describedby={messageId}
                className={`h-12 w-full min-w-0 rounded-full sm:flex-1 border border-border bg-surface/60 px-5 text-fg transition-colors placeholder:text-fg-muted hover:border-fg-muted aria-[invalid=true]:border-madder ${FOCUS_RING}`}
              />
              <button
                type="submit"
                aria-disabled={isLoading || undefined}
                className={`thread-shine inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-accent px-6 font-semibold whitespace-nowrap text-indigo aria-disabled:cursor-wait ${FOCUS_RING}`}
              >
                {isLoading ? (
                  <Loader2 className="size-4 motion-safe:animate-spin" />
                ) : (
                  <Send className="size-4" />
                )}
                {newsletter.submit}
              </button>
            </motion.form>
          )}
        </AnimatePresence>
      </div>

      <p id={messageId} aria-live="polite" className="mt-3 min-h-6 text-sm">
        {isInvalid && <span className="text-madder">{message}</span>}
        {(isLoading || status === 'success') && <span className="sr-only">{message}</span>}
      </p>
    </div>
  )
}
