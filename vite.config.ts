import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

/** Adds a Content Security Policy to production builds. The dev server needs inline scripts, so it is skipped. */
function securityMeta(supabaseUrl: string): Plugin {
  const api = supabaseUrl ? new URL(supabaseUrl) : null
  const connect = ["'self'", ...(api ? [api.origin, `wss://${api.host}`] : [])]
  const policy = [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self'",
    "font-src 'self'",
    "img-src 'self' data:",
    `connect-src ${connect.join(' ')}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ')
  return {
    name: 'security-meta',
    apply: 'build',
    transformIndexHtml: () => [
      { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: policy }, injectTo: 'head-prepend' },
      { tag: 'meta', attrs: { name: 'referrer', content: 'no-referrer' }, injectTo: 'head' },
    ],
  }
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), securityMeta(loadEnv(mode, '.', 'VITE_').VITE_SUPABASE_URL ?? '')],
}))
