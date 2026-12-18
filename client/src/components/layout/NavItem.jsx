import ThreadLink from '../transitions/ThreadLink.jsx'
import ThreadLine from '../thread/ThreadLine.jsx'

const FOCUS_RING =
  'focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-bg focus-visible:outline-none'

const LOOKS = {
  // Desktop bar: muted until hovered or current, with the thread drawn underneath.
  bar: {
    link: `group relative whitespace-nowrap rounded-full px-2 py-2 text-sm font-semibold text-fg-muted xl:px-3 transition-colors hover:text-fg focus-visible:text-fg aria-[current=page]:text-fg ${FOCUS_RING}`,
    thread: 'absolute bottom-0.5 left-2 h-1.5 w-[calc(100%-1rem)] xl:left-3 xl:w-[calc(100%-1.5rem)]',
  },
  // Mobile menu: large Fraunces text with a short thread trailing after it.
  menu: {
    link: `group inline-flex items-center gap-4 rounded-2xl py-1 type-display text-4xl font-medium text-fg ${FOCUS_RING}`,
    thread: 'h-2.5 w-12 shrink-0',
  },
}

/**
 * One entry from navLinks.js. Routes link as a NavLink, so the current page gets aria-current="page"
 * (Home only on "/" itself; other links on their sub-pages too, so Jobs stays current on a role);
 * hash links such as "/#partners" link plainly, since they point at a section rather than a page.
 * Both go through ThreadLink, which plays the thread curtain between pages.
 */
export default function NavItem({ link, look = 'bar', linkRef }) {
  const styles = LOOKS[look] ?? LOOKS.bar
  const content = (
    <>
      {link.label}
      <ThreadLine className={styles.thread} />
    </>
  )

  return link.to.includes('#') ? (
    <ThreadLink ref={linkRef} to={link.to} className={styles.link}>
      {content}
    </ThreadLink>
  ) : (
    <ThreadLink nav ref={linkRef} to={link.to} end={link.to === '/'} className={styles.link}>
      {content}
    </ThreadLink>
  )
}
