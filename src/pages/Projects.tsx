import { useRef } from 'react'
import { CaseCard } from '../components/CaseCard'
import { RevealText } from '../components/RevealText'
import { Section } from '../components/Section'
import { Seo } from '../components/Seo'
import { t, useLang, type Lang } from '../i18n'
import { useSpotlightPointer } from '../motion/useSpotlightPointer'
import { CASES as CASE_STUDIES } from '../site/cases'
import { collectionPageJsonLd } from '../site/jsonld'
import './cases.css'
import './projects.css'

/**
 * Real client engagements, ported from `_legacy/index.html`'s
 * `.portfolio-grid` (the site's actual case studies) rather than
 * `_legacy/projects.html`'s own body copy — that page showcases three
 * fictional AI products ("QuantumLeap AI", "NexusFlow Suite", "FusionAuth")
 * that don't exist. Only `projects.html`'s `<title>`/meta and CollectionPage
 * JSON-LD are reused verbatim (via `Seo`/`collectionPageJsonLd`), since those
 * describe the page itself, not the fake products under it.
 *
 * `dareEu`/`eurobridge`/`energiq` mirror the copy already used for Home's 3
 * featured cases (`home.portfolio.*`); the next three complete the same
 * six-card set from the legacy homepage's portfolio grid, and `enverde`
 * (enverde.md, live 2026-09-19) is the first card added since. Jurista has
 * no card and, since 2026-09-19, no chip in Home's client marquee either:
 * it's Mircea Ursu's own business-law practice, not an Applexium delivery
 * (it stays where it belongs, in his profile's `EXPERIENCE` list).
 *
 * `plate` picks the logo's chip colour, same split as Home's `CLIENTS`
 * marquee: Penița Dreptului's mark is white artwork that needs a dark chip
 * to stay legible, unlike the rest.
 *
 * Each card carries the site's spotlight-card hover language (radial
 * gradient tracking the pointer + a border that lights up on hover, see
 * `projects.css`'s `.project-card`) via `useSpotlightPointer` directly,
 * rather than wrapping in `SpotlightCard` itself — that component renders a
 * fixed icon/title/text `<div>`, but a whole project card has to stay an
 * `<a>` (it's the link target) and needs an image + tag pill + CTA arrow
 * `SpotlightCard` has no slots for.
 */
const CASES = [
  { key: 'dareEu', href: 'https://dare-eu.net/', src: '/dare-eu.webp', w: 1483, h: 267, plate: 'light' },
  { key: 'eurobridge', href: 'https://eurobridge-uamd.org/', src: '/eurobridge.webp', w: 768, h: 158, plate: 'light' },
  { key: 'energiq', href: 'https://energiq.md/ro/', src: '/energiq.webp', w: 2425, h: 737, plate: 'light' },
  { key: 'penitaDreptului', href: 'https://penitadreptului.md/', src: '/penitadreptului.webp', w: 442, h: 398, plate: 'dark' },
  { key: 'cmda', href: 'https://cmda.md/', src: '/cmda.webp', w: 500, h: 500, plate: 'light' },
  { key: 'startItPlanet', href: 'https://startitplanet.com/#ro', src: '/startitplanet.webp', w: 799, h: 200, plate: 'light' },
  { key: 'enverde', href: 'https://enverde.md/', src: '/enverde.webp', w: 392, h: 360, plate: 'light' },
] as const

function ProjectCard({ item, lang }: { item: (typeof CASES)[number]; lang: Lang }) {
  const mediaClass =
    item.plate === 'dark' ? 'project-card__media photo-hover project-card__media--dark' : 'project-card__media photo-hover'
  const ref = useRef<HTMLAnchorElement>(null)
  useSpotlightPointer(ref)

  return (
    <a ref={ref} className="project-card" href={item.href} target="_blank" rel="noopener noreferrer">
      <div className={mediaClass}>
        {/* alt="" — the name is already the card's own visible <h3>, right
            below; repeating it here would double the link's accessible
            name (same call as `home.css`'s `.case__media`). */}
        <img src={item.src} alt="" width={item.w} height={item.h} loading="lazy" decoding="async" />
      </div>
      <div className="project-card__body">
        <h3 className="project-card__name">{t(lang, `projects.cases.${item.key}.name`)}</h3>
        <p className="project-card__text">{t(lang, `projects.cases.${item.key}.text`)}</p>
        <span className="project-card__tag mono-label">{t(lang, `projects.cases.${item.key}.tag`)}</span>
      </div>
      <span className="project-card__cta" aria-hidden="true">
        {t(lang, 'projects.viewProject')} →
      </span>
    </a>
  )
}

export default function Projects() {
  const lang = useLang()

  return (
    <>
      <Seo page="projects" lang={lang} jsonLd={[collectionPageJsonLd(lang)]} />

      <Section id="projects" index="01" label={t(lang, 'projects.label')} title={t(lang, 'projects.title')} titleAs="h1">
        <RevealText>
          <p className="projects-intro">{t(lang, 'projects.intro')}</p>
        </RevealText>

        {/* Case studies first (2026-09 audit, item 2) — the pages with
            context, what was built and, once supplied, results — then the
            other delivered platforms as before. This is what put /projects
            back into the sitemap. */}
        <h2 className="projects-subhead mono-label">{t(lang, 'projects.casesLabel')}</h2>
        <div className="case-cards">
          {CASE_STUDIES.map((item) => (
            <CaseCard key={item.key} item={item} lang={lang} />
          ))}
        </div>

        <h2 className="projects-subhead mono-label">{t(lang, 'projects.othersLabel')}</h2>
        <div className="projects-grid">
          {CASES.map(item => (
            <ProjectCard key={item.key} item={item} lang={lang} />
          ))}
        </div>
      </Section>
    </>
  )
}
