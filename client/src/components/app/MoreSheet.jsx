import { X } from 'lucide-react'
import { useEffect, useId, useRef } from 'react'
import { appShell } from '../../data/appAreas.js'
import useMediaQuery from '../../hooks/useMediaQuery.js'
import AppNavLink from './AppNavLink.jsx'

const FOCUS_RING =
  'focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-bg focus-visible:outline-none'

/**
 * The phone menu: every page of the area in a sheet that rises from the bottom.
 * A native modal <dialog>, so focus stays inside and Escape closes it. A tap on the dimmed
 * page, the close button, choosing a page or widening the window past phones closes it too.
 */
export default function MoreSheet({ id, area, open, onClose }) {
  const dialogRef = useRef(null)
  const titleId = useId()
  const wide = useMediaQuery('(min-width: 768px)')

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  // The page behind stays still while the sheet is open.
  useEffect(() => {
    if (!open) return undefined
    const root = document.documentElement
    const previous = root.style.overflow
    root.style.overflow = 'hidden'
    return () => {
      root.style.overflow = previous
    }
  }, [open])

  useEffect(() => {
    if (open && wide) onClose()
  }, [open, wide, onClose])

  // A click on the dialog element itself (not its content) is a click on the backdrop.
  const handleClick = (event) => {
    if (event.target === event.currentTarget) onClose()
  }

  return (
    <dialog
      ref={dialogRef}
      id={id}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={handleClick}
      className="mx-0 mt-auto mb-0 max-h-[85dvh] w-full max-w-full rounded-t-3xl border border-b-0 border-border bg-surface p-0 text-fg shadow-lift transition-transform duration-200 ease-thread backdrop:bg-indigo/60 starting:open:translate-y-full motion-reduce:transition-none md:hidden"
    >
      <div className="px-4 pt-3 pb-[calc(1rem+env(safe-area-inset-bottom))]">
        <span aria-hidden="true" className="mx-auto block h-1 w-10 rounded-full bg-border" />
        <div className="mt-2 flex items-center justify-between gap-4 pl-4">
          <h2 id={titleId} className="font-sans text-lg font-bold tracking-normal">
            {appShell.tabs.sheetTitle}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={appShell.tabs.close}
            className={`inline-flex size-11 items-center justify-center rounded-full text-fg-muted transition-colors hover:bg-bg hover:text-fg ${FOCUS_RING}`}
          >
            <X className="size-5" />
          </button>
        </div>
        <nav aria-label={area.navLabel} className="mt-2">
          <ul className="flex flex-col gap-1">
            {area.nav.map((item) => (
              <li key={item.id}>
                <AppNavLink area={area} item={item} variant="sheet" onClick={onClose} />
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </dialog>
  )
}
