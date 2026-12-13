// Invariant checks for the built `dist/` output. Run after `vite-react-ssg
// build` + `gen-sitemap.mjs` as the last step of `npm run build`. Exits
// non-zero (and prints every violation, not just the first) if anything is
// off — this is the "test" half of Task 20's TDD pair with gen-sitemap.mjs.
import { readFileSync, existsSync } from 'node:fs'
import pages from '../src/site/pages.json' with { type: 'json' }

const SITE_ORIGIN = 'https://applexium.com'

const legalIds = new Set([
  'accessibility',
  'ai-ethics',
  'cookie-policy',
  'esg',
  'privacy-policy',
  'terms-and-conditions',
])

const fail = (msg) => {
  console.error(`verify-dist: ${msg}`)
  process.exitCode = 1
}

// Mirrors src/i18n/index.ts's localePath(). Duplicated (not imported)
// because this script runs under plain Node outside Vite's module graph —
// the source file imports react-router-dom and .json siblings without the
// `with { type: 'json' }` attribute Node requires outside a bundler.
function localePath(lang, slug) {
  const p = slug ? `/${slug}` : '/'
  return lang === 'en' ? `/en${p === '/' ? '' : p}` || '/en' : p
}

// vite.config.ts sets ssgOptions.dirStyle: 'flat', which puts every RO page
// at dist/<slug>.html and every EN page at dist/en/<slug>.html — EXCEPT the
// EN home page (slug === ''), which lands at dist/en.html. There is no
// dist/en/ path segment for an empty slug, so no dist/en/index.html comes
// out of the SSG step itself (gen-sitemap.mjs adds one — see the check
// further down).
function distFileFor(lang, slug) {
  if (lang === 'ro') return `dist/${slug === '' ? 'index' : slug}.html`
  return slug === '' ? 'dist/en.html' : `dist/en/${slug}.html`
}

// The SSR <head> is emitted as a single physical line, so line-oriented
// tools (`grep -c`) either match-or-don't per file rather than per
// occurrence. Count substring occurrences directly instead.
const countOf = (haystack, needle) => haystack.split(needle).length - 1

if (!Array.isArray(pages) || pages.length === 0) fail('src/site/pages.json has no pages')

for (const p of pages) {
  // Task 22: RO and EN of the same page must ship the same *number* of
  // stylesheets (inlined ones since 2026-09-19, see below) — a mismatch
  // means the vite-react-ssg asymmetry that dropped Home.css's stylesheet
  // link from en.html (componentFor[id]'s shared React.lazy() instance only
  // re-triggers SSR-tracking for whichever language renders first) has
  // regressed. Compared once both languages of this page have been read.
  const stylesheetCountByLang = {}

  for (const lang of ['ro', 'en']) {
    const file = distFileFor(lang, p.slug)
    if (!existsSync(file)) {
      fail(`missing ${file}`)
      continue
    }
    const html = readFileSync(file, 'utf8')
    // `aria-pressed` is only valid on button-role elements; the language
    // switcher is a pair of links, so the current one must be marked with
    // `aria-current` instead. Lighthouse's `aria-allowed-attr` failed every
    // page on this until the 2026-09 perf/a11y pass.
    if (html.includes('aria-pressed=')) fail(`${file}: aria-pressed on a link (use aria-current)`)
    // The footer carries the legal identity on every page (2026-09 audit,
    // item 7): procurement teams verify the entity behind a site before a
    // first call, and the IDNO is the one string they search for.
    if (!html.includes('IDNO 1025600064372')) fail(`${file}: footer is missing the legal identity (IDNO)`)
    // Since the 2026-09-19 Lighthouse pass scripts/inline-css.mjs inlines
    // every page's stylesheets (and has a one-line script add a `disabled`
    // marker link per file, see there); the count of files it recorded in
    // `data-inlined` is this page's "loads this CSS" signal for the RO/EN
    // comparison below.
    const inlined = html.match(/<style data-inlined="([^"]*)">/)
    stylesheetCountByLang[lang] = inlined ? inlined[1].split(' ').filter(Boolean).length : 0
    if (!inlined) fail(`${file}: no inlined stylesheet (scripts/inline-css.mjs did not run on it)`)

    // The two halves of that pass, both required (A/B numbers in
    // inline-css.mjs): nothing may block the first paint once the HTML has
    // arrived. A live stylesheet link or a font preload each bring back the
    // missed first frame that cost every page ~10 Lighthouse points.
    const stylesheetLinks = html.match(/<link rel="stylesheet"[^>]*>/g) ?? []
    if (stylesheetLinks.length) fail(`${file}: ${stylesheetLinks.length} <link rel="stylesheet"> in the markup (should be inlined; even a disabled one is fetched)`)
    if (/<link[^>]*rel="preload"[^>]*as="(font|style)"/.test(html)) fail(`${file}: preloads a font or stylesheet — delays the first paint, see Seo.tsx`)
    // The marker script must name exactly the inlined files, and each must
    // still ship: client-side navigation loads them through Vite's preload
    // helper, and a missing marker means a second download on hydration.
    const markerScript = html.match(/<script data-css-markers>for\(const h of (\[[^\]]*\])/)
    const markerHrefs = markerScript ? JSON.parse(markerScript[1]) : []
    if (inlined && markerHrefs.map((h) => h.split('/').pop()).join(' ') !== inlined[1])
      fail(`${file}: CSS marker script does not match the inlined stylesheets`)
    for (const h of markerHrefs) if (!existsSync(`dist${h}`)) fail(`${file}: CSS marker points at missing dist${h}`)

    // Anchored on "<html lang=" rather than the brief's bare `lang="${lang}"`:
    // the latter is a substring of `hreflang="ro"`/`hreflang="en"`, which
    // this same document always contains — so it can never actually fail.
    if (!html.includes(`<html lang="${lang}"`)) fail(`${file}: wrong <html lang>`)

    const hasRo = countOf(html, 'rel="alternate" hreflang="ro"') >= 1
    const hasEn = countOf(html, 'rel="alternate" hreflang="en"') >= 1
    const hasXDefault = countOf(html, 'rel="alternate" hreflang="x-default"') >= 1
    if (!hasRo || !hasEn || !hasXDefault) fail(`${file}: hreflang set incomplete`)

    if (countOf(html, 'application/ld+json') < 1) fail(`${file}: no JSON-LD`)
    if (countOf(html, 'rel="canonical"') < 1) fail(`${file}: no canonical`)

    // Browsers only scan the first 1024 bytes for a <meta charset> before
    // falling back to encoding sniffing (a re-parse risk with the Romanian
    // diacritics in every title/description). fix-preload.mjs hoists the tag
    // to the head's first position — this guards that hoist.
    const charsetAt = html.search(/<meta charset/i)
    if (charsetAt === -1) fail(`${file}: no <meta charset>`)
    else if (Buffer.byteLength(html.slice(0, charsetAt), 'utf8') > 1024 - '<meta charset="UTF-8">'.length)
      fail(`${file}: <meta charset> outside the first 1024 bytes (at byte offset ${charsetAt})`)

    // The Emmi live-widget FAB (#voiceagent-widget-root) is injected into
    // the DOM at runtime by the externally-hosted widget.js (see emmi.tsx) —
    // it never appears in SSR markup, on emmi.html or anywhere else.
    // Confirmed by inspection of the actual build output for all 32 pages.
    // Matched as an element id, not as a bare string: emmi.css has a
    // `#voiceagent-widget-root` rule, and since inline-css.mjs that
    // stylesheet's text is part of emmi.html — a selector is not markup.
    if (/id=["']voiceagent-widget-root["']/.test(html))
      fail(`${file}: unexpected "voiceagent-widget-root" in SSR output (widget only ever attaches client-side)`)

    // Regression guard for scripts/fix-preload.mjs. Every WebGL scene is a
    // `*Canvas` chunk (all OGL since the 2026-12 redesign: Iridescence,
    // Threads, GalaxyRB and the bending CircularGallery; the three.js Beams
    // scene and the Aurora hero are gone) mounted lazily by its `*Background`
    // / `*Band` wrapper — after `load` + idle, near the viewport, never
    // during SSR. The ambience synth (`sound`) is lazier still: it is only
    // imported when the visitor presses the sound switch. None of these must
    // ever be modulepreloaded; a modulepreload here means the over-broad
    // vite-react-ssg preload collection that script works around (see its
    // header comment) has regressed.
    //
    // Since scripts/defer-entry.mjs (2026-12-13) a page paints first and
    // loads the app second: its preloads are written as
    // `rel="modulepreload-after-paint"` and its entry as an inert
    // `<script data-entry data-src>`, both turned live by a small activator
    // after the first frame. "What this page preloads" is therefore read
    // from that markup — and a LIVE modulepreload or module entry left in
    // the HTML is itself a failure: it would be fetched before the first
    // paint again and Lighthouse would charge it to FCP and LCP.
    if (/<link rel="modulepreload"/.test(html))
      fail(`${file}: a live <link rel="modulepreload"> (scripts/defer-entry.mjs should have deferred it past the first paint)`)
    if (/<script type="module"[^>]*\ssrc=/.test(html))
      fail(`${file}: a live <script type="module" src> (scripts/defer-entry.mjs should have deferred it past the first paint)`)
    if ((html.match(/<script type="text\/plain" data-entry data-src="\/assets\/[^"]+\.js"><\/script>/g) ?? []).length !== 1)
      fail(`${file}: expected exactly one deferred app entry (<script data-entry data-src>)`)
    if ((html.match(/<script data-entry-activator>/g) ?? []).length !== 1)
      fail(`${file}: expected exactly one entry activator script`)
    const preloadHrefs = [...html.matchAll(/<link rel="modulepreload-after-paint"[^>]*href="([^"]+)"/g)].map((m) => m[1])
    if (preloadHrefs.length === 0) fail(`${file}: no deferred modulepreloads at all — the page's own chunks would load in a waterfall`)
    for (const heavy of ['IridescenceCanvas-', 'ThreadsCanvas-', 'GalaxyRBCanvas-', 'CircularGalleryCanvas-', 'sound-']) {
      if (preloadHrefs.some((h) => h.includes(`/${heavy}`)))
        fail(`${file}: modulepreloads a lazy chunk (${heavy}*) — it should only load on demand`)
    }

    if (legalIds.has(p.id)) {
      // Exactly this page's own content chunk, never a sibling id/language's.
      const contentPreloads = preloadHrefs.filter((h) => /\/(accessibility|ai-ethics|cookie-policy|esg|privacy-policy|terms-and-conditions)\.(ro|en)-/.test(h))
      const own = contentPreloads.filter((h) => h.includes(`/${p.id}.${lang}-`))
      if (own.length !== 1) fail(`${file}: expected exactly one modulepreload for ${p.id}.${lang}'s own content chunk, found ${own.length}`)
      if (contentPreloads.length !== own.length)
        fail(`${file}: modulepreloads ${contentPreloads.length - own.length} sibling legal content chunk(s) it doesn't need`)
      // The shared shell (LegalPage/RevealText) must be preloaded for BOTH
      // languages of every id — this is exactly the asymmetry T19 flagged.
      if (!preloadHrefs.some((h) => h.includes('/LegalPage-'))) fail(`${file}: missing LegalPage shell modulepreload`)
    }
  }

  if (stylesheetCountByLang.ro !== undefined && stylesheetCountByLang.en !== undefined) {
    if (stylesheetCountByLang.ro !== stylesheetCountByLang.en) {
      fail(
        `${p.id}: RO/EN stylesheet-link count mismatch (ro=${stylesheetCountByLang.ro}, en=${stylesheetCountByLang.en}) — ` +
          'one language is likely missing its own page CSS (the componentFor[id] shared-lazy-instance asymmetry, see fix-preload.mjs)',
      )
    }
  }
}

// GitHub Pages resolves a trailing-slash URL (the previously-indexed /en/)
// by looking for en/index.html. dirStyle:'flat' never produces one for the
// empty EN slug, so gen-sitemap.mjs copies dist/en.html there as a postbuild
// step. Its own canonical still points at /en (not /en/) — an intentional,
// harmless duplicate, per the coordinator's note.
const enHomeFile = 'dist/en.html'
const enIndexCopy = 'dist/en/index.html'
if (!existsSync(enIndexCopy)) {
  fail(`missing ${enIndexCopy} (GitHub Pages needs a directory index for /en/)`)
} else if (existsSync(enHomeFile) && readFileSync(enIndexCopy, 'utf8') !== readFileSync(enHomeFile, 'utf8')) {
  fail(`${enIndexCopy} must be byte-identical to ${enHomeFile}`)
}

if (!existsSync('dist/CNAME')) fail('missing CNAME')

// Cloudflare Pages reads these from the output root (2026-09 audit, item
// 10): `_headers` carries the security headers and the immutable cache
// rule for hashed assets that GitHub Pages could never send, and
// `404.html` is served with a real 404 status by both hosts.
if (!existsSync('dist/_headers')) fail('missing dist/_headers (Cloudflare Pages headers file)')
if (!existsSync('dist/404.html')) {
  fail('missing dist/404.html')
} else {
  const nf = readFileSync('dist/404.html', 'utf8')
  if (!nf.includes('<html lang=')) fail('dist/404.html: not a rendered page')
  if (!nf.includes('href="/en')) fail('dist/404.html: must link to the English site')
}

if (!existsSync('dist/robots.txt')) {
  fail('missing dist/robots.txt')
} else {
  const robots = readFileSync('dist/robots.txt', 'utf8')
  if (!/^Sitemap:/m.test(robots)) fail('dist/robots.txt has no "Sitemap:" line')
}

if (!existsSync('dist/sitemap.xml')) {
  fail('missing sitemap.xml')
} else {
  const sm = readFileSync('dist/sitemap.xml', 'utf8')

  // `/projects` used to be an orphaned placeholder kept out of the sitemap;
  // since the 2026-09 audit it lists the real case studies and links to
  // their pages, so it must be indexed like any other page (pages.json's
  // inSitemap flag drives the generic loop below — this asserts the intent
  // explicitly so a stray `inSitemap: false` can't quietly return).
  if (!sm.includes(`<loc>${SITE_ORIGIN}/projects</loc>`)) fail('sitemap must contain /projects (case-study index)')
  if (!sm.includes('/404')) {
    // fine — the 404 page is never indexable
  } else {
    fail('sitemap must not contain the 404 page')
  }

  if (!sm.trimStart().startsWith('<?xml')) fail('sitemap: missing XML declaration')
  if (countOf(sm, '<urlset') !== 1 || countOf(sm, '</urlset>') !== 1)
    fail('sitemap: missing or duplicate <urlset> root element')

  const openUrls = countOf(sm, '<url>')
  const closeUrls = countOf(sm, '</url>')
  if (openUrls === 0) fail('sitemap: no <url> entries')
  if (openUrls !== closeUrls) fail(`sitemap: unbalanced XML — ${openUrls} <url> vs ${closeUrls} </url>`)

  const locs = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1])
  if (locs.length === 0) fail('sitemap: no <loc> entries')
  for (const loc of locs) if (loc.endsWith('.html')) fail(`sitemap: URL is not a clean path: ${loc}`)

  for (const p of pages.filter((p) => p.inSitemap)) {
    const roUrl = SITE_ORIGIN + localePath('ro', p.slug)
    const enUrl = SITE_ORIGIN + localePath('en', p.slug)
    if (!sm.includes(`<loc>${roUrl}</loc>`)) fail(`sitemap missing RO ${p.slug || '/'}`)
    if (!sm.includes(`<loc>${enUrl}</loc>`)) fail(`sitemap missing EN ${p.slug || '/'}`)
  }
}

if (process.exitCode) process.exit(1)
console.log('verify-dist: OK')
