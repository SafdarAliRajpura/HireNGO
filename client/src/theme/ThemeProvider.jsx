import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { dipTheme } from './indigoDip.js'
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
  // The theme being switched to, updated at once on a click, so a quick second click
  // toggles back even before the first switch has reached React state.
  const targetRef = useRef(theme)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  // Follow the OS setting until the person picks a theme themselves (no dip: they didn't click).
  useEffect(() => {
    if (!window.matchMedia) return undefined
    const query = window.matchMedia(DARK_QUERY)
    const handleChange = (event) => {
      if (readStoredTheme()) return
      targetRef.current = event.matches ? 'dark' : 'light'
      setThemeState(targetRef.current)
    }
    query.addEventListener('change', handleChange)
    return () => query.removeEventListener('change', handleChange)
  }, [])

  // A chosen theme arrives with the indigo dip (see indigoDip.js).
  const setTheme = useCallback((next) => {
    if (!isTheme(next)) return
    writeStoredTheme(next)
    if (next === targetRef.current) return
    targetRef.current = next
    dipTheme(next, () => {
      document.documentElement.dataset.theme = next
      flushSync(() => setThemeState(next))
    })
  }, [])

  const toggleTheme = useCallback(() => {
    setTheme(targetRef.current === 'dark' ? 'light' : 'dark')
  }, [setTheme])

  const value = useMemo(
    () => ({ theme, setTheme, toggleTheme }),
    [theme, setTheme, toggleTheme],
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}
