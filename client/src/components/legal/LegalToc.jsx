const FOCUS_RING =
  'focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-bg focus-visible:outline-none'

// Each item draws its own piece of the thread, so the pieces join into one line down the
// list: full marigold above the current section, half (down to its knot) on it, plain below.
const FILL = { past: 'h-full', current: 'h-1/2', next: 'h-0' }

/**
 * The table of contents for a legal page: a link to every section, with a thread beside
 * the list that is filled marigold down to the section being read (a knot marks it).
 * onJump(event, id) handles the clicks.
 */
export default function LegalToc({ sections, activeId, onJump }) {
  const activeIndex = Math.max(
    0,
    sections.findIndex((section) => section.id === activeId),
  )

  return (
    <ol className="text-sm">
      {sections.map((section, index) => {
        const state = index < activeIndex ? 'past' : index === activeIndex ? 'current' : 'next'
        const current = state === 'current'

        return (
          <li key={section.id} className="relative">
            <span aria-hidden="true" className="absolute inset-y-0 left-[5px] w-0.5 bg-border" />
            <span
              aria-hidden="true"
              className={`absolute top-0 left-[5px] w-0.5 bg-accent transition-[height] duration-300 ease-thread motion-reduce:transition-none ${FILL[state]}`}
            />
            <span
              aria-hidden="true"
              className={`absolute top-1/2 left-0 size-3 -translate-y-1/2 rounded-full bg-accent shadow-knot transition-[opacity,scale] duration-300 ease-thread motion-reduce:transition-none ${current ? 'scale-100 opacity-100' : 'scale-50 opacity-0'}`}
            />
            <a
              href={`#${section.id}`}
              onClick={(event) => onJump(event, section.id)}
              aria-current={current ? 'location' : undefined}
              className={`ml-6 block rounded-lg px-2 py-1.5 leading-snug transition-colors duration-200 motion-reduce:transition-none ${current ? 'font-semibold text-fg' : 'text-fg-muted hover:text-fg'} ${FOCUS_RING}`}
            >
              {section.heading}
            </a>
          </li>
        )
      })}
    </ol>
  )
}
