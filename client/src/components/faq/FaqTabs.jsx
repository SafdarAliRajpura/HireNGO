import { motion } from 'motion/react'
import { Link } from 'react-router'
import { faqAudiences, faqPage } from '../../data/faq.js'
import useMediaQuery from '../../hooks/useMediaQuery.js'
import { toFaqSearchParams } from '../../lib/faq.js'

const FOCUS_RING =
  'focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-surface focus-visible:outline-none'
// The shuttle glides like one on a loom: quick, with a soft landing. MotionConfig drops the glide
// for reduced motion, and the marigold simply moves.
const SHUTTLE = { type: 'spring', stiffness: 420, damping: 36, mass: 0.9 }

/**
 * The FAQ's groups (General, Job seekers, NGOs) as links that set ?for=, each with its number of
 * questions. A marigold shuttle slides across to the open one, which is marked with aria-current.
 * On phones they share the width, each label above its count. Choosing one keeps the reader where
 * they are on the page.
 */
export default function FaqTabs({ current, counts }) {
  // The radius is set as a style, not a class, so motion keeps the corners round as the shuttle
  // stretches between tabs of different widths: a pill from sm up, rounded-2xl on phones.
  const wide = useMediaQuery('(min-width: 40rem)')

  return (
    <nav aria-label={faqPage.tabsLabel}>
      <ul className="grid grid-cols-3 gap-1 rounded-3xl bg-bg/70 p-1 sm:inline-flex sm:rounded-full">
        {faqAudiences.map((audience) => {
          const active = audience.id === current
          return (
            <li key={audience.id} className="flex min-w-0">
              <Link
                to={{ search: `?${toFaqSearchParams({ audience: audience.id })}` }}
                replace
                preventScrollReset
                state={{ keepScroll: true }}
                aria-current={active ? 'page' : undefined}
                className={`relative isolate flex min-h-11 w-full flex-col items-center justify-center gap-0.5 rounded-2xl px-1.5 py-2 text-center text-[0.8125rem] font-semibold whitespace-nowrap transition-colors duration-300 sm:flex-row sm:gap-2 sm:rounded-full sm:px-5 sm:text-sm motion-reduce:transition-none ${FOCUS_RING} ${active ? 'text-indigo' : 'text-fg-muted hover:bg-surface hover:text-fg'}`}
              >
                {active && (
                  <motion.span
                    layoutId="faq-tab-shuttle"
                    aria-hidden="true"
                    transition={SHUTTLE}
                    style={{ borderRadius: wide ? 9999 : 16 }}
                    className="absolute inset-0 -z-10 bg-accent shadow-knot"
                  />
                )}
                {audience.label}
                <span className={`text-xs tabular-nums transition-colors duration-300 ${active ? 'text-indigo/80' : 'text-fg-muted'}`}>
                  {counts[audience.id]}
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
