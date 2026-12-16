import { Moon, Sun } from 'lucide-react'
import { site } from '../../data/site.js'
import useTheme from '../../theme/useTheme.js'

// Both icons stay mounted and crossfade with a small turn (instant under reduced motion).
const ICON =
  'absolute size-5 transition-[opacity,rotate,scale] duration-300 ease-thread motion-reduce:transition-none'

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
      className={`relative inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-border bg-surface text-fg shadow-soft transition-colors hover:border-accent hover:text-accent-ink focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-bg focus-visible:outline-none ${className}`}
    >
      <Sun className={`${ICON} ${isDark ? 'opacity-100' : '-rotate-45 scale-50 opacity-0'}`} />
      <Moon className={`${ICON} ${isDark ? 'rotate-45 scale-50 opacity-0' : 'opacity-100'}`} />
    </button>
  )
}
