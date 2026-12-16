import { Link } from 'react-router'
import Logo from '../brand/Logo.jsx'
import ThemeToggle from './ThemeToggle.jsx'

// Placeholder: one row with the logo and theme toggle. Replaced by the real navbar later.
export default function Navbar() {
  return (
    <header className="mx-auto flex h-20 w-full max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
      <Link
        to="/"
        className="rounded-full focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-bg focus-visible:outline-none"
      >
        <Logo />
      </Link>
      <ThemeToggle />
    </header>
  )
}
