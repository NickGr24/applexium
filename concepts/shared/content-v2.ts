/**
 * Content, second pass (2026-12-12) — for the three Atrium forks.
 *
 * The owner's brief: the first pass read as if the conversational agent were
 * the only thing the company makes. This pass leads with the company — a
 * team that builds digital products and carries their legal side — and gives
 * the three own products equal weight, in an order that does not put Emmi
 * first.
 *
 * DRAFT COPY, pending the owner's sign-off. What is new here is wording and
 * order only: every fact, figure, product capability, client and service still
 * comes from src/i18n/ro.json and src/site/*. Strings marked NEW are rewritten
 * sentences; everything else is read from the dictionary. Nothing here may add
 * a number, a client, a capability or a quote the dictionary does not have.
 */
import ro from '../../src/i18n/ro.json'
import { CLIENTS } from '../../src/site/clients'
import { LEGAL_ENTITY } from '../../src/site/company'

const h = ro.home
const SITE = 'https://applexium.com'

export const NAV = [
  { label: ro.nav.products, href: '#produse' },
  { label: ro.nav.services, href: '#servicii' },
  { label: ro.nav.portfolio, href: '#portofoliu' },
  { label: ro.nav.team, href: `${SITE}/team` },
  { label: ro.nav.contact, href: '#contact' },
]

export const NAV_LABELS = {
  primary: ro.nav.primary,
  menuOpen: ro.nav.menuOpen,
  menuClose: ro.nav.menuClose,
  skip: ro.nav.skip,
}

/* ------------------------------------------------------------------ hero */

/**
 * Three headline angles, one per fork, so the owner can judge the positioning
 * as well as the picture. Each is three lines; `sans` says how many leading
 * words of a line stay in the grotesk (99 = the whole line), the rest of the
 * line is set in the italic serif. All NEW.
 */
export type HeroVariant = { lines: string[]; sans: number[] }

export const HERO_VARIANTS: Record<'makers' | 'included' | 'dayOne', HeroVariant> = {
  /** "Digital products, built by engineers and by lawyers." */
  makers: {
    lines: ['Produse digitale,', 'construite de ingineri', 'și de juriști.'],
    sans: [99, 99, 0],
  },
  /** "Technology for institutions and businesses. Legal side included." */
  included: {
    lines: ['Tehnologie pentru instituții', 'și afaceri.', 'Cu partea juridică inclusă.'],
    sans: [99, 99, 0],
  },
  /** "From idea to launched product — compliant from day one." */
  dayOne: {
    lines: ['De la idee', 'la produs lansat —', 'conform din prima zi.'],
    sans: [99, 99, 0],
  },
}

export const HERO = {
  /** City line above the headline, from the legal entity's address. */
  kicker: `Applexium · ${LEGAL_ENTITY.address.split(', ').slice(1).join(', ')}`,
  /** NEW — the dictionary's sub, reordered so it opens on the company. */
  sub: 'Applexium este o companie IT din Chișinău. Construim platforme web și mobile, agenți AI și produse SaaS pentru instituții publice și companii — împreună cu partea juridică și de reglementare pe care acestea o cer.',
  primary: h.hero.primary,
  /** NEW — "See what we have built". */
  ghost: 'Vezi ce am construit',
  ghostHref: '#portofoliu',
  scroll: h.hero.scroll,
  trusted: h.hero.trusted,
}

/* ------------------------------------------------------------- manifesto */

/**
 * NEW. "We write code and read laws. The same team designs the platform,
 * builds it and keeps it compliant — from the architecture stage to the
 * maintenance after launch." Grounded in home.faq (compliance is handled from
 * the design stage, not added at the end) and home.services.integrations.
 * `lead` is set in the grotesk, `tail` in the italic serif.
 */
export const MANIFESTO = {
  lead: 'Scriem cod și citim legi.',
  tail: 'Aceeași echipă proiectează platforma, o construiește și o ține conformă — din etapa de arhitectură până la mentenanța de după lansare.',
}

/* ----------------------------------------------------- what the company is */

/** NEW section: the three things Applexium does, before any single product. */
export const PILLARS_TITLE = { lead: 'Trei lucruri,', tail: 'o singură echipă' }
export const PILLARS = [
  {
    key: 'products',
    title: 'Produse proprii',
    text: 'Trei produse construite și întreținute de noi, toate în producție: Legalia, Precedentia și Emmi.',
    href: '#produse',
  },
  {
    key: 'custom',
    title: 'Dezvoltare la comandă',
    text: 'Site-uri, aplicații mobile, platforme SaaS și integrări pentru instituții publice, programe europene și companii.',
    href: '#servicii',
  },
  {
    key: 'legal',
    title: 'Reglementare și conformitate',
    text: 'GDPR, AI Act, DORA și NIS2 — tratate din etapa de arhitectură, nu adăugate la final.',
    href: '#servicii',
  },
]

/* --------------------------------------------------------------- products */

export type ProductKey = 'legalia' | 'precedentia' | 'emmi'

/** Equal weight, and Emmi is not the opener. `line` is NEW (one sentence per
 * product, condensed from each product page's hero); `label` and `facts` are
 * the dictionary's. */
const PRODUCT_LINES: Record<ProductKey, string> = {
  legalia: 'Aplicația în care dreptul se învață pe subiecte, cu lecții video, podcasturi și teste care explică de ce.',
  precedentia: 'Hotărârile instanțelor din Moldova și România într-un singur loc, cu căutare în propriile tale cuvinte.',
  emmi: 'Un agent AI care răspunde clienților tăi la telefon, pe site și în mesagerie — numai din documentele tale.',
}

export const PRODUCTS_TITLE = { lead: 'Produsele', tail: 'noastre' }
export const PRODUCT_CTA = h.products.cta

export const PRODUCTS: {
  key: ProductKey
  name: string
  label: string
  line: string
  facts: string[]
  href: string
}[] = (['legalia', 'precedentia', 'emmi'] as const).map((key) => ({
  key,
  name: h.products[key].name,
  label: h.products[key].label,
  line: PRODUCT_LINES[key],
  facts: [h.products[key].fact1, h.products[key].fact2, h.products[key].fact3],
  href: `${SITE}/${key}`,
}))

/** Real product media under /public, for the scenes inside the windows. Only
 * Legalia has screen captures; do not fake screens for the other two. */
export const LEGALIA_MEDIA = {
  video: '/legalia-app/demo.mp4',
  poster: '/legalia-app/demo-poster.jpg',
  /** 588px-wide phone captures (portrait). */
  screens: [
    '/legalia-app/programs.jpg',
    '/legalia-app/quiz-question.jpg',
    '/legalia-app/video-lesson.jpg',
    '/legalia-app/progress.jpg',
    '/legalia-app/leaderboard.jpg',
  ],
}

/** Emmi's five channels, as named in home.products.emmi.fact1. */
export const CHANNELS = ['Telefon', 'Site', 'Instagram', 'WhatsApp', 'Telegram']

/* --------------------------------------------------------------- services */

/** NEW title: "What we build to order". Rows are the dictionary's. */
export const SERVICES_TITLE = { lead: 'Ce construim', tail: 'la comandă' }
export const SERVICES = (['web', 'ai', 'saas', 'compliance', 'integrations', 'advisory'] as const).map(
  (key) => ({ key, title: h.services[key].title, text: h.services[key].text }),
)

/* ---------------------------------------------------------------- process */

/**
 * NEW section, "From concept to launch" (the phrase is home.services.advisory's).
 * Four steps, each restating something the services copy already promises —
 * compliance decided at the architecture stage, one team for web/mobile/AI,
 * support after launch. No timelines, prices or guarantees.
 */
export const PROCESS_TITLE = { lead: 'De la concept', tail: 'la lansare' }
export const PROCESS = [
  { title: 'Înțelegem', text: 'Pornim de la problema ta și de la regulile care i se aplică.' },
  { title: 'Proiectăm', text: 'Arhitectura și conformitatea se decid împreună, din prima etapă.' },
  { title: 'Construim', text: 'Web, mobil, AI și integrări — în aceeași echipă.' },
  { title: 'Lansăm și rămânem', text: 'Suport tehnic și mentenanță continuă după lansare.' },
]

/* -------------------------------------------------------------- portfolio */

/**
 * The delivered platforms from /projects (projects.cases.*), instead of the
 * three Emmi case studies the first pass led with. `logo` is the marquee
 * variant from src/site/clients.ts (small, sized, already optimised).
 */
const logoOf = (name: string) => CLIENTS.find((c) => c.name === name)

const PROJECT_ROWS = [
  { key: 'dareEu', client: 'DARE-EU' },
  { key: 'eurobridge', client: 'EUROBRIDGE UA MD' },
  { key: 'cmda', client: 'CMDA' },
  { key: 'energiq', client: 'EnergiQ' },
  { key: 'penitaDreptului', client: 'Penița Dreptului' },
  { key: 'startItPlanet', client: 'StartIT Planet' },
  { key: 'enverde', client: 'Enverde' },
] as const

export const PORTFOLIO = {
  /** NEW title: "Delivered projects". */
  title: { lead: 'Proiecte', tail: 'livrate' },
  clients: h.portfolio.clients,
  all: h.portfolio.all,
  allHref: `${SITE}/projects`,
  casesLabel: ro.projects.casesLabel,
  casesHref: `${SITE}/projects`,
}

export const PROJECTS = PROJECT_ROWS.map(({ key, client }) => {
  const copy = ro.projects.cases[key]
  const logo = logoOf(client)
  return {
    key,
    name: copy.name,
    text: copy.text,
    tag: copy.tag,
    logo: logo ? { src: logo.src, w: logo.srcW, h: logo.srcH, plate: logo.plate, tall: logo.tall } : null,
  }
})

/** All client marks (INJ included), for a logo row. */
export const CLIENT_LOGOS = CLIENTS

/* ------------------------------------------------------------------ stats */

export const STATS_TITLE = { lead: 'Munca noastră,', tail: 'în cifre' }
export const STATS = [
  { value: 3, suffix: '', display: '3', label: h.stats.products.label },
  { value: 7, suffix: h.stats.platforms.suffix, display: `7${h.stats.platforms.suffix}`, label: h.stats.platforms.label },
  { value: 275, suffix: h.stats.decisions.suffix, display: `275${h.stats.decisions.suffix}`, label: h.stats.decisions.label },
  { value: 11, suffix: h.stats.questions.suffix, display: `11${h.stats.questions.suffix}`, label: h.stats.questions.label },
]

/* ------------------------------------------------------------------ trust */

/**
 * NEW on the home page, but the words are the trust page's own (trust.items):
 * the four that apply to everything the company builds, not to Emmi alone.
 */
export const TRUST = {
  title: { lead: 'Unde stau datele', tail: 'și cine le poate atinge' },
  items: (['hosting', 'isolation', 'retention', 'dpa'] as const).map((key) => ({
    key,
    title: ro.trust.items[key].title,
    text: ro.trust.items[key].text,
  })),
  link: ro.footer.legal.trust,
  href: `${SITE}/incredere`,
}

/* -------------------------------------------------------------------- faq */

export const FAQ_TITLE = { lead: 'Ce se întreabă', tail: 'cel mai des' }
export const FAQ = h.faq.items

/* ------------------------------------------------------------------ final */

export const FINAL = {
  /** NEW — "Tell us what you want to build." */
  title: { lead: 'Spune-ne', tail: 'ce vrei să construiești.' },
  text: h.final.text,
  button: h.final.button,
  href: `${SITE}/contacts`,
}

/* ----------------------------------------------------------------- footer */

export const FOOTER = {
  rights: ro.footer.rights,
  company: ro.footer.company,
  productsHeading: ro.nav.products,
  legalHeading: ro.footer.legal.heading,
  legal: [
    { label: ro.footer.legal.trust, href: `${SITE}/incredere` },
    { label: ro.footer.legal.terms, href: `${SITE}/terms-and-conditions` },
    { label: ro.footer.legal.privacy, href: `${SITE}/privacy-policy` },
    { label: ro.footer.legal.cookies, href: `${SITE}/cookie-policy` },
    { label: ro.footer.legal.aiEthics, href: `${SITE}/ai-ethics` },
    { label: ro.footer.legal.accessibility, href: `${SITE}/accessibility` },
    { label: ro.footer.legal.esg, href: `${SITE}/esg` },
  ],
  operatedBy: ro.footer.operatedBy,
  entity: LEGAL_ENTITY,
}

export const CONTACT_HREF = `${SITE}/contacts`
