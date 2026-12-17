import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import '@fontsource-variable/fraunces/full.css'
import '@fontsource-variable/fraunces/full-italic.css'
import '@fontsource-variable/manrope'
import './index.css'
import App from './App.jsx'
import ThemeProvider from './theme/ThemeProvider.jsx'

// Error tracking is built in only when VITE_SENTRY_DSN is set, as on the hosted demo. It loads
// once the browser is idle, so it never delays the first paint, and a blocked load is ignored.
const sentryDsn = import.meta.env.VITE_SENTRY_DSN
if (sentryDsn) {
  const load = () =>
    import('./lib/monitoring.js').then(({ startMonitoring }) => startMonitoring(sentryDsn)).catch(() => {})
  if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(load, { timeout: 4000 })
  else window.setTimeout(load, 2000)
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <ThemeProvider>
        <App />
      </ThemeProvider>
    </BrowserRouter>
  </StrictMode>,
)
