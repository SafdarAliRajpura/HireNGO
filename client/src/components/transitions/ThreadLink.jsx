import { forwardRef } from 'react'
import { Link, NavLink, useLocation, useNavigate, useResolvedPath } from 'react-router'
import { curtainBus } from './curtainBus.js'

// "https:", "mailto:", "//cdn…": anything that leaves the app.
const EXTERNAL = /^(?:[a-z][a-z\d+.-]*:|\/\/)/i

function isPlainLeftClick(event) {
  return event.button === 0 && !event.metaKey && !event.altKey && !event.ctrlKey && !event.shiftKey
}

/**
 * A drop-in replacement for Link (or NavLink, with `nav`) that plays the thread curtain.
 * Every prop is passed on, including NavLink's className / style / children functions and end.
 * A plain left click (or Enter) to a different page waits for the curtain to cover the screen,
 * then navigates. Modifier and middle clicks, links on the same page (including #hash links),
 * external links and targets other than _self behave exactly like a normal link.
 */
const ThreadLink = forwardRef(function ThreadLink({ nav = false, onClick, ...props }, ref) {
  const { to, replace, state, preventScrollReset, relative, viewTransition, target, reloadDocument } = props
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const resolved = useResolvedPath(to, { relative })
  const Component = nav ? NavLink : Link

  const handleClick = (event) => {
    onClick?.(event)
    if (event.defaultPrevented || !isPlainLeftClick(event)) return
    if (reloadDocument || (target && target !== '_self')) return
    if (typeof to === 'string' && EXTERNAL.test(to)) return
    if (resolved.pathname === pathname) return

    const started = curtainBus.cover(() =>
      navigate(to, { replace, state, preventScrollReset, relative, viewTransition }),
    )
    // Without a curtain (reduced motion) the link navigates on its own, straight away.
    if (started) event.preventDefault()
  }

  return <Component ref={ref} {...props} onClick={handleClick} />
})

export default ThreadLink
