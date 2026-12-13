import { Link } from 'react-router-dom'
import { ArrowSwap } from '../../components/Pill'
import { RevealText } from '../../components/RevealText'
import { Seo } from '../../components/Seo'
import { Title } from '../../components/Title'
import { type Lang, localePath, t, useLang } from '../../i18n'
import { usePointerVars } from '../../motion/usePointerVars'
import { type CaseKey, CASES, caseByKey, caseSlug } from '../../site/cases'
import { caseStudyJsonLd } from '../../site/jsonld'
import type { MediaItem } from '../../site/media'
import { Outro } from './Outro'
import { capturedIn, domainOf, SITE_SKY, SiteWindow, siteShots } from './SiteWindow'
import '../cases.css'

/** "2026-09-04" -> "4 septembrie 2026" / "4 September 2026". Fixed to UTC
 * so the pre-rendered text and the hydrated text cannot disagree. */
function formatDate(iso: string, lang: Lang): string {
  return new Intl.DateTimeFormat(lang === 'ro' ? 'ro-RO' : 'en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${iso}T00:00:00Z`))
}

/** A dictionary list (`cases.inj.built.0`, `.1`, …) as an array. */
function lines(lang: Lang, key: string): string[] {
  const out: string[] = []
  for (let i = 0; i < 12; i++) {
    try {
      out.push(t(lang, `${key}.${i}`))
    } catch {
      break
    }
  }
  return out
}

/** A `Shot`'s window is up to 54rem wide and its plate 78% of that (86% on
 * a phone, where the window is the page wide). */
const SHOT_SIZES = { desktop: '(max-width: 860px) 80vw, 42rem', phone: '0px' }

/** A further capture of the client's site, between two parts of the story:
 * the same window, with the date the capture was taken underneath. */
function Shot({ item, id, lang, href, side }: { item: MediaItem; id: CaseKey; lang: Lang; href: string; side: 'left' | 'right' }) {
  const when = capturedIn(item, lang)
  return (
    <figure className={`cs-shot cs-shot--${side} wrap`}>
      <SiteWindow className="cs-shot__window" desktop={item} lang={lang} sky={SITE_SKY[id]} sizes={SHOT_SIZES} />
      <figcaption className="label label--quiet">
        {domainOf(href)}
        {when ? `. ${t(lang, 'cases.common.captured')} ${when}.` : ''}
      </figcaption>
    </figure>
  )
}

/**
 * One shared shell for the three case studies, parameterised by `id` the
 * same way `LegalPage` is: routes.tsx wraps it in a closure per case so
 * each route stays a single lazy import.
 *
 * The page opens on the client's real site in a large arched window, with
 * the study's title beside it as a plain statement; then the facts row
 * (client, sector, year, site), and the story in three parts (context, what
 * was built, how it works) with further captures of the site between them.
 *
 * Sections whose content nobody has supplied yet (results, testimonial) are
 * simply not rendered: see src/site/cases.ts for why they start empty.
 */
export function CasePage({ id }: { id: CaseKey }) {
  const lang = useLang()
  const study = caseByKey(id)
  if (!study) throw new Error(`Unknown case study "${id}"`)
  const k = `cases.${id}`
  const { desktop, phone } = siteShots(id, lang)
  const [front, ...more] = desktop
  const next = CASES[(CASES.indexOf(study) + 1) % CASES.length]
  const hero = usePointerVars<HTMLElement>()

  return (
    <>
      <Seo page={`case-${id}`} lang={lang} jsonLd={[caseStudyJsonLd(id, lang)]} />

      <section className="cs-hero wrap" ref={hero}>
        <div className="cs-hero__text">
          <p className="cs-hero__trail label">
            <Link className="textlink" to={localePath(lang, 'projects')}>
              {t(lang, 'cases.common.back')}
            </Link>
            <span className="label--quiet">{t(lang, 'cases.common.label')}</span>
          </p>
          <Title as="h1" className="cs-hero__title" text={t(lang, `${k}.title`)} mode="rise" />
          <p className="lead cs-hero__summary">{t(lang, `${k}.summary`)}</p>
        </div>
        <SiteWindow
          className="cs-hero__window"
          desktop={front}
          phone={phone}
          lang={lang}
          sky={SITE_SKY[id]}
          eager
        />
      </section>

      <div className="wrap">
        <RevealText as="ul" className="cs-facts" stagger={0.09}>
          <li>
            <span className="label label--quiet">{t(lang, 'cases.common.client')}</span>
            <span>{t(lang, `${k}.client`)}</span>
          </li>
          <li>
            <span className="label label--quiet">{t(lang, 'cases.common.sector')}</span>
            <span>{t(lang, `${k}.sector`)}</span>
          </li>
          <li>
            <span className="label label--quiet">{t(lang, 'cases.common.year')}</span>
            <span>{study.year}</span>
          </li>
          <li>
            <span className="label label--quiet">{t(lang, 'cases.common.visit')}</span>
            <a className="textlink" href={study.href} target="_blank" rel="noopener noreferrer">
              {domainOf(study.href)}
              <span className="sr-only">, {t(lang, 'projects.newTab')}</span>
              <ArrowSwap />
            </a>
          </li>
        </RevealText>
      </div>

      <section className="cs-part wrap" aria-labelledby="cs-context">
        <Title id="cs-context" className="h3 cs-part__title" text={t(lang, 'cases.common.context')} mode="slide" />
        <RevealText className="cs-part__body">
          <p className="cs-context">{t(lang, `${k}.context`)}</p>
        </RevealText>
      </section>

      {more[0] ? <Shot item={more[0]} id={id} lang={lang} href={study.href} side="right" /> : null}

      <section className="cs-part wrap" aria-labelledby="cs-built">
        <Title id="cs-built" className="h3 cs-part__title" text={t(lang, 'cases.common.built')} mode="slide" />
        <RevealText as="ul" className="cs-part__body cs-list rows" stagger={0.08}>
          {lines(lang, `${k}.built`).map((line, i) => (
            <li key={i}>{line}</li>
          ))}
        </RevealText>
      </section>

      {more[1] ? <Shot item={more[1]} id={id} lang={lang} href={study.href} side="left" /> : null}

      <section className="cs-part wrap" aria-labelledby="cs-how">
        <Title id="cs-how" className="h3 cs-part__title" text={t(lang, 'cases.common.how')} mode="slide" />
        <RevealText as="ul" className="cs-part__body cs-list rows" stagger={0.08}>
          {lines(lang, `${k}.how`).map((line, i) => (
            <li key={i}>{line}</li>
          ))}
        </RevealText>
      </section>

      {study.metrics.length > 0 && (
        <section className="cs-part wrap" aria-labelledby="cs-results">
          <Title id="cs-results" className="h3 cs-part__title" text={t(lang, 'cases.common.results')} mode="slide" />
          <RevealText as="ul" className="cs-part__body cs-metrics" stagger={0.1}>
            {study.metrics.map((m) => (
              <li key={m.label}>
                <span className="cs-metrics__value display-serif">{m.value}</span>
                <span className="cs-metrics__label">{t(lang, m.label)}</span>
              </li>
            ))}
          </RevealText>
        </section>
      )}

      {study.testimonial && (
        <section className="cs-part wrap" aria-labelledby="cs-quote">
          <Title id="cs-quote" className="h3 cs-part__title" text={t(lang, 'cases.common.quote')} mode="slide" />
          <RevealText className="cs-part__body">
            <blockquote className="cs-quote">
              <p>“{t(lang, study.testimonial.quote)}”</p>
              <footer>
                <b>{study.testimonial.author}</b>
                <span>{study.testimonial.role}</span>
              </footer>
            </blockquote>
          </RevealText>
        </section>
      )}

      <div className="cs-end wrap">
        <p className="label label--quiet">
          {t(lang, 'cases.common.published')}{' '}
          <time dateTime={study.published}>{formatDate(study.published, lang)}</time>
        </p>
        <Link
          className="cs-next"
          to={localePath(lang, caseSlug(next.key))}
          data-cursor={t(lang, 'projects.caseLink')}
        >
          <span className="label label--quiet">{t(lang, 'cases.common.next')}</span>
          <span className="cs-next__name">
            {t(lang, `cases.${next.key}.client`)} <ArrowSwap />
          </span>
        </Link>
      </div>

      <Outro
        id="cs-final"
        title={t(lang, 'cases.common.ctaTitle')}
        text={t(lang, 'cases.common.ctaText')}
        button={t(lang, 'cases.common.ctaButton')}
        href={localePath(lang, 'contacts')}
      />
    </>
  )
}
