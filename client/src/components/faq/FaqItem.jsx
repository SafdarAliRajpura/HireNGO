import { Check, Link2 } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useId, useRef, useState } from 'react'
import { faqAudiences, faqPage } from '../../data/faq.js'
import usePrefersReducedMotion from '../../hooks/usePrefersReducedMotion.js'
import { copyText } from '../../lib/clipboard.js'
import { answerParagraphs, faqLink } from '../../lib/faq.js'
import { ease as EASE } from '../../lib/motion.js'
import FaqKnot from './FaqKnot.jsx'
import MarkedWords from './MarkedWords.jsx'

const copy = faqPage.item
const COPIED_FOR_MS = 2500
// Closing eases in and out, so the answer folds away gently instead of snapping shut.
const CLOSE_EASE = [0.65, 0, 0.35, 1]
const LABELS = Object.fromEntries(faqAudiences.map((audience) => [audience.id, audience.label]))
const FOCUS_RING =
  'focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-surface focus-visible:outline-none'
// Where the thread runs: through the middle of the knot column (the row's padding plus half a knot).
const THREAD_X = 'left-[1.625rem] -translate-x-1/2 sm:left-[2.375rem]'

// The answer opens in layers: the height glides open, the text fades in a beat later and its lines
// rise into place one after another. Closing fades the text first, then folds the height away.
const PANEL = {
  closed: {
    height: 0,
    opacity: 0,
    transition: { height: { duration: 0.42, ease: CLOSE_EASE }, opacity: { duration: 0.22, ease: 'easeOut' } },
  },
  open: {
    height: 'auto',
    opacity: 1,
    transition: {
      height: { duration: 0.55, ease: EASE },
      opacity: { duration: 0.35, delay: 0.08, ease: 'easeOut' },
      delayChildren: 0.12,
      staggerChildren: 0.06,
    },
  },
}
const LINE = {
  closed: { opacity: 0, y: 8, transition: { duration: 0.15 } },
  open: { opacity: 1, y: 0, transition: { duration: 0.45, ease: EASE } },
}
const INSTANT = {
  closed: { height: 0, opacity: 0, transition: { duration: 0 } },
  open: { height: 'auto', opacity: 1, transition: { duration: 0 } },
}

/**
 * One question in the FAQ accordion, threaded onto a stitched line that runs down the list. Its
 * knot ties when the question opens (and stays tied once read), and a marigold thread sews down
 * beside the answer as it glides open. Under reduced motion the answer simply appears.
 * The item's id is the question's slug, so /faq#slug scrolls to it; the answer ends with a button
 * that copies a link to the question. With showGroup, as in search results, the question's group
 * shows above it; words marks the search words. onKeyDown lets the list move focus with the arrows.
 */
export default function FaqItem({ faq, open, seen, onToggle, onKeyDown, words, showGroup }) {
  const baseId = useId()
  const buttonId = `${baseId}-button`
  const panelId = `${baseId}-panel`
  const reduceMotion = usePrefersReducedMotion()
  const timer = useRef(null)
  const [copied, setCopied] = useState(null) // null, 'done' or 'failed'

  useEffect(() => () => clearTimeout(timer.current), [])

  async function copyLink() {
    const worked = await copyText(faqLink(faq.slug, window.location.origin))
    setCopied(worked ? 'done' : 'failed')
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setCopied(null), COPIED_FOR_MS)
  }

  const line = reduceMotion ? undefined : LINE

  return (
    <li id={faq.slug} className="relative">
      {/* The stitched thread through every question, and the marigold thread sewn beside an open one. */}
      <span aria-hidden="true" className={`pointer-events-none absolute inset-y-0 border-l border-dashed border-fg-muted/30 ${THREAD_X}`} />
      <motion.span
        aria-hidden="true"
        initial={false}
        animate={{ scaleY: open ? 1 : 0 }}
        transition={reduceMotion ? { duration: 0 } : { duration: open ? 0.6 : 0.4, ease: open ? EASE : CLOSE_EASE }}
        className={`pointer-events-none absolute inset-y-0 w-0.5 origin-top rounded-full bg-accent ${THREAD_X}`}
      />

      <h3>
        <button
          id={buttonId}
          type="button"
          data-faq-question=""
          aria-expanded={open}
          aria-controls={panelId}
          onClick={onToggle}
          onKeyDown={onKeyDown}
          className={`group flex w-full items-start justify-between gap-4 rounded-3xl px-5 py-5 text-left sm:px-8 sm:py-6 ${FOCUS_RING}`}
        >
          <span className="min-w-0 flex-1">
            {showGroup && (
              <span className="mb-1 block pl-6 font-sans text-xs font-semibold tracking-[0.2em] text-accent-ink uppercase sm:pl-7">
                {LABELS[faq.audience]}
              </span>
            )}
            <span className="flex items-start gap-3 sm:gap-4">
              <FaqKnot state={open ? 'open' : seen ? 'tied' : 'loose'} className="mt-1.5 sm:mt-2" />
              <span className="min-w-0 text-lg leading-snug break-words text-fg transition-colors duration-300 group-hover:text-accent-ink sm:text-xl motion-reduce:transition-none">
                <MarkedWords text={faq.question} words={words} />
              </span>
            </span>
          </span>
          {/* A plus whose upright thread lies down into a minus as the answer opens. */}
          <span
            aria-hidden="true"
            className={`relative mt-0.5 grid size-8 shrink-0 place-items-center rounded-full border transition duration-500 ease-thread motion-reduce:transition-none ${open ? 'rotate-180 border-accent bg-accent text-indigo' : 'border-border text-fg-muted group-hover:border-accent group-hover:text-accent-ink'}`}
          >
            <span className="absolute h-0.5 w-3.5 rounded-full bg-current" />
            <span
              className={`absolute h-3.5 w-0.5 rounded-full bg-current transition-transform duration-500 ease-thread motion-reduce:transition-none ${open ? 'rotate-90' : ''}`}
            />
          </span>
        </button>
      </h3>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="answer"
            id={panelId}
            role="region"
            aria-labelledby={buttonId}
            variants={reduceMotion ? INSTANT : PANEL}
            initial="closed"
            animate="open"
            exit="closed"
            className="overflow-hidden"
          >
            <div className="flex gap-3 px-5 pb-6 sm:gap-4 sm:px-8 sm:pb-7">
              {/* Keeps the answer lined up with the question, beside the thread. */}
              <span aria-hidden="true" className="w-3 shrink-0" />
              <div className="min-w-0 flex-1">
                <div className="max-w-2xl space-y-3 text-fg-muted">
                  {answerParagraphs(faq.answer).map((paragraph, index) => (
                    <motion.p key={index} variants={line} className="break-words whitespace-pre-line">
                      <MarkedWords text={paragraph} words={words} />
                    </motion.p>
                  ))}
                </div>
                <motion.div variants={line} className="mt-4 -ml-3 flex flex-wrap items-center gap-x-3 gap-y-2">
                  <button
                    type="button"
                    onClick={copyLink}
                    aria-label={copy.copyLinkLabel(faq.question)}
                    className={`inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-fg-muted transition-colors hover:bg-fg/5 hover:text-fg motion-reduce:transition-none ${FOCUS_RING}`}
                  >
                    {copied === 'done' ? <Check aria-hidden="true" className="size-4 text-leaf" /> : <Link2 aria-hidden="true" className="size-4" />}
                    {copy.copyLink}
                  </button>
                  <span role="status" className={`text-sm font-semibold ${copied === 'failed' ? 'text-madder' : 'text-leaf'}`}>
                    {copied === 'done' ? copy.copied : copied === 'failed' ? copy.copyFailed : ''}
                  </span>
                </motion.div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </li>
  )
}
