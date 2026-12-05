import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// React's test helpers need its development build, even where a build server sets "production".
Object.assign((globalThis as unknown as { process: { env: object } }).process.env, { NODE_ENV: 'test' })

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    include: ['tests/**/*.test.{ts,tsx}'],
    setupFiles: ['tests/setup.ts'],
    restoreMocks: true,
    unstubGlobals: true,
    // Placeholders that override .env.local, so no test ever sees the real project.
    env: {
      VITE_SUPABASE_URL: 'https://test.supabase.invalid',
      VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test',
    },
  },
})
