import { Check, Link2, Plus } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useId, useRef, useState } from 'react'
import { faqAudiences, faqPage } from '../../data/faq.js'
import usePrefersReducedMotion from '../../hooks/usePrefersReducedMotion.js'
import { copyText } from '../../lib/clipboard.js'
import { answerParagraphs, faqLink } from '../../lib/faq.js'
import MarkedWords from './MarkedWords.jsx'

const copy = faqPage.item
const COPIED_FOR_MS = 2500
const EASE = [0.22, 1, 0.36, 1]
const LABELS = Object.fromEntries(faqAudiences.map((audience) => [audience.id, audience.label]))
const FOCUS_RING =
  'focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-surface focus-visible:outline-none'

/**
 * One question in the FAQ accordion. Its button opens and closes the answer, which slides open
 * (or simply appears, for reduced motion). The item's id is the question's slug, so /faq#slug
 * scrolls to it. The answer ends with a button that copies a link to the question. With
 * showGroup, as in search results, the question's group shows above it; words marks the
 * search words.
 */
export default function FaqItem({ faq, open, onToggle, words, showGroup }) {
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

  return (
    <li id={faq.slug}>
      <h3>
        <button
          id={buttonId}
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={onToggle}
          className={`group flex w-full items-start justify-between gap-4 rounded-3xl px-5 py-5 text-left sm:px-8 sm:py-6 ${FOCUS_RING}`}
        >
          <span className="min-w-0">
            {showGroup && (
              <span className="mb-1 block font-sans text-xs font-semibold tracking-[0.2em] text-accent-ink uppercase">
                {LABELS[faq.audience]}
              </span>
            )}
            <span className="block text-lg leading-snug break-words text-fg transition-colors group-hover:text-accent-ink sm:text-xl motion-reduce:transition-none">
              <MarkedWords text={faq.question} words={words} />
            </span>
          </span>
          <span
            aria-hidden="true"
            className={`mt-0.5 grid size-8 shrink-0 place-items-center rounded-full border transition duration-300 ease-thread motion-reduce:transition-none ${open ? 'rotate-45 border-accent bg-accent text-indigo' : 'border-border text-fg-muted group-hover:border-accent group-hover:text-accent-ink'}`}
          >
            <Plus className="size-4" />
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
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={reduceMotion ? { duration: 0 } : { duration: 0.32, ease: EASE }}
            className="overflow-hidden"
          >
            <div className="px-5 pb-6 sm:px-8 sm:pb-7">
              <div className="max-w-2xl space-y-3 border-l-2 border-dashed border-accent/60 pl-4 text-fg-muted">
                {answerParagraphs(faq.answer).map((paragraph, index) => (
                  <p key={index} className="break-words whitespace-pre-line">
                    <MarkedWords text={paragraph} words={words} />
                  </p>
                ))}
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 pl-4">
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
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </li>
  )
}
