/**
 * Every word the concepts show comes from the live site's Romanian dictionary
 * and its fact modules — nothing is invented here. A concept that needs a
 * string this file does not export should add it here from ro.json, not type
 * a new one inline.
 */
import ro from '../../src/i18n/ro.json'
import { CASES } from '../../src/site/cases'
import { CLIENTS } from '../../src/site/clients'
import { LEGAL_ENTITY } from '../../src/site/company'

const h = ro.home

export const NAV = [
  { label: ro.nav.services, href: '#servicii' },
  { label: ro.nav.products, href: '#produse' },
  { label: ro.nav.portfolio, href: '#portofoliu' },
  { label: ro.nav.team, href: 'https://applexium.com/team' },
  { label: ro.nav.contact, href: '#contact' },
]

export const HERO = {
  lines: [h.hero.line1, h.hero.line2, h.hero.line3],
  sub: h.hero.sub,
  primary: h.hero.primary,
  ghost: h.hero.ghost,
  scroll: h.hero.scroll,
  trusted: h.hero.trusted,
}

export const MANIFESTO = h.manifesto.text

export type ProductKey = 'emmi' | 'legalia' | 'precedentia'

export const PRODUCTS: {
  key: ProductKey
  name: string
  label: string
  facts: string[]
  href: string
}[] = (['emmi', 'legalia', 'precedentia'] as const).map((key) => ({
  key,
  name: h.products[key].name,
  label: h.products[key].label,
  facts: [h.products[key].fact1, h.products[key].fact2, h.products[key].fact3],
  href: `https://applexium.com/${key}`,
}))

export const PRODUCTS_LABEL = ro.nav.products
export const PRODUCT_CTA = h.products.cta

/** Emmi's five channels, as named in home.products.emmi.fact1. */
export const CHANNELS = ['Telefon', 'Site', 'Instagram', 'WhatsApp', 'Telegram']

export const SERVICES_TITLE = h.services.title
export const SERVICES = (['web', 'ai', 'saas', 'compliance', 'integrations', 'advisory'] as const).map(
  (key) => ({ key, title: h.services[key].title, text: h.services[key].text }),
)

export const PORTFOLIO = {
  title: h.portfolio.title,
  clients: h.portfolio.clients,
  all: h.portfolio.all,
  caseCta: h.portfolio.caseCta,
}

export const CLIENT_LOGOS = CLIENTS

export const CASE_STUDIES = CASES.map((c) => {
  const copy = ro.cases[c.key]
  return {
    key: c.key,
    year: c.year,
    logo: c.logo,
    logoSize: c.logoSize,
    initials: c.initials,
    client: copy.client,
    sector: copy.sector,
    title: copy.title,
    summary: copy.summary,
    href: `https://applexium.com/proiecte/${c.key}`,
  }
})

/** Same four figures the live home page counts up to (Home.tsx). */
export const STATS_TITLE = h.stats.title
export const STATS = [
  { value: 3, suffix: '', display: '3', label: h.stats.products.label },
  { value: 7, suffix: h.stats.platforms.suffix, display: `7${h.stats.platforms.suffix}`, label: h.stats.platforms.label },
  { value: 275, suffix: h.stats.decisions.suffix, display: `275${h.stats.decisions.suffix}`, label: h.stats.decisions.label },
  { value: 11, suffix: h.stats.questions.suffix, display: `11${h.stats.questions.suffix}`, label: h.stats.questions.label },
]

export const FAQ_TITLE = h.faq.title
export const FAQ = h.faq.items

export const FINAL = h.final

export const FOOTER = {
  rights: ro.footer.rights,
  company: ro.footer.company,
  legalHeading: ro.footer.legal.heading,
  legal: [
    ro.footer.legal.trust,
    ro.footer.legal.terms,
    ro.footer.legal.privacy,
    ro.footer.legal.cookies,
    ro.footer.legal.aiEthics,
    ro.footer.legal.accessibility,
    ro.footer.legal.esg,
  ],
  operatedBy: ro.footer.operatedBy,
  entity: LEGAL_ENTITY,
}

export const CONTACT_HREF = 'https://applexium.com/contacts'
