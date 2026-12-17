import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// The commit being built, for error reports (src/lib/monitoring.js). Render sets RENDER_GIT_COMMIT;
// Vite passes VITE_ variables from the environment to the app.
process.env.VITE_RELEASE ||= process.env.RENDER_GIT_COMMIT || ''

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // In development, /api requests go to the Express server.
    proxy: {
      '/api': 'http://localhost:5000',
    },
  },
  build: {
    // The 3D scenes bundle three.js (about 570 kB minified, 145 kB gzipped) into a lazy chunk
    // that loads only when the browser is idle, so it never blocks first paint.
    chunkSizeWarningLimit: 650,
  },
})
