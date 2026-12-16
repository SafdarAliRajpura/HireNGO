import { site } from '../../data/site.js'

const YEAR = new Date().getFullYear()

// Placeholder: a single line. Replaced by the real footer later.
export default function Footer() {
  return (
    <footer className="border-t border-border">
      <p className="mx-auto max-w-7xl px-4 py-6 text-center text-sm text-fg-muted sm:px-6 lg:px-8">
        © {YEAR} {site.siteName} · {site.statement}
      </p>
    </footer>
  )
}
