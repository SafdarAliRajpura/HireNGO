import { motion } from 'motion/react'
import { loader } from '../../data/loader.js'
import { site } from '../../data/site.js'

const EASE = [0.22, 1, 0.36, 1]
const LETTERS = [
  ...[...site.wordmark.lead].map((letter) => ({ letter, emphasis: false })),
  ...[...site.wordmark.emphasis].map((letter) => ({ letter, emphasis: true })),
]

/**
 * "HireNGO" for the loading screen, each letter rising into place from under a clean edge
 * (0.045s apart, starting after `delay` seconds), with the tagline fading in below.
 */
export default function LoaderWordmark({ delay = 0 }) {
  return (
    <div className="flex flex-col items-center text-center">
      {/* Clipped top and bottom only, so the italic letters keep their overhang. */}
      <p
        className="flex font-display text-4xl leading-[1.15] font-medium tracking-[-0.02em] [clip-path:inset(0_-0.5em)] sm:text-5xl"
        style={{ fontVariationSettings: '"SOFT" 50' }}
      >
        {LETTERS.map(({ letter, emphasis }, index) => (
          <motion.span
            key={`${letter}-${index}`}
            className={`inline-block ${emphasis ? 'text-accent italic' : 'text-fg'}`}
            initial={{ y: '110%' }}
            animate={{ y: '0%' }}
            transition={{ duration: 0.6, delay: delay + index * 0.045, ease: EASE }}
          >
            {letter}
          </motion.span>
        ))}
      </p>
      <motion.p
        className="mt-3 text-[0.6875rem] font-semibold tracking-[0.2em] text-fg-muted uppercase"
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: delay + 0.4, ease: EASE }}
      >
        {loader.tagline}
      </motion.p>
    </div>
  )
}
