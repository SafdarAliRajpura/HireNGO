import { useLenis } from 'lenis/react'
import { useCallback } from 'react'

function resolveTop(target) {
  if (typeof target === 'number') return target
  if (target === 'top') return 0
  if (target === 'bottom') return document.documentElement.scrollHeight
  const element = typeof target === 'string' ? document.querySelector(target) : target
  if (!element) return null
  return element.getBoundingClientRect().top + window.scrollY
}

/**
 * Returns scrollTo(target, { offset, immediate }).
 * target: a number (px), 'top', 'bottom', a CSS selector such as '#jobs', or an element.
 * Uses Lenis when it is running; otherwise (reduced motion) jumps there instantly.
 */
export default function useScrollTo() {
  const lenis = useLenis()

  return useCallback(
    (target, { offset = 0, immediate = false } = {}) => {
      if (lenis) {
        lenis.scrollTo(target, { offset, immediate })
        return
      }
      const top = resolveTop(target)
      if (top === null) return
      window.scrollTo({ top: top + offset, behavior: 'auto' })
    },
    [lenis],
  )
}
