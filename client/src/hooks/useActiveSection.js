import { useEffect, useState } from 'react'

/**
 * Returns the id of the section being read. Watches each <section aria-labelledby="<id>">
 * inside containerRef with an IntersectionObserver; the current one is the first section
 * that crosses a reading band from `offset` px below the top of the screen to 45% down it.
 * Between sections (nothing in the band) the last answer is kept. Starts on the first id.
 */
export default function useActiveSection(containerRef, ids, offset = 96) {
  const [active, setActive] = useState(ids[0] ?? null)

  useEffect(() => {
    const container = containerRef.current
    if (!container || typeof IntersectionObserver === 'undefined') return undefined

    const inBand = new Map()
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) inBand.set(entry.target.getAttribute('aria-labelledby'), entry.isIntersecting)
        const current = ids.find((id) => inBand.get(id))
        if (current) setActive(current)
      },
      { rootMargin: `-${offset}px 0px -55% 0px` },
    )

    for (const id of ids) {
      const section = container.querySelector(`section[aria-labelledby="${id}"]`)
      if (section) observer.observe(section)
    }
    return () => observer.disconnect()
  }, [containerRef, ids, offset])

  return active
}
