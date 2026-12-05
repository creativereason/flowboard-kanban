// @vitest-environment node
/**
 * Locks in security settings and SEO Phase 1 that live in configuration and static files.
 * The migration checks read the SQL in the repository, not the live database.
 */
import { describe, expect, it, vi } from 'vitest'
import gitignore from '../.gitignore?raw'
import appPage from '../app/index.html?raw'
import landing from '../index.html?raw'
import notFound from '../public/404.html?raw'
import migration from '../supabase/migrations/0003_security_hardening.sql?raw'
import { LIMITS } from '../src/types'
import vercelJson from '../vercel.json?raw'
import viteConfig from '../vite.config'

const sql = migration.replace(/--.*$/gm, '').replace(/\s+/g, ' ').toLowerCase()
const vercel = JSON.parse(vercelJson)

const config = viteConfig({ mode: 'test', command: 'build' })
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const plugin = (name: string): any => config.plugins!.flat().find((p) => (p as { name?: string })?.name === name)

describe('database permissions (migration 0003)', () => {
  it('gives signed-out visitors nothing', () => {
    expect(sql).toContain('revoke all on table public.boards, public.cards from anon;')
    expect(sql).not.toMatch(/grant [^;]* to [^;]*\banon\b/)
  })

  it('limits signed-in users to the columns the app edits', () => {
    expect(sql).toContain('revoke all on table public.boards, public.cards from authenticated;')
    expect(sql).toContain('grant select, insert, delete on table public.boards, public.cards to authenticated;')
    expect(sql).toContain('grant update (name) on public.boards to authenticated;')
    expect(sql).toContain(
      'grant update (title, description, assignee, priority, due_date, column_id, position) on public.cards to authenticated;',
    )
  })

  it('enforces the same length limits as the forms', () => {
    expect(sql).toContain(`check (char_length(name) <= ${LIMITS.boardName})`)
    expect(sql).toContain(`check (char_length(description) <= ${LIMITS.cardDescription})`)
  })
})

describe('production security headers', () => {
  const tags: { attrs: Record<string, string> }[] = plugin('security-meta').transformIndexHtml()
  const policy = tags.find((t) => t.attrs['http-equiv'] === 'Content-Security-Policy')!.attrs.content

  it('restricts scripts and connections', () => {
    expect(policy).toContain("default-src 'self'")
    expect(policy).toContain("script-src 'self';")
    expect(policy).toContain("object-src 'none'")
    expect(policy).toContain("connect-src 'self' https://test.supabase.invalid wss://test.supabase.invalid")
    expect(policy).not.toContain('unsafe-')
  })

  it('sends no referrer, and applies only to builds', () => {
    expect(tags.map((t) => t.attrs)).toContainEqual({ name: 'referrer', content: 'no-referrer' })
    expect(plugin('security-meta').apply).toBe('build')
  })
})

describe('secrets and private notes', () => {
  it.each(['.env', '.env.*', '!.env.example', '*.pem', '*.key', 'plans/*.local.md'])('.gitignore keeps %s', (line) => {
    expect(gitignore.split('\n')).toContain(line)
  })
})

describe('app address (/app)', () => {
  const rewritten = (url: string) => {
    const use = vi.fn()
    plugin('app-routes').configureServer({ middlewares: { use } })
    const req = { url }
    use.mock.calls[0][0](req, {}, () => {})
    return req.url
  }

  it.each([
    ['/app', '/app/index.html'],
    ['/app/', '/app/index.html'],
    ['/app/boards/1?x=2', '/app/index.html?x=2'],
    ['/', '/'],
    ['/application', '/application'],
    ['/app/missing.js', '/app/missing.js'],
  ])('the dev server maps %s to %s', (from, to) => {
    expect(rewritten(from)).toBe(to)
  })

  it('builds the landing page and the app as separate pages', () => {
    expect(config.appType).toBe('mpa')
    expect(config.build!.rollupOptions!.input).toEqual({ landing: 'index.html', app: 'app/index.html' })
  })

  it('is served by Vercel with deep links, old-link redirects and no indexing', () => {
    expect(vercel.rewrites).toContainEqual({ source: '/app/:path*', destination: '/app/index.html' })
    expect(vercel.redirects).toContainEqual({ source: '/boards/:path*', destination: '/app/boards/:path*', permanent: false })
    expect(vercel.headers).toContainEqual({ source: '/app/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex' }] })
    expect(vercel.headers).toContainEqual({
      source: '/assets/(.*)',
      headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
    })
  })

  it('cannot be framed by another site', () => {
    expect(vercel.headers).toContainEqual({
      source: '/(.*)',
      headers: [{ key: 'Content-Security-Policy', value: "frame-ancestors 'none'" }],
    })
  })

  it('does not deploy when tests fail', () => {
    expect(vercel.buildCommand).toBe('npm test && npm run build')
  })

  it('loads the application script', () => {
    expect(appPage).toContain('<div id="root"></div>')
    expect(appPage).toContain('src="/src/main.tsx"')
  })
})

describe('public landing page', () => {
  it('has its content in the HTML, with no JavaScript', () => {
    expect(landing).not.toContain('<script')
    expect(landing.match(/<h1[\s>]/g)).toHaveLength(1)
    expect(landing).toContain('<main id="main">')
    expect(landing).toContain('href="/app"')
  })

  it('stays out of search results until launch', () => {
    expect(landing).toContain('<meta name="robots" content="noindex" />')
  })

  it('has a specific title, a language and described images', () => {
    expect(landing).toContain('<title>FlowBoard: a shared kanban board for teams</title>')
    expect(landing).toContain('<html lang="en">')
    for (const img of landing.match(/<img[\s\S]*?\/>/g)!) expect(img).toMatch(/alt="[^"]{20,}"/)
  })

  it('warns that boards are shared', () => {
    expect(landing).toContain('Boards are shared.')
  })

  it('comes with a not-found page', () => {
    expect(notFound).toContain('<h1>Page not found</h1>')
    expect(notFound).toContain('content="noindex"')
  })
})
