/**
 * The three client case studies (2026-09 audit, item 2). Copy lives in the
 * i18n dictionaries under `cases.<key>.*` so the parity test keeps RO and
 * EN in step; this module holds the locale-invariant facts and the parts
 * that must never be invented: numbers and quotes. `metrics` stays empty
 * and `testimonial` stays `null` until the client supplies real figures
 * and a signed-off quote; `CasePage` hides those sections while they are
 * empty, and tests/cases.test.ts enforces the shape.
 *
 * A case's `key` is also its key in `public/media/manifest.json`: the page
 * shows the client's real site through `siteShots(key)`
 * (src/pages/cases/SiteWindow.tsx). Figures published on a client's own
 * site (CMDA's consultations and training participations) are that
 * client's results, not results of this work, and never go in `metrics`.
 */

export type CaseKey = 'inj' | 'eurobridge' | 'cmda'

export type CaseMetric = {
  /** Display value exactly as it should read, e.g. "3 200" or "84%". */
  value: string
  /** i18n key of the label under the number, present in both dictionaries. */
  label: string
}

export type CaseTestimonial = {
  /** i18n key of the quote text. */
  quote: string
  author: string
  role: string
  /** Optional portrait under /public. */
  photo?: string
}

export type CaseStudy = {
  key: CaseKey
  /** Year the engagement went live. Confirm with the client before publishing. */
  year: string
  /** ISO date the case study was first published on applexium.com (the
   * gh-pages deploy of c028672, 2026-09-04, per git history) — not the
   * client's go-live date, which is still unconfirmed. */
  published: string
  /** The client's own site. */
  href: string
  /** Small client mark under /public (public/logos/hero). No page draws it
   * since the 2026-12 redesign, where the client's site itself is shown;
   * kept, with `initials`, for a compact listing (tests/cases.test.ts pins
   * their shape). */
  logo?: string
  /** Intrinsic pixel size of `logo`. */
  logoSize?: readonly [number, number]
  initials: string
  metrics: CaseMetric[]
  testimonial: CaseTestimonial | null
}

export const CASES: CaseStudy[] = [
  {
    key: 'inj',
    year: '2026',
    published: '2026-09-04',
    href: 'https://www.inj.md/',
    logo: '/logos/hero/inj.webp',
    logoSize: [120, 120],
    initials: 'INJ',
    metrics: [],
    testimonial: null,
  },
  {
    key: 'eurobridge',
    year: '2026',
    published: '2026-09-04',
    href: 'https://eurobridge-uamd.org/',
    logo: '/logos/hero/eurobridge.webp',
    logoSize: [260, 54],
    initials: 'EUB',
    metrics: [],
    testimonial: null,
  },
  {
    key: 'cmda',
    year: '2026',
    published: '2026-09-04',
    href: 'https://cmda.md/',
    logo: '/logos/hero/cmda.webp',
    logoSize: [120, 120],
    initials: 'CMDA',
    metrics: [],
    testimonial: null,
  },
]

/** Route slug for a case (pages.json id is `case-<key>`). */
export function caseSlug(key: CaseKey): string {
  return `proiecte/${key}`
}

export function caseByKey(key: string): CaseStudy | undefined {
  return CASES.find((c) => c.key === key)
}
