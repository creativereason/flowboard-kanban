# FlowBoard SEO, GEO and performance

Goal: a public, crawlable landing page at `/`; the app stays private under `/app`. Deployment will be on Vercel.

The audit used the source, a local production build and headless Chrome with a mocked backend. There was no live site, so no field, indexing or ranking data.

## Speed before these changes
Local build, simulated slow 4G and 4x slower CPU. Not a Lighthouse run; INP not measured.

| View | FCP | LCP |
|---|---|---|
| Sign-in | 1.2 s | 1.2–1.4 s |
| Board list | 1.2 s | 1.5 s |
| Board | 1.2 s | 1.2 s |

## Issues by priority (as found)

| Priority | Issue | Status |
|---|---|---|
| Critical | No public content to index or cite | Phase 1 |
| Critical | HTML body empty without JavaScript | Phase 1 (landing page) |
| High | No meta description | Phase 2 |
| High | Every view titled "FlowBoard" | Landing title in Phase 1; app views in Phase 3 |
| High | No Open Graph or Twitter tags, no share image | Phase 2 |
| High | `robots.txt` and `sitemap.xml` return HTML with status 200 | Soft 200 fixed in Phase 1; real files in Phase 2 |
| High | Unknown URLs return 200 | Phase 1 |
| High | No Vercel config for deep links | Phase 1 (confirm after deploy) |
| Medium | No canonical URL; app pages not marked `noindex` | `noindex` header in Phase 1; canonical in Phase 2 |
| Medium | No structured data | Phase 2 |
| Medium | No favicon | Phase 2 |
| Medium | Board page has no `h1`; some content outside `main` | Phase 3 |
| Medium | One JavaScript file, 512 KB (150 KB compressed) | Phase 3 |
| Medium | No long-term caching for hashed assets | Phase 1 (confirm after deploy) |
| Low | No `llms.txt` (optional; Google ignores it) | Phase 2 |
| Low | No README, `theme-color` or Supabase preconnect | Phases 2–3 |
| Low | CSP tag injected ahead of `charset` | Phase 3 |

The app has no missing image alt text. The landing page screenshot has descriptive alt text.

## Phase 1: public landing page and app split (done)
- Static landing page with no JavaScript (`index.html`, `src/landing/`)
- App moved to `/app` (`app/index.html`, router `basename`)
- Dev and preview routing in `vite.config.ts`; `vercel.json`; `public/404.html`
- Landing page carries a fixed `noindex` tag until launch

## Phase 2: metadata and discovery (deferred)
- Meta description, canonical, Open Graph, Twitter tags, `theme-color`
- `favicon.svg`, touch icon, 1200×630 share image
- JSON-LD `WebSite` and `WebApplication`, verifiable fields only
- Site address from `VITE_SITE_URL` or `VERCEL_PROJECT_PRODUCTION_URL`; generate `robots.txt` and `sitemap.xml`
- Replace the fixed `noindex` with a `VITE_ALLOW_INDEXING` switch, off by default
- `llms.txt`, README, `.env.example` entries

## Phase 3: app markup and speed (deferred)
- App entry description, `noindex`, favicon, Supabase preconnect
- Per-view titles; one `h1` and `main` per view (overlaps `accessibility.md` Phases 2 and 4)
- Separate cached vendor chunks and lazy-loaded pages
- `charset` first in the built head

## Phase 4: after deployment (deferred)
- Set `VITE_SITE_URL`; point the Supabase Site URL and redirect URLs at `/app`
- Review the private security notes before sharing a live address
- Enable indexing; submit the sitemap to Search Console and Bing
- Confirm Vercel rewrites, redirects, headers and the 404 page; run Lighthouse and a rich results test
