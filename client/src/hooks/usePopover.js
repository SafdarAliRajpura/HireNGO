import { useCallback, useEffect, useState } from 'react'
import { useLocation } from 'react-router'

/**
 * Open state for a small panel that a button opens. The panel remembers the navigation it was
 * opened on, so any change of page closes it; so do a click or tap outside rootRef, and Escape,
 * which also puts focus back on buttonRef.
 */
export default function usePopover(rootRef, buttonRef) {
  const location = useLocation()
  const [openOnKey, setOpenOnKey] = useState(null)
  const open = openOnKey === location.key

  const close = useCallback(() => setOpenOnKey(null), [])
  const toggle = () => setOpenOnKey(open ? null : location.key)

  useEffect(() => {
    if (!open) return undefined
    const handlePointer = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpenOnKey(null)
    }
    const handleKey = (event) => {
      if (event.key !== 'Escape') return
      setOpenOnKey(null)
      buttonRef.current?.focus()
    }
    document.addEventListener('pointerdown', handlePointer)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('pointerdown', handlePointer)
      document.removeEventListener('keydown', handleKey)
    }
  }, [open, rootRef, buttonRef])

  return { open, toggle, close }
}
