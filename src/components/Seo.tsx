import { Head } from 'vite-react-ssg'
import { type Lang, localePath } from '../i18n'
import pages from '../site/pages.json'
import { breadcrumbJsonLd } from '../site/jsonld'
import { pageMeta, SITE_ORIGIN } from '../site/meta'

/** Pages that get no automatic BreadcrumbList: home is the trail's root and
 * 404 is not a place in the site's hierarchy. Profiles build their own
 * (inside `personJsonLd`), detected below by type. */
const NO_BREADCRUMB = new Set(['home', 'not-found'])

function hasBreadcrumb(obj: object): boolean {
  const o = obj as { '@type'?: string; '@graph'?: { '@type'?: string }[] }
  return o['@type'] === 'BreadcrumbList' || !!o['@graph']?.some(n => n['@type'] === 'BreadcrumbList')
}

// No `<link rel="preload" as="font">` here, deliberately. This component used
// to preload Clash Display 500 (every page's H1) to start that fetch early.
// Chrome holds rendering for a short grace period while a preloaded font is
// in flight, and on this site that was enough to miss the first frame in
// Lighthouse/PSI's Chrome, which then paints a whole second later and
// charges every script to FCP and LCP — see scripts/inline-css.mjs for the
// A/B numbers (this preload alone was the difference between 88-98 and a
// steady 100). Nothing is lost in exchange: the stylesheet is inline in
// <head>, so the @font-face rules are known from the first byte of CSS and
// the font is requested at first layout anyway, and `font-display: swap`
// (fonts.css) keeps the text visible meanwhile. verify-dist fails the build
// if a font preload comes back.

export function Seo({ page, lang, jsonLd = [] }: { page: string; lang: Lang; jsonLd?: object[] }) {
  const slug = pages.find(p => p.id === page)!.slug
  const m = pageMeta[page][lang]
  const url = SITE_ORIGIN + localePath(lang, slug)
  const blocks =
    NO_BREADCRUMB.has(page) || jsonLd.some(hasBreadcrumb) ? jsonLd : [...jsonLd, breadcrumbJsonLd(page, lang)]
  return (
    <Head>
      <html lang={lang} />
      <title>{m.title}</title>
      <meta name="description" content={m.description} />
      <link rel="canonical" href={url} />
      <link rel="alternate" hrefLang="ro" href={SITE_ORIGIN + localePath('ro', slug)} />
      <link rel="alternate" hrefLang="en" href={SITE_ORIGIN + localePath('en', slug)} />
      <link rel="alternate" hrefLang="x-default" href={SITE_ORIGIN + localePath('ro', slug)} />
      <meta property="og:title" content={m.title} />
      <meta property="og:description" content={m.description} />
      <meta property="og:url" content={url} />
      <meta property="og:image" content={`${SITE_ORIGIN}/og-image.png`} />
      <meta property="og:locale" content={lang === 'ro' ? 'ro_RO' : 'en_US'} />
      <meta name="twitter:card" content="summary_large_image" />
      {blocks.map((obj, i) => (
        <script key={i} type="application/ld+json">
          {JSON.stringify(obj)}
        </script>
      ))}
    </Head>
  )
}
