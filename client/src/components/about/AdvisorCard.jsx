import { motion, useMotionTemplate, useMotionValue, useSpring } from 'motion/react'
import { useEffect } from 'react'
import { categories } from '../../data/categories.js'
import { pages } from '../../data/pages.js'
import useMediaQuery from '../../hooks/useMediaQuery.js'
import usePrefersReducedMotion from '../../hooks/usePrefersReducedMotion.js'
import { deepenForWhiteText } from '../../lib/color.js'
import LinkedInIcon from '../icons/LinkedInIcon.jsx'
import StitchBorder from '../thread/StitchBorder.jsx'
import WovenPattern from '../thread/WovenPattern.jsx'

const MAX_TILT = 8 // degrees
const TILT_SPRING = { stiffness: 180, damping: 18, mass: 0.6 }
const GLARE_SPRING = { stiffness: 200, damping: 30 }
// Avatar backgrounds: the cause dyes, deepened where needed so white initials pass AA.
const AVATAR_DYES = categories.map((category) => deepenForWhiteText(category.dye))
const { linkedIn } = pages.about.advisors

/** "Dr. Meera Iyer" gives "MI": the first and last words, skipping titles such as "Dr.". */
function initialsOf(name) {
  const words = name.split(/\s+/).filter((word) => word && !word.endsWith('.'))
  const first = words[0]?.[0] ?? ''
  const last = words.length > 1 ? words[words.length - 1][0] : ''
  return `${first}${last}`.toUpperCase()
}

/**
 * An advisory board member. On a desktop pointer the card tilts toward the cursor (up to 8deg,
 * eased with springs) under a soft marigold glare, and settles flat on leave. Touch screens
 * and reduced motion keep it flat. The avatar is the person's initials on a woven dye.
 */
export default function AdvisorCard({ advisor, index = 0 }) {
  const reducedMotion = usePrefersReducedMotion()
  const finePointer = useMediaQuery('(hover: hover) and (pointer: fine)')
  const tilt = finePointer && !reducedMotion

  const rotateX = useSpring(0, TILT_SPRING)
  const rotateY = useSpring(0, TILT_SPRING)
  const glareX = useMotionValue(50)
  const glareY = useMotionValue(50)
  const glareOpacity = useSpring(0, GLARE_SPRING)
  const glare = useMotionTemplate`radial-gradient(260px circle at ${glareX}% ${glareY}%, color-mix(in oklab, var(--accent) 24%, transparent), transparent 70%)`

  // If tilting is switched off (for example reduced motion turns on), settle flat at once.
  useEffect(() => {
    if (tilt) return
    rotateX.jump(0)
    rotateY.jump(0)
    glareOpacity.jump(0)
  }, [tilt, rotateX, rotateY, glareOpacity])

  function handlePointerMove(event) {
    if (!tilt || event.pointerType !== 'mouse') return
    const rect = event.currentTarget.getBoundingClientRect()
    const x = (event.clientX - rect.left) / rect.width
    const y = (event.clientY - rect.top) / rect.height
    rotateY.set((x - 0.5) * 2 * MAX_TILT)
    rotateX.set((0.5 - y) * 2 * MAX_TILT)
    glareX.set(x * 100)
    glareY.set(y * 100)
    glareOpacity.set(1)
  }

  function handlePointerLeave() {
    rotateX.set(0)
    rotateY.set(0)
    glareOpacity.set(0)
  }

  return (
    <div className="h-full perspective-[1000px]">
      <motion.article
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        style={tilt ? { rotateX, rotateY } : undefined}
        className="group relative flex h-full flex-col items-center overflow-hidden rounded-3xl border border-border bg-surface p-6 text-center shadow-soft transition-[translate,box-shadow] duration-300 ease-thread hover:-translate-y-1 hover:shadow-lift motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:p-8"
      >
        {tilt && (
          <motion.span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{ background: glare, opacity: glareOpacity }}
          />
        )}
        <StitchBorder
          inset={6}
          radius={24}
          className="text-accent opacity-0 transition-opacity duration-300 group-hover:opacity-100 motion-reduce:transition-none"
        />

        {/* Avatar: initials on a woven dye, inside a stitched ring. The name below says who it is. */}
        <div aria-hidden="true" className="relative grid size-30 place-items-center">
          <StitchBorder radius="full" className="text-accent" />
          <span
            className="relative grid size-24 place-items-center overflow-hidden rounded-full text-white"
            style={{ backgroundColor: AVATAR_DYES[index % AVATAR_DYES.length] }}
          >
            <WovenPattern color="#ffffff" density={1.4} opacity={0.16} />
            <span className="type-display relative text-3xl font-medium">{initialsOf(advisor.name)}</span>
          </span>
        </div>

        <h3 className="mt-5 text-2xl">{advisor.name}</h3>
        <p className="mt-1 text-sm font-semibold text-accent-ink">{advisor.role}</p>
        <p className="text-sm text-fg-muted">{advisor.organisation}</p>
        <p className="mt-4 text-fg-muted">{advisor.bio}</p>

        <div className="relative mt-auto pt-6">
          <a
            href={advisor.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${advisor.name} ${linkedIn}`}
            className="grid size-10 place-items-center rounded-full border border-border text-fg-muted transition-colors duration-200 hover:border-accent hover:text-accent-ink focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-surface focus-visible:outline-none motion-reduce:transition-none"
          >
            <LinkedInIcon size={18} />
          </a>
        </div>
      </motion.article>
    </div>
  )
}
