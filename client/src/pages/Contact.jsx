import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'
import { useSearchParams } from 'react-router'
import ContactAside from '../components/contact/ContactAside.jsx'
import ContactForm from '../components/contact/ContactForm.jsx'
import ContactSent from '../components/contact/ContactSent.jsx'
import ThreadUnderline from '../components/thread/ThreadUnderline.jsx'
import WovenPattern from '../components/thread/WovenPattern.jsx'
import { contactPage as page } from '../data/contact.js'
import useLoaderDone from '../hooks/useLoaderDone.js'
import usePageMeta from '../hooks/usePageMeta.js'
import usePrefersReducedMotion from '../hooks/usePrefersReducedMotion.js'
import { topicFrom } from '../lib/contact.js'
import { ease, fadeUp, stagger } from '../lib/motion.js'
import useSession from '../session/useSession.js'

const EYEBROW = 'text-xs font-semibold tracking-[0.2em] text-accent-ink uppercase'

/**
 * Contact Us at /contact: a form that sends a message to the HireNGO team (POST /api/v1/contact),
 * beside other ways to get help. ?topic= picks the topic (/contact?topic=ngo, say). Once sent, the
 * form gives way to a thank-you with the message's reference, and can be brought back.
 */
export default function Contact() {
  usePageMeta(page.meta)
  const loaderDone = useLoaderDone()
  const reduceMotion = usePrefersReducedMotion()
  const [searchParams] = useSearchParams()
  const { user } = useSession()
  const [sent, setSent] = useState(null)
  // A new form each time one is brought back, so it starts empty.
  const [round, setRound] = useState(0)

  const swap = reduceMotion
    ? { initial: false, animate: { opacity: 1 }, exit: { opacity: 1, transition: { duration: 0 } } }
    : {
        initial: { opacity: 0, y: 12 },
        animate: { opacity: 1, y: 0, transition: { duration: 0.45, ease } },
        exit: { opacity: 0, y: -8, transition: { duration: 0.2 } },
      }

  return (
    <>
      {/* Header over a faint weave that fades out toward the form. */}
      <section aria-labelledby="contact-heading" className="relative isolate overflow-hidden">
        <div aria-hidden="true" className="absolute inset-0 -z-10 [mask-image:linear-gradient(to_bottom,black,transparent)]">
          <WovenPattern color="var(--fg)" weftColor="var(--accent)" density={0.7} opacity={0.07} />
        </div>
        <motion.div
          variants={stagger}
          initial="hidden"
          animate={loaderDone ? 'visible' : 'hidden'}
          className="mx-auto max-w-3xl px-4 pt-16 pb-12 text-center sm:px-6 md:pt-24 md:pb-16 lg:px-8"
        >
          <motion.p variants={fadeUp} className={EYEBROW}>
            {page.eyebrow}
          </motion.p>
          <motion.h1 variants={fadeUp} id="contact-heading" className="mt-4 text-balance">
            {page.heading.lead}{' '}
            <ThreadUnderline delay={0.6}>
              <em>{page.heading.emphasis}</em>
            </ThreadUnderline>
          </motion.h1>
          <motion.p variants={fadeUp} className="mx-auto mt-6 max-w-2xl text-lg text-fg-muted">
            {page.subtext}
          </motion.p>
        </motion.div>
      </section>

      <div className="mx-auto grid max-w-6xl gap-10 px-4 pb-20 sm:px-6 md:pb-28 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-12 lg:px-8">
        <section aria-label={page.form.heading} className="rounded-3xl border border-border bg-surface p-5 shadow-soft sm:p-10">
          <AnimatePresence mode="wait" initial={false}>
            {sent ? (
              <motion.div key="sent" {...swap}>
                <ContactSent
                  sent={sent}
                  onAnother={() => {
                    setSent(null)
                    setRound((count) => count + 1)
                  }}
                />
              </motion.div>
            ) : (
              <motion.div key={`form-${round}`} {...swap}>
                <ContactForm user={user} topic={topicFrom(searchParams)} onSent={setSent} />
              </motion.div>
            )}
          </AnimatePresence>
        </section>
        <ContactAside />
      </div>
    </>
  )
}
