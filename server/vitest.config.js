import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.js'],
    // Starts one in-memory MongoDB for the whole run; each test file uses its own database.
    globalSetup: ['./tests/setup/mongo.js'],
    // Tests never read server/.env, so they can never touch the real database.
    env: { NODE_ENV: 'test', LOG_LEVEL: 'silent', CLIENT_URL: 'http://localhost:5173' },
    hookTimeout: 120_000,
    // Password hashing is slow by design, and test files run side by side.
    testTimeout: 20_000,
  },
})
