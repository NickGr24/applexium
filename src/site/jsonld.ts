import { type Lang, localePath, t } from '../i18n'
import { type CaseKey, caseByKey } from './cases'
import { type FaqPage, faqItems } from './faq'
import { pageMeta, SITE_ORIGIN } from './meta'
import pages from './pages.json'

/**
 * JSON-LD factories, originally ported from the `<script
 * type="application/ld+json">` blocks in the corresponding `_legacy/*.html`
 * pages. Page nodes (`url`, `#webpage`/`#software`/... `@id`s) are localized
 * per `lang`; entity nodes (the Organization, the WebSite, each Person) use
 * one language-independent `@id` (see `ORG_ID`). Since the 2026-11 SEO pass,
 * names and descriptions are in the page's own language and restate what
 * the page visibly says (heading or meta description) — the legacy RO-only
 * text on EN pages was flagged as schema drift. `WebSite.inLanguage` stays
 * the fixed `["ro", "en"]`: the site, not the page, is bilingual.
 *
 * `logo`/`image` are kept pointing at the site root rather than mirroring the
 * legacy site's `/en/...` asset paths: this build serves one shared asset
 * tree (no per-locale asset copies), so a localized image path would 404.
 */

function siteUrl(lang: Lang, slug: string): string {
  return SITE_ORIGIN + localePath(lang, slug)
}

/**
 * One `@id` per real-world entity, identical on the RO and EN pages. These
 * used to be built from the page-language URL (`/#organization` vs
 * `/en#organization`), which tells a parser there are two Applexiums — the
 * 2026-11 audit's `schema-entity-split`. Page nodes (`#webpage`, `#software`,
 * ...) stay per-language: those really are two documents.
 */
export const ORG_ID = `${SITE_ORIGIN}/#organization`
export const WEBSITE_ID = `${SITE_ORIGIN}/#website`
const personId = (id: string) => `${SITE_ORIGIN}${localePath('ro', id)}#person`

/** Inline publisher/provider reference: the shared `@id` plus enough of the
 * node (name, url) to stand on its own on pages that don't also emit
 * `organizationJsonLd`. */
function orgRef() {
  return { '@type': 'Organization', '@id': ORG_ID, name: 'Applexium', url: `${SITE_ORIGIN}/` }
}

const CONTACT_POINT = {
  '@type': 'ContactPoint',
  telephone: '+373 78 76 87 65',
  email: 'info@applexium.com',
  contactType: 'customer support',
  availableLanguage: ['ro', 'en', 'ru'],
}

/**
 * Two addresses, as the privacy, cookie and terms pages state them (owner's
 * 2026-10 instruction, commit 2e1ad16): the registered office on file with
 * the state registry is Calea Ieșilor 67, of. 9; the team works from, and
 * takes correspondence at, Mihai Viteazul 2a. `address` is the legal one;
 * the office is the Organization's `location`.
 */
const REGISTERED_OFFICE = {
  '@type': 'PostalAddress',
  streetAddress: 'Calea Ieșilor 67, of. 9',
  postalCode: 'MD-2069',
  addressLocality: 'Chișinău',
  addressCountry: 'MD',
}

const OFFICE = {
  '@type': 'Place',
  name: 'Applexium office',
  address: {
    '@type': 'PostalAddress',
    streetAddress: 'Mihai Viteazul 2a',
    addressLocality: 'Chișinău',
    addressCountry: 'MD',
  },
}

export function organizationJsonLd(_lang: Lang) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': ORG_ID,
    name: 'Applexium',
    legalName: 'SCALELAW SOLUTIONS SRL',
    url: `${SITE_ORIGIN}/`,
    logo: `${SITE_ORIGIN}/favicon-512x512.png`,
    image: `${SITE_ORIGIN}/og-image.png`,
    email: 'info@applexium.com',
    telephone: '+373 78 76 87 65',
    foundingDate: '2025-10-30',
    founder: { '@type': 'Person', '@id': personId('mircea-ursu'), name: 'Mircea Ursu' },
    contactPoint: CONTACT_POINT,
    address: REGISTERED_OFFICE,
    location: OFFICE,
    identifier: { '@type': 'PropertyValue', name: 'IDNO', value: '1025600064372' },
    areaServed: ['MD', 'EU'],
    knowsLanguage: ['ro', 'en', 'ru'],
    // Precedentia publishes this exact @id on its own domain, so the two
    // properties resolve to one node in an entity graph rather than to two
    // unrelated companies that happen to share a legal name.
    subOrganization: [
      {
        '@type': 'Organization',
        '@id': 'https://precedentia.md/#organization',
        name: 'Precedentia',
        url: 'https://precedentia.md/',
      },
    ],
  }
}

/**
 * FAQPage for a page with a visible FAQ accordion. On the home page the
 * questions are about the company; on a product page they are about that
 * product, so `about` points at its SoftwareApplication node instead.
 */
export function faqPageJsonLd(lang: Lang, page: FaqPage = 'home') {
  const url = siteUrl(lang, page === 'home' ? '' : page)
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    '@id': `${url}#faq`,
    inLanguage: lang,
    isPartOf: { '@id': WEBSITE_ID },
    about: { '@id': page === 'home' ? ORG_ID : `${url}#software` },
    mainEntity: faqItems(lang, page).map(({ q, a }) => ({
      '@type': 'Question',
      name: q,
      acceptedAnswer: { '@type': 'Answer', text: a },
    })),
  }
}

export function webSiteJsonLd(_lang: Lang) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': WEBSITE_ID,
    url: `${SITE_ORIGIN}/`,
    name: 'Applexium',
    inLanguage: ['ro', 'en'],
    publisher: { '@id': ORG_ID },
  }
}

type SoftwareAppId = 'emmi' | 'legalia' | 'precedentia'

const softwareApplicationSource: Record<
  SoftwareAppId,
  {
    name: string
    applicationCategory: string
    operatingSystem: string
    /** Per page language: an EN page quoting RO text is "schema drift" — the
     * structured data no longer describes what the visitor reads. */
    description: Record<Lang, string>
    /** 'page' = follows the visited page's language (matches legacy ro/en split); a fixed array = independent of page language (e.g. Emmi's spoken languages). */
    inLanguage: 'page' | string[]
    /**
     * Capabilities an answer engine can quote, per page language, each one
     * stated on the product page itself — structured data may only restate
     * visible content. Figures are the verified ones of 2026-12-12 (rounded
     * down, as the pages print them); see concepts/research/REPORT.md
     * (local, gitignored).
     */
    featureList: Record<Lang, string[]>
    /** The product's own domain, where it has one distinct from this site. */
    sameAs?: string[]
  }
> = {
  emmi: {
    name: 'Emmi',
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Web, Telephony, Instagram, WhatsApp, Telegram, Messenger',
    description: {
      ro: 'Emmi este un agent AI care răspunde clienților la telefon, în chatul site-ului și pe Instagram, WhatsApp, Telegram și Messenger, 24/7, numai din documentele organizației.',
      en: 'Emmi is an AI agent that answers customers on the phone, in website chat and on Instagram, WhatsApp, Telegram and Messenger, 24/7, only from the organisation’s own documents.',
    },
    // Voice: Romanian, Russian, English. Chat: Ukrainian as well.
    inLanguage: ['ro', 'ru', 'en', 'uk'],
    featureList: {
      ro: [
        'Canale: telefon, widget pe site, Instagram, WhatsApp, Telegram și Messenger',
        'La telefon răspunde în română, rusă și engleză; în chat, și în ucraineană',
        'Răspunde numai din documentele încărcate de client',
        'Răspunde 24/7',
        'Predă conversația echipei când nu are răspunsul',
      ],
      en: [
        'Channels: phone, website widget, Instagram, WhatsApp, Telegram and Messenger',
        'Answers on the phone in Romanian, Russian and English; in chat, in Ukrainian as well',
        'Answers only from the documents the client uploads',
        'Answers 24/7',
        'Hands the conversation to the team when it does not have the answer',
      ],
    },
    // The product's own site (account sign-up and dashboard), which links
    // back to applexium.com and brands itself "Emmi de la Applexium".
    sameAs: ['https://emmi-agent.com/'],
  },
  legalia: {
    name: 'Legalia',
    applicationCategory: 'EducationalApplication',
    operatingSystem: 'Web, Android, iOS',
    sameAs: [
      'https://legalia.md/',
      'https://play.google.com/store/apps/details?id=legalia.md',
      'https://apps.apple.com/md/app/legalia-grile-de-drept/id6815587488',
    ],
    description: {
      ro: 'Legalia este o aplicație de educație juridică pentru Moldova, pe web, Android și iOS: dreptul se învață pe subiecte, cu lecții video, podcasturi și teste care explică răspunsul corect.',
      en: 'Legalia is a legal education app for Moldova, on the web, Android and iOS: law is learned topic by topic, with video lessons, podcasts and tests that explain the correct answer.',
    },
    inLanguage: 'page',
    featureList: {
      ro: [
        'Peste 60 de discipline juridice',
        'Peste 640 de subiecte de studiu',
        'Peste 12.000 de întrebări de test',
        'Cinci programe: INJ, Avocatură, Curricula, Business și Notariat',
        'Traseu ghidat pas cu pas pe fiecare disciplină',
        'Podcast, lecție video și hartă mentală pentru aproape nouă din zece subiecte',
        'Teste cu feedback care explică răspunsul corect',
      ],
      en: [
        'Over 60 legal disciplines',
        'Over 640 study topics',
        'Over 12,000 test questions',
        'Five programmes: INJ, Bar, Curricula, Business and Notary',
        'A guided, step-by-step path through each discipline',
        'Podcast, video lesson and mind map for nearly nine topics in ten',
        'Tests with feedback that explains the correct answer',
      ],
    },
  },
  precedentia: {
    name: 'Precedentia',
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Web',
    description: {
      ro: 'Precedentia este o platformă de căutare în jurisprudență: hotărârile Curții Supreme de Justiție și ale Curții Constituționale din Republica Moldova și ale CtEDO, cu deciziile ÎCCJ (România) la cerere, căutare după cuvinte-cheie, căutare semantică și asistent juridic AI.',
      en: 'Precedentia is a case-law search platform: decisions of Moldova’s Supreme Court of Justice and Constitutional Court and of the ECtHR, with Romania’s High Court (ÎCCJ) on request, keyword search, semantic search and an AI legal assistant.',
    },
    inLanguage: 'page',
    featureList: {
      ro: [
        'Peste 475.000 de hotărâri indexate',
        'Patru instanțe: Curtea Supremă de Justiție, Curtea Constituțională, CtEDO și, la cerere, ÎCCJ (România)',
        'Căutare după cuvinte-cheie',
        'Căutare semantică, în propriile cuvinte',
        'Asistent juridic AI care răspunde cu citate din hotărâri',
      ],
      en: [
        'Over 475,000 indexed decisions',
        'Four courts: Moldova’s Supreme Court of Justice and Constitutional Court, the ECtHR and, on request, Romania’s High Court (ÎCCJ)',
        'Keyword search',
        'Semantic search, in your own words',
        'An AI legal assistant that answers with quotes from decisions',
      ],
    },
    sameAs: ['https://precedentia.md/'],
  },
}

export function softwareApplicationJsonLd(id: SoftwareAppId, lang: Lang) {
  const src = softwareApplicationSource[id]
  const url = siteUrl(lang, id)
  return {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    '@id': `${url}#software`,
    name: src.name,
    applicationCategory: src.applicationCategory,
    operatingSystem: src.operatingSystem,
    description: src.description[lang],
    url,
    inLanguage: src.inLanguage === 'page' ? lang : src.inLanguage,
    featureList: src.featureList[lang],
    ...(src.sameAs ? { sameAs: src.sameAs } : {}),
    provider: { '@id': ORG_ID },
    publisher: orgRef(),
  }
}

type PersonId = 'mircea-ursu' | 'nichita-griu' | 'diana-tatar'

const personSource: Record<
  PersonId,
  {
    name: string
    givenName: string
    familyName: string
    jobTitle: Record<Lang, string>
    image: string
    email?: string
    sameAs?: string[]
    address?: boolean
  }
> = {
  'mircea-ursu': {
    name: 'Mircea Ursu',
    givenName: 'Mircea',
    familyName: 'Ursu',
    jobTitle: { ro: 'Co-fondator și CEO', en: 'Co-Founder & CEO' },
    image: `${SITE_ORIGIN}/team/mirceaursu.webp`,
    sameAs: [
      'https://www.linkedin.com/in/mirceaursu/',
      'https://t.me/observance_of_legality',
      'https://www.facebook.com/mircea.ursu.520',
    ],
    address: true,
  },
  'nichita-griu': {
    name: 'Nichita Griu',
    givenName: 'Nichita',
    familyName: 'Griu',
    jobTitle: { ro: 'Co-fondator și CTO', en: 'Co-Founder & CTO' },
    image: `${SITE_ORIGIN}/team/nikitagriu.webp`,
    email: 'nichitagriu@applexium.com',
  },
  'diana-tatar': {
    name: 'Diana Tatar',
    givenName: 'Diana',
    familyName: 'Tatar',
    jobTitle: { ro: 'Chief Marketing Officer', en: 'Chief Marketing Officer' },
    image: `${SITE_ORIGIN}/team/dianatatar.webp`,
    email: 'designerdianatatar30@gmail.com',
  },
}

const breadcrumbLabel: Record<Lang, { home: string; team: string; projects: string }> = {
  ro: { home: 'Acasă', team: 'Echipă', projects: 'Proiecte' },
  en: { home: 'Home', team: 'Team', projects: 'Projects' },
}

export function personJsonLd(id: PersonId, lang: Lang) {
  const src = personSource[id]
  const url = siteUrl(lang, id)
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Person',
        '@id': personId(id),
        name: src.name,
        givenName: src.givenName,
        familyName: src.familyName,
        jobTitle: src.jobTitle[lang],
        image: src.image,
        url,
        ...(src.email ? { email: src.email } : {}),
        worksFor: { ...orgRef(), legalName: 'SCALELAW SOLUTIONS SRL' },
        ...(src.address
          ? { address: { '@type': 'PostalAddress', addressLocality: 'Chișinău', addressCountry: 'MD' } }
          : {}),
        ...(src.sameAs ? { sameAs: src.sameAs } : {}),
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${url}#breadcrumb`,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: breadcrumbLabel[lang].home, item: siteUrl(lang, '') },
          { '@type': 'ListItem', position: 2, name: breadcrumbLabel[lang].team, item: siteUrl(lang, 'team') },
          { '@type': 'ListItem', position: 3, name: src.name, item: url },
        ],
      },
    ],
  }
}

/** A page's `<title>` without the " | Applexium" site suffix. */
function pageName(id: string, lang: Lang): string {
  return pageMeta[id][lang].title.replace(/ \| Applexium$/, '')
}

/**
 * Team listing page, a flat `AboutPage`. Until 2026-11 `name`/`description`
 * were the RO legacy text on both languages; the audit's `geo-schema-drift`
 * flagged /en/team for describing itself in a language the page isn't in.
 * `name` is now the page's own visible heading, `description` its meta
 * description, both in the page's language.
 */
export function aboutPageJsonLd(lang: Lang) {
  const url = siteUrl(lang, 'team')
  return {
    '@context': 'https://schema.org',
    '@type': 'AboutPage',
    '@id': url,
    url,
    name: t(lang, 'team.title'),
    description: pageMeta.team[lang].description,
    inLanguage: lang,
    about: { '@id': ORG_ID },
    publisher: orgRef(),
  }
}

/**
 * Projects (portfolio) listing page, a flat `CollectionPage` whose
 * name/description come from the page's own meta, so the two can never
 * disagree.
 */
export function collectionPageJsonLd(lang: Lang) {
  const url = siteUrl(lang, 'projects')
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    '@id': `${url}#collectionpage`,
    url,
    name: pageName('projects', lang),
    description: pageMeta.projects[lang].description,
    inLanguage: lang,
    publisher: orgRef(),
  }
}

/**
 * Plain `WebPage` for pages whose structured data has nothing more specific
 * to say (trust page, 404): name/description come from the page's own
 * meta, so the two can never disagree.
 */
export function webPageJsonLd(id: string, lang: Lang) {
  const slug = pages.find((p) => p.id === id)!.slug
  const url = siteUrl(lang, slug)
  return {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    '@id': `${url}#webpage`,
    url,
    name: pageName(id, lang),
    description: pageMeta[id][lang].description,
    inLanguage: lang,
    publisher: orgRef(),
  }
}

/**
 * A case study is a `WebPage` about the client organisation it describes.
 * `name` is the study's visible `<h1>`, not the SEO title ("Studiu de caz:
 * …"), which appears nowhere on the page.
 */
export function caseStudyJsonLd(key: CaseKey, lang: Lang) {
  const study = caseByKey(key)!
  const base = webPageJsonLd(`case-${key}`, lang)
  return {
    ...base,
    name: t(lang, `cases.${key}.title`),
    datePublished: study.published,
    about: {
      '@type': 'Organization',
      '@id': `${base.url}#client`,
      name: t(lang, `cases.${key}.client`),
      url: study.href,
    },
  }
}

/**
 * Contact page. `name` is the page's visible heading and `description` its
 * meta description, in the page's language (the legacy RO-only text read as
 * schema drift on both /contacts and /en/contacts). The Organization node is
 * the same entity as `organizationJsonLd`'s, under the same `@id`.
 */
export function contactPageJsonLd(lang: Lang) {
  const url = siteUrl(lang, 'contacts')
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'ContactPage',
        '@id': `${url}#contactpage`,
        url,
        name: t(lang, 'contacts.title'),
        description: pageMeta.contacts[lang].description,
        inLanguage: lang,
        isPartOf: { '@id': WEBSITE_ID },
        about: { '@id': ORG_ID },
      },
      {
        '@type': 'Organization',
        '@id': ORG_ID,
        name: 'Applexium',
        legalName: 'SCALELAW SOLUTIONS SRL',
        url: `${SITE_ORIGIN}/`,
        logo: `${SITE_ORIGIN}/favicon-512x512.png`,
        image: `${SITE_ORIGIN}/og-image.png`,
        email: 'info@applexium.com',
        telephone: '+373 78 76 87 65',
        address: REGISTERED_OFFICE,
        location: OFFICE,
        contactPoint: CONTACT_POINT,
        areaServed: ['MD', 'EU'],
        knowsLanguage: ['ro', 'en', 'ru'],
      },
    ],
  }
}

export type LegalId =
  | 'accessibility'
  | 'ai-ethics'
  | 'cookie-policy'
  | 'esg'
  | 'privacy-policy'
  | 'terms-and-conditions'

/**
 * The six legal pages, each a flat `WebPage`. `name`/`description` come from
 * `pageMeta` in the page's own language (they used to be the RO text on
 * both versions, which reads as schema drift on the EN pages).
 */
export function legalPageJsonLd(id: LegalId, lang: Lang) {
  const url = siteUrl(lang, id)
  return {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    '@id': `${url}#webpage`,
    name: pageName(id, lang),
    description: pageMeta[id][lang].description,
    url,
    inLanguage: lang,
    publisher: orgRef(),
  }
}

/**
 * Home → (Projects →) page trail for every page that doesn't build its own
 * (profiles do, inside `personJsonLd`). `Seo` appends it automatically; home
 * and 404 get none.
 */
export function breadcrumbJsonLd(id: string, lang: Lang) {
  const slug = pages.find((p) => p.id === id)!.slug
  const url = siteUrl(lang, slug)
  const trail: { name: string; item: string }[] = [{ name: breadcrumbLabel[lang].home, item: siteUrl(lang, '') }]
  if (id.startsWith('case-')) trail.push({ name: breadcrumbLabel[lang].projects, item: siteUrl(lang, 'projects') })
  trail.push({ name: pageName(id, lang), item: url })
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    '@id': `${url}#breadcrumb`,
    itemListElement: trail.map((step, i) => ({ '@type': 'ListItem', position: i + 1, ...step })),
  }
}
