import { ArrowLeft } from 'lucide-react'
import { motion } from 'motion/react'
import LooseThread from '../components/thread/LooseThread.jsx'
import ThreadLink from '../components/transitions/ThreadLink.jsx'
import { pages } from '../data/pages.js'
import usePageMeta from '../hooks/usePageMeta.js'
import { fadeUp, reveal, stagger } from '../lib/motion.js'

const { meta, code, heading, body, cta } = pages.notFound

export default function NotFound() {
  usePageMeta(meta)

  return (
    <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 md:py-28 lg:px-8">
      <motion.div variants={stagger} {...reveal} className="flex flex-col items-center text-center">
        <motion.div variants={fadeUp}>
          <LooseThread />
        </motion.div>
        <motion.h1 variants={fadeUp} className="mt-2">
          <span className="block text-[clamp(6rem,22vw,12rem)] leading-[0.9]">
            {code.lead}
            <em>{code.emphasis}</em>
            {code.trail}
          </span>{' '}
          <span className="mt-4 block text-[clamp(2rem,4vw,3.25rem)] leading-tight">
            {heading.lead} <em>{heading.emphasis}</em>
          </span>
        </motion.h1>
        <motion.p variants={fadeUp} className="mt-5 max-w-md text-lg text-fg-muted">
          {body}
        </motion.p>
        <motion.div variants={fadeUp} className="mt-10">
          <ThreadLink
            to="/"
            className="thread-shine inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3 font-semibold text-indigo focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-bg focus-visible:outline-none"
          >
            <ArrowLeft className="size-4" />
            {cta}
          </ThreadLink>
        </motion.div>
      </motion.div>
    </section>
  )
}
