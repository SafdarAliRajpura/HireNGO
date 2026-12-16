import { createContext, useContext } from 'react'

// Keep in sync with the inline no-flash script in client/index.html.
export const THEME_STORAGE_KEY = 'hirengo-theme'

export const ThemeContext = createContext(null)

/**
 * Returns { theme, setTheme, toggleTheme } where theme is 'light' or 'dark'.
 */
export default function useTheme() {
  const context = useContext(ThemeContext)
  if (!context) {
    throw new Error('useTheme must be used inside <ThemeProvider>.')
  }
  return context
}
