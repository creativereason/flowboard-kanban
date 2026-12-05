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

/** Serves the app's page for every /app/... route in dev and preview. vercel.json does the same when deployed. */
function appRoutes(): Plugin {
  const rewrite = (req: { url?: string }, _res: unknown, next: () => void) => {
    const [path, query] = (req.url ?? '').split('?')
    if (/^\/app(\/[^.]*)?$/.test(path)) req.url = `/app/index.html${query ? `?${query}` : ''}`
    next()
  }
  return {
    name: 'app-routes',
    configureServer: (server) => void server.middlewares.use(rewrite),
    configurePreviewServer: (server) => void server.middlewares.use(rewrite),
  }
}

export default defineConfig(({ mode }) => ({
  // Separate pages, not one single-page app: unknown addresses should not load anything
  appType: 'mpa',
  plugins: [react(), appRoutes(), securityMeta(loadEnv(mode, '.', 'VITE_').VITE_SUPABASE_URL ?? '')],
  build: { rollupOptions: { input: { landing: 'index.html', app: 'app/index.html' } } },
}))
