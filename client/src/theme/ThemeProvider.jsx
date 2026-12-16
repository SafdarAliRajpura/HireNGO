import { useCallback, useEffect, useMemo, useState } from 'react'
import { THEME_STORAGE_KEY, ThemeContext } from './useTheme.js'

const DARK_QUERY = '(prefers-color-scheme: dark)'

function isTheme(value) {
  return value === 'light' || value === 'dark'
}

function readStoredTheme() {
  try {
    const value = window.localStorage.getItem(THEME_STORAGE_KEY)
    return isTheme(value) ? value : null
  } catch {
    return null
  }
}

function writeStoredTheme(theme) {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme)
  } catch {
    // Storage can be blocked (private mode, strict settings); the theme still applies for this visit.
  }
}

function getSystemTheme() {
  return window.matchMedia?.(DARK_QUERY).matches ? 'dark' : 'light'
}

function getInitialTheme() {
  // The inline script in index.html has usually set this already.
  const fromDocument = document.documentElement.dataset.theme
  if (isTheme(fromDocument)) return fromDocument
  return readStoredTheme() ?? getSystemTheme()
}

export default function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(getInitialTheme)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  // Follow the OS setting until the person picks a theme themselves.
  useEffect(() => {
    if (!window.matchMedia) return undefined
    const query = window.matchMedia(DARK_QUERY)
    const handleChange = (event) => {
      if (!readStoredTheme()) setThemeState(event.matches ? 'dark' : 'light')
    }
    query.addEventListener('change', handleChange)
    return () => query.removeEventListener('change', handleChange)
  }, [])

  const setTheme = useCallback((next) => {
    if (!isTheme(next)) return
    setThemeState(next)
    writeStoredTheme(next)
  }, [])

  const toggleTheme = useCallback(() => {
    setTheme(theme === 'dark' ? 'light' : 'dark')
  }, [theme, setTheme])

  const value = useMemo(
    () => ({ theme, setTheme, toggleTheme }),
    [theme, setTheme, toggleTheme],
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}
