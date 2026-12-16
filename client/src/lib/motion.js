// Shared motion settings for "The Thread". Use with motion from "motion/react".
// Wrap the app in <MotionConfig reducedMotion="user"> so the 24px rise is dropped
// (only the fade remains) when the OS asks for reduced motion.

export const ease = [0.22, 1, 0.36, 1]

/** Child variant: fade in with a 24px rise. */
export const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.7, ease } },
}

/** Parent variant: reveals its fadeUp children 0.08s apart. */
export const stagger = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.08 } },
}

/** Spread onto a section's motion container: <motion.div variants={stagger} {...reveal}>. */
export const reveal = {
  initial: 'hidden',
  whileInView: 'visible',
  viewport: { once: true, amount: 0.2 },
}
