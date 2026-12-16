import { Moon, Sun } from 'lucide-react'
import { site } from '../../data/site.js'
import useTheme from '../../theme/useTheme.js'

export default function ThemeToggle({ className = '' }) {
  const { theme, toggleTheme } = useTheme()
  const isDark = theme === 'dark'
  const label = isDark ? site.themeToggle.toLight : site.themeToggle.toDark

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={label}
      title={label}
      className={`inline-flex size-11 items-center justify-center rounded-full border border-border bg-surface text-fg shadow-soft transition-colors hover:border-accent hover:text-accent-ink focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-bg focus-visible:outline-none ${className}`}
    >
      {isDark ? <Sun className="size-5" /> : <Moon className="size-5" />}
    </button>
  )
}
