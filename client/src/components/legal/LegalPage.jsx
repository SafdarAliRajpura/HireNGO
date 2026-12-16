import { ArrowUp, ChevronDown, Info } from 'lucide-react'
import { useMemo, useRef } from 'react'
import { pages } from '../../data/pages.js'
import useActiveSection from '../../hooks/useActiveSection.js'
import useScrollTo from '../../hooks/useScrollTo.js'
import LegalToc from './LegalToc.jsx'
import ReadingProgress from './ReadingProgress.jsx'

const labels = pages.legal

const FOCUS_RING =
  'focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-bg focus-visible:outline-none'
const EYEBROW = 'text-xs font-semibold tracking-[0.2em] text-accent-ink uppercase'

// Where a section heading lands below the top of the screen after a jump.
const JUMP_OFFSET = 96
const TITLE_ID = 'legal-title'

// lastUpdated is a calendar date (YYYY-MM-DD); reading it as UTC keeps the same day everywhere.
function formatDate(isoDate) {
  return new Date(`${isoDate}T00:00:00Z`).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

// Ctrl, Cmd, Shift or Alt clicks keep the browser's own behaviour (a new tab, say).
function isPlainClick(event) {
  return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey
}

/**
 * The layout for the Terms of Service and Privacy Policy: a placeholder notice, the header,
 * a table of contents (sticky beside the text from lg, a collapsible box above it on smaller
 * screens), the sections and a reading-progress thread under the navbar. Calm on purpose:
 * nothing animates in, and the only motion follows your own scrolling.
 */
export default function LegalPage({ title, lastUpdated, intro, sections }) {
  const articleRef = useRef(null)
  const detailsRef = useRef(null)
  const titleRef = useRef(null)
  const scrollTo = useScrollTo()
  const ids = useMemo(() => sections.map((section) => section.id), [sections])
  const activeId = useActiveSection(articleRef, ids, JUMP_OFFSET)

  // Glide (through Lenis) to a section heading, 96px below the top, and move focus to it.
  // stopPropagation keeps Lenis's own anchor handling from scrolling a second time.
  const jumpTo = (event, id) => {
    if (!isPlainClick(event)) return
    const heading = document.getElementById(id)
    if (!heading) return
    event.preventDefault()
    event.stopPropagation()
    // Close the small-screen contents box first, so the measurement below sees the final layout.
    if (detailsRef.current) detailsRef.current.open = false
    scrollTo(heading.getBoundingClientRect().top + window.scrollY - JUMP_OFFSET)
    heading.focus({ preventScroll: true })
  }

  const backToTop = (event) => {
    if (!isPlainClick(event)) return
    event.preventDefault()
    event.stopPropagation()
    scrollTo('top')
    titleRef.current?.focus({ preventScroll: true })
  }

  return (
    <>
      <ReadingProgress targetRef={articleRef} />

      <div className="mx-auto max-w-7xl px-4 pt-8 pb-20 sm:px-6 md:pt-12 md:pb-28 lg:grid lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-x-16 lg:px-8 xl:gap-x-24">
        {/* From lg: the contents stay beside the text as you read. */}
        <aside className="hidden lg:block">
          <nav
            aria-label={labels.contents}
            data-lenis-prevent=""
            className="sticky top-28 max-h-[calc(100svh-8rem)] overflow-y-auto py-1 pr-2"
          >
            <p className={EYEBROW}>{labels.contents}</p>
            <div className="mt-4">
              <LegalToc sections={sections} activeId={activeId} onJump={jumpTo} />
            </div>
          </nav>
        </aside>

        <div className="min-w-0">
          <div
            role="note"
            className="flex max-w-prose items-start gap-3 rounded-2xl border border-accent/40 bg-accent/10 px-4 py-3 text-sm leading-6 text-fg"
          >
            <Info className="mt-1 size-4 shrink-0 text-accent-ink" strokeWidth={2} />
            <p>{labels.notice}</p>
          </div>

          <header className="mt-10 max-w-prose md:mt-14">
            <p className={EYEBROW}>{labels.eyebrow}</p>
            <h1 id={TITLE_ID} ref={titleRef} tabIndex={-1} className="mt-4 text-balance focus:outline-none">
              {title}
            </h1>
            <p className="mt-5 text-sm text-fg-muted">
              {labels.lastUpdated} <time dateTime={lastUpdated}>{formatDate(lastUpdated)}</time>
            </p>
            <p className="mt-6 text-lg leading-8 text-fg-muted">{intro}</p>
          </header>

          {/* Below lg: the contents fold away above the text. */}
          <details ref={detailsRef} className="group mt-10 max-w-prose rounded-2xl border border-border bg-surface lg:hidden">
            <summary
              className={`flex cursor-pointer list-none items-center justify-between gap-4 rounded-2xl px-5 py-4 font-semibold [&::-webkit-details-marker]:hidden ${FOCUS_RING}`}
            >
              {labels.contents}
              <ChevronDown className="size-5 text-fg-muted transition-transform duration-300 ease-thread group-open:rotate-180 motion-reduce:transition-none" />
            </summary>
            <nav aria-label={labels.contents} className="border-t border-border px-4 pt-3 pb-4">
              <LegalToc sections={sections} activeId={activeId} onJump={jumpTo} />
            </nav>
          </details>

          <article ref={articleRef} className="mt-12 max-w-prose space-y-12 md:mt-16">
            {sections.map((section) => (
              <section key={section.id} aria-labelledby={section.id}>
                <h2 id={section.id} tabIndex={-1} className="scroll-mt-28 text-2xl md:text-3xl focus:outline-none">
                  {section.heading}
                </h2>
                <div className="mt-4 space-y-4 leading-7 text-fg-muted">
                  {section.paragraphs.map((paragraph) => (
                    <p key={paragraph}>{paragraph}</p>
                  ))}
                  {section.bullets && (
                    <ul className="space-y-2">
                      {section.bullets.map((bullet) => (
                        <li key={bullet} className="flex gap-3">
                          {/* A small knot as the marker. */}
                          <span aria-hidden="true" className="mt-2.5 size-2 shrink-0 rounded-full bg-accent ring-3 ring-accent/25" />
                          <span>{bullet}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </section>
            ))}
          </article>

          <div className="mt-16 max-w-prose border-t border-border pt-8">
            <a
              href={`#${TITLE_ID}`}
              onClick={backToTop}
              className={`inline-flex items-center gap-2 rounded-full py-1 pr-2 font-semibold text-accent-ink transition-colors duration-200 hover:text-fg motion-reduce:transition-none ${FOCUS_RING}`}
            >
              <ArrowUp className="size-4" strokeWidth={2.25} />
              {labels.backToTop}
            </a>
          </div>
        </div>
      </div>
    </>
  )
}
