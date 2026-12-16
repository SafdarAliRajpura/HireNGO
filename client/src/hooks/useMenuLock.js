import { useLenis } from 'lenis/react'
import { useLayoutEffect } from 'react'

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
const DESKTOP_QUERY = '(min-width: 1024px)'

function focusableIn(container) {
  return [...container.querySelectorAll(FOCUSABLE)].filter(
    (element) => element.getClientRects().length > 0 && !element.closest('[inert]'),
  )
}

/**
 * While `open`, turns `containerRef` into a modal area:
 * - the page stops scrolling (body overflow and Lenis), with the scrollbar's width kept
 *   as --scrollbar-gap so fixed bars can pad for it and not jump;
 * - everything beside the container is made inert, and Tab wraps around inside it;
 * - Escape, or widening the window to lg (1024px) and up, calls onClose.
 * onClose should be stable (useCallback). A layout effect, so the page can scroll again
 * before other layout effects (like ScrollToTop) run on the same navigation.
 */
export default function useMenuLock(open, containerRef, onClose) {
  const lenis = useLenis()

  useLayoutEffect(() => {
    const container = containerRef.current
    if (!open || !container) return undefined

    const root = document.documentElement
    const scrollbarGap = window.innerWidth - root.clientWidth
    const previousOverflow = root.style.overflow
    root.style.setProperty('--scrollbar-gap', `${scrollbarGap}px`)
    root.style.overflow = 'hidden'
    lenis?.stop()

    const siblings = [...(container.parentElement?.children ?? [])].filter(
      (element) => element !== container && !element.inert,
    )
    siblings.forEach((element) => {
      element.inert = true
    })

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose()
        return
      }
      if (event.key !== 'Tab') return
      const items = focusableIn(container)
      if (items.length === 0) return
      const first = items[0]
      const last = items[items.length - 1]
      const active = document.activeElement
      if (!container.contains(active)) {
        event.preventDefault()
        first.focus()
      } else if (event.shiftKey && active === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && active === last) {
        event.preventDefault()
        first.focus()
      }
    }

    const desktop = window.matchMedia(DESKTOP_QUERY)
    const handleDesktop = (event) => {
      if (event.matches) onClose()
    }

    document.addEventListener('keydown', handleKeyDown)
    desktop.addEventListener('change', handleDesktop)

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      desktop.removeEventListener('change', handleDesktop)
      siblings.forEach((element) => {
        element.inert = false
      })
      root.style.overflow = previousOverflow
      root.style.removeProperty('--scrollbar-gap')
      lenis?.start()
    }
  }, [open, containerRef, onClose, lenis])
}
