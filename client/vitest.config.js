import { defineConfig } from 'vitest/config'

// Unit tests for plain modules (lib/, hooks without the DOM). The app's build config stays in
// vite.config.js.
export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.js'],
  },
})
