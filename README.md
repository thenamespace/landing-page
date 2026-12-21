# Namespace Website (Next.js)

The official [namespace.ninja](https://namespace.ninja) website, rebuilt on
**Next.js 15 (App Router) + TypeScript + Tailwind**.

Goals of this migration:

- **Pixel-perfect clone** of the current static site on first launch
- **Markdown-driven blog** sourced from `content/blog/*.md`
- **Strong SEO**: dynamic sitemap, RSS, JSON-LD per page, metadata API
- **Clean deploy** on Vercel with a simple Resend newsletter API route

---

## Quickstart

```bash
# 1. Install dependencies (Node 20+)
npm install

# 2. Copy env and fill secrets
cp .env.example .env.local
# RESEND_API_KEY, RESEND_NEWSLETTER_AUDIENCE_ID — for /api/subscribe
# NEXT_PUBLIC_SITE_URL — defaults to https://namespace.ninja
# NEXT_PUBLIC_GA_ID    — defaults to G-1K699QQ114

# 3. Run dev server
npm run dev
# → http://localhost:3000
```

---

## Project structure

```
app/
├─ layout.tsx            # Root layout: fonts, GA, Webflow CSS, base metadata
├─ page.tsx              # Landing page
├─ blog/
│  ├─ page.tsx           # Blog listing
│  └─ [slug]/page.tsx    # Blog post (reads from content/blog/*.md)
├─ legal/[slug]/page.tsx # /legal/privacy-policy, /legal/terms-of-service, /legal/disclaimer
├─ not-found.tsx         # Custom 404
├─ sitemap.ts            # Dynamic sitemap
├─ robots.ts             # Robots + AI crawler rules
├─ rss.xml/route.ts      # RSS feed for /blog
└─ api/subscribe/route.ts# Resend newsletter endpoint

components/
├─ layout/
│  ├─ ChromeStatic.tsx   # Navbar + Footer
│  └─ PageShell.tsx      # page-wrapper + main-wrapper used by blog/legal pages
├─ blog/
│  ├─ BlogPreview.tsx
│  └─ BlogSubscribe.tsx
└─ landing/              # Landing page sections

content/blog/             # Source of truth for posts (markdown)
lib/
├─ posts.ts              # Frontmatter + markdown loader
├─ markdown.ts           # remark/rehype pipeline (GFM + raw HTML passthrough)
├─ jsonld.tsx            # Schema.org helpers
├─ cal.ts                # Cal.com booking link + popup-modal helpers
└─ site.ts               # Site constants (name, URL, GA ID, announcement bar)

public/                   # All static assets (images, videos, css, js, .well-known)
styles/
├─ globals.css           # Tailwind + post-prose styles
└─ webflow-overrides.css # Webflow CSS overrides
```

---

## Announcement bar & booking CTAs

**Announcement bar** — a thin strip pinned above the navbar (e.g. "Meet us at a
conference"). Controlled entirely from `SITE.announcement` in `lib/site.ts`:

```ts
announcement: {
  enabled: true,            // flip to false to hide everywhere
  id: "eth-belgrade-2026",  // bump when the message changes (re-shows it to people who dismissed the old one)
  conf, city, dates,        // the message
  ctaLabel: "Let's talk",   // the button — opens the Cal booking modal
}
```

It's dismissible per browser **session** (returns on the next visit). A small
inline script in `app/layout.tsx` hides it before first paint for already-dismissed
sessions to avoid a layout shift. The bar offsets the fixed navbar/content via a
`body:has(#announcement-bar)` rule in `styles/globals.css`.

**Booking CTAs** — every "Book a call" / "Let's talk" button opens an in-page
Cal.com modal. The booking link and behaviour live in `lib/cal.ts` (`CAL_SLUG` is
the single source of truth). Buttons are real links enhanced with `handleCalClick`,
so modifier/middle clicks and no-JS visitors still open the booking page normally.
The Cal embed is loaded on demand (first hover/click), so pages without a CTA don't
download it.

---

## Blog authoring

1. Drop a new `.md` file in `content/blog/`
2. Fill the standard frontmatter (see `content/blog/README.md`)
3. Commit and push — Vercel will rebuild with the new post

Supported frontmatter:

```yaml
title: Your Post Title
slug: your-post-slug
description: One-sentence SEO description
excerpt: Short card summary
date: 2026-04-22
updated: 2026-04-22
image: /assets/images/cover.png
imageAlt: Accessible description
tag: ENS
format: markdown   # or "html" to keep a legacy rich-text post as-is
```

Posts marked `draft: true` are skipped. Posts with `format: html` render their
body verbatim (used for older Substack-imported posts). Everything else goes
through the remark/rehype pipeline with GFM + autolinked headings.

---

## SEO

- Per-page metadata via Next 15 metadata API (OG, Twitter, canonical)
- `JsonLd` for `Organization`, `WebSite`, `Article`, `BreadcrumbList`
- Dynamic `sitemap.xml`, `robots.txt`, and `/rss.xml`
- `/llms.txt`, `/llms-full.txt`, `/.well-known/*` served from `public/`
- AI crawler allowlist baked into `robots.ts`

---

## Deploying to Vercel

1. Push this repo to GitHub
2. Import into Vercel
3. Set env vars in Project Settings:
   - `RESEND_API_KEY`
   - `RESEND_NEWSLETTER_AUDIENCE_ID`
   - `NEXT_PUBLIC_SITE_URL` (optional, defaults to production URL)
   - `NEXT_PUBLIC_GA_ID` (optional, defaults to `G-1K699QQ114`)
4. Deploy. All redirects from legacy `.html` URLs are handled in `next.config.ts`.

## Analytics (PostHog)

PostHog (EU project) runs alongside Google Analytics. It sends through the managed reverse proxy at
`t.namespace.ninja`, and the cookie is shared across `*.namespace.ninja`, so a visit carries over
to app.namespace.ninja.

- **Config.** None is needed. `lib/site.ts` holds the public project key as a default, like the GA
  ID, because `NEXT_PUBLIC_*` is inlined at build time and the image build sets no `NEXT_PUBLIC_*` values.
  `NEXT_PUBLIC_POSTHOG_KEY` and `NEXT_PUBLIC_POSTHOG_HOST` can override it at build time.
  Analytics runs only on namespace.ninja; previews and development never send events.
- **Init.** `instrumentation-client.ts` starts PostHog before hydration. It turns on pageviews,
  time on page, scroll depth, autocapture, heatmaps, rage and dead clicks, web vitals, exceptions
  and session replay (inputs masked). Every event carries `page_type`, `post_slug` and
  `solution_slug`.
- **Links and sections.** `lib/analytics/dom-tracking.ts` has one listener that turns every link
  click into a typed `landing:cta_click`, and tracks section reach (`landing:section_view`).
  Placement comes from the `section_<name>` class of the section the link is in
  (`lib/analytics/placement.ts`), so new sections are tracked without extra markup.
- **Other interactions.** Cal bookings (`lib/cal.ts`), the newsletter, FAQs, nav menus, demos,
  blog read depth (`components/analytics/ReadProgress.tsx`) and the 404 page call `track()`
  directly.
- **Server.** `lib/analytics/server.ts` (posthog-node) reports server errors from
  `instrumentation.ts` (`onRequestError`) and sends `landing:newsletter_server_complete` from
  `/api/subscribe`. It uses the visitor's PostHog id only after "Accept all"; otherwise the event
  is anonymous.
- **Releases and sourcemaps.** The build's short commit SHA (`VERCEL_GIT_COMMIT_SHA` on Vercel,
  the `GIT_SHA` build arg in the Docker image) becomes `app_version` on every event and the release
  in error tracking. With `POSTHOG_SOURCEMAPS_API_KEY` set at build time (a Vercel Production env
  var, or the repository secret for `.github/workflows/ci.yml`), `next build` uploads the
  sourcemaps to PostHog and deletes them (`next.config.ts`). Without the key, no sourcemaps are
  made.
- **Taxonomy.** `lib/analytics/taxonomy/` is generated from `webapp/packages/analytics`. Don't edit
  it here. Change it there, then run `pnpm --filter @namespace/analytics sync:landing`. The full
  event catalog and the dashboards live in that package.
