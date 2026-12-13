import { Link } from 'react-router-dom'
import { ArrowSwap, Pill } from '../components/Pill'
import { RevealText } from '../components/RevealText'
import { Seo } from '../components/Seo'
import { Title } from '../components/Title'
import { type Lang, localePath, t, useLang } from '../i18n'
import { usePointerVars } from '../motion/usePointerVars'
import { type CaseKey, caseByKey, caseSlug } from '../site/cases'
import { collectionPageJsonLd } from '../site/jsonld'
import { Outro } from './cases/Outro'
import { domainOf, SITE_SKY, type SiteKey, SiteWindow, siteShots } from './cases/SiteWindow'
import './projects.css'

/**
 * The delivered work, in walking order. `key` indexes both the copy
 * (`projects.cases.<key>.*`) and the captures (`public/media/manifest.json`
 * through `siteShots`). A project that has a case study (site/cases.ts)
 * leads to it and takes its link from there; the others carry their own.
 *
 * The order opens on a full platform and keeps the three Emmi case studies
 * apart, so the page does not read as one product's client list.
 */
const PROJECTS: { key: SiteKey; href?: string }[] = [
  { key: 'eurobridge' },
  { key: 'dareEu', href: 'https://dare-eu.net/' },
  { key: 'cmda' },
  { key: 'enverde', href: 'https://enverde.md/' },
  { key: 'inj' },
  { key: 'energiq', href: 'https://energiq.md/ro/' },
  { key: 'penitaDreptului', href: 'https://penitadreptului.md/' },
  { key: 'startItPlanet', href: 'https://startitplanet.com/#ro' },
]

/**
 * One project: its real site in an arched window and, beside it, the name,
 * one factual line, the sector and the links. The text comes first in the
 * document (heading, then links); the window is a second, pointer-only way
 * to the same place, kept out of the tab order.
 */
function Bay({ item, lang, first }: { item: (typeof PROJECTS)[number]; lang: Lang; first: boolean }) {
  const study = caseByKey(item.key)
  const href = study?.href ?? item.href!
  const casePath = study ? localePath(lang, caseSlug(item.key as CaseKey)) : null
  const { desktop, phone } = siteShots(item.key, lang)
  const k = `projects.cases.${item.key}`
  const titleId = `proiect-${item.key}`
  const view = <SiteWindow desktop={desktop[0]} phone={phone} lang={lang} sky={SITE_SKY[item.key]} eager={first} />

  return (
    <li className="bay">
      <RevealText className="bay__text" stagger={0.08}>
        <h2 className="bay__name" id={titleId}>
          {t(lang, `${k}.name`)}
        </h2>
        <p className="bay__line">{t(lang, `${k}.text`)}</p>
        <p className="bay__tag label label--quiet">{t(lang, `${k}.tag`)}</p>
        <div className="bay__links">
          {casePath ? (
            <Pill tone="line" href={casePath}>
              {t(lang, 'projects.caseLink')}
              <span className="sr-only">: {t(lang, `${k}.name`)}</span>
            </Pill>
          ) : null}
          <a className="textlink" href={href} target="_blank" rel="noopener noreferrer">
            {domainOf(href)}
            <span className="sr-only">, {t(lang, 'projects.newTab')}</span>
            <ArrowSwap />
          </a>
        </div>
      </RevealText>

      {casePath ? (
        <Link className="bay__window" to={casePath} tabIndex={-1} data-cursor={t(lang, 'projects.caseLink')}>
          {view}
        </Link>
      ) : (
        <a
          className="bay__window"
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          tabIndex={-1}
          data-cursor={t(lang, 'projects.cursorSite')}
        >
          {view}
        </a>
      )}
    </li>
  )
}

/**
 * /projects: a wall of arched windows you walk past, each one open on a
 * client's real site. It is a plain ordered list throughout: with script
 * off, under reduced motion and on a keyboard every project is a heading, a
 * line and its links, in order; motion only adds the depth between wall,
 * capture and phone as each window passes.
 *
 * The first window stands beside the page title, so the first viewport is
 * already the gallery.
 */
export default function Projects() {
  const lang = useLang()
  const walk = usePointerVars<HTMLOListElement>()

  return (
    <>
      <Seo page="projects" lang={lang} jsonLd={[collectionPageJsonLd(lang)]} />

      <header className="pj-head wrap">
        <Title as="h1" className="pj-head__title" text={t(lang, 'projects.title')} mode="chars" />
        <p className="lead pj-head__intro">{t(lang, 'projects.intro')}</p>
      </header>

      <ol className="walk wrap" ref={walk}>
        {PROJECTS.map((item, i) => (
          <Bay key={item.key} item={item} lang={lang} first={i === 0} />
        ))}
      </ol>

      <Outro
        id="proiecte-final"
        title={t(lang, 'projects.outro.title')}
        text={t(lang, 'projects.outro.text')}
        button={t(lang, 'projects.outro.button')}
        href={localePath(lang, 'contacts')}
      />
    </>
  )
}
