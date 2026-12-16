import ThreadLink from '../transitions/ThreadLink.jsx'
import ThreadLine from '../thread/ThreadLine.jsx'

const CLASSES =
  'group relative inline-block rounded-sm py-0.5 text-fg/70 transition-colors hover:text-fg focus-visible:text-fg focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-4 focus-visible:ring-offset-indigo focus-visible:outline-none'

/**
 * A footer link: khadi at 70%, turning full khadi with a thread underline on hover and focus.
 * A "mailto:" target renders a plain <a>; anything else is a ThreadLink (a router link with the page curtain).
 */
export default function FooterLink({ to, children }) {
  const content = (
    <>
      {children}
      <ThreadLine className="absolute -bottom-1 left-0 h-1.5 w-full" />
    </>
  )

  return to.startsWith('mailto:') ? (
    <a href={to} className={CLASSES}>
      {content}
    </a>
  ) : (
    <ThreadLink to={to} className={CLASSES}>
      {content}
    </ThreadLink>
  )
}
