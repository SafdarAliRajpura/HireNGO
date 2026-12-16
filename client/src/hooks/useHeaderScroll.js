import { useMotionValueEvent, useScroll } from 'motion/react'
import { useState } from 'react'

/**
 * Tracks the page scroll for the navbar.
 * scrolled: past `pillAfter` px, so the bar becomes a floating pill.
 * hidden: past `hideAfter` px and the last move was downwards; any upward scroll shows it again.
 */
export default function useHeaderScroll({ pillAfter = 24, hideAfter = 200 } = {}) {
  const { scrollY } = useScroll()
  const [scrolled, setScrolled] = useState(() => window.scrollY > pillAfter)
  const [hidden, setHidden] = useState(false)

  useMotionValueEvent(scrollY, 'change', (latest) => {
    const previous = scrollY.getPrevious() ?? latest
    setScrolled(latest > pillAfter)
    if (latest <= hideAfter) setHidden(false)
    else if (latest > previous) setHidden(true)
    else if (latest < previous) setHidden(false)
  })

  return { scrolled, hidden }
}
