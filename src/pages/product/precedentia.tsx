import type { CSSProperties } from 'react'
import { Arch } from '../../components/Arch'
import { Pill } from '../../components/Pill'
import { RevealText } from '../../components/RevealText'
import { Room } from '../../components/Room'
import { Seo } from '../../components/Seo'
import { Title } from '../../components/Title'
import { type Lang, localePath, t, useLang } from '../../i18n'
import { useMedia } from '../../motion/useMedia'
import { useReducedMotion } from '../../motion/useReducedMotion'
import { useScrollVar } from '../../motion/useScrollVar'
import { GalaxyRBBackground } from '../../scenes/GalaxyRBBackground'
import { faqPageJsonLd, softwareApplicationJsonLd } from '../../site/jsonld'
import { FaqRoom, Figures, Niche, Plate, ProductFinal, ProductHero } from './ProductPage'
import { shot } from './shots'
import './precedentia.css'

/** The product itself: a separate deployment, opened in a new tab. */
const APP_URL = 'https://precedentia.md'

/* Dark-theme captures only: they sit on the night wall. Each moment has a
   desktop capture for wide screens and a phone capture for narrow ones; CSS
   shows one of the two, and the hidden one is never fetched (lazy). */
const HOME = { wide: shot('precedentia', 'desktop-dark-home'), phone: shot('precedentia', 'phone-dark-home') }
const STEPS = [
  HOME,
  { wide: shot('precedentia', 'desktop-dark-results'), phone: shot('precedentia', 'phone-dark-results') },
  { wide: shot('precedentia', 'desktop-dark-decision'), phone: shot('precedentia', 'phone-dark-decision') },
]
const COURTS = { wide: shot('precedentia', 'desktop-dark-courts'), phone: shot('precedentia', 'phone-dark-courts') }

/** The wide layout: where the search is told on a sticky stage. */
const WIDE = '(min-width: 861px)'

type Vars = CSSProperties & Record<`--${string}`, number>

/**
 * Search, results, decision — told by the scroll. Settled (server, reduced
 * motion, narrow screens) it is three steps in normal flow, each with its
 * capture. Armed, on a wide screen, the room becomes a tall track with a
 * sticky stage (CSS sticky, never a GSAP pin): the steps hand over in place
 * and each capture rises over the one before it (--p, 0..1 across the track).
 */
function Search({ lang }: { lang: Lang }) {
  const reduced = useReducedMotion()
  const wide = useMedia(WIDE)
  const track = useScrollVar<HTMLDivElement>('--p', { start: 'top top', end: 'bottom bottom' })
  return (
    <section id="cautare" className={`pr-seq${!reduced && wide ? ' is-armed' : ''}`} aria-labelledby="cautare-title">
      <div className="pr-seq__track" ref={track}>
        <div className="pr-seq__stage">
          <div className="wrap pr-seq__in">
            <Title id="cautare-title" text={t(lang, 'precedentia.search.title')} mode="slide" />
            <ol className="pr-seq__steps" style={{ '--n': STEPS.length } as Vars}>
              {STEPS.map((step, i) => (
                <li className="pr-step" key={step.wide.src} style={{ '--i': i } as Vars}>
                  <div className="pr-step__copy">
                    <span className="pr-step__n display-serif" aria-hidden="true">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <h3 className="h3">{t(lang, `precedentia.search.steps.${i}.title`)}</h3>
                    <p>{t(lang, `precedentia.search.steps.${i}.text`)}</p>
                  </div>
                  <Plate item={step.wide} lang={lang} sizes="60vw" className="pr-step__shot pr-wide" />
                  <Niche product="precedentia" item={step.phone} lang={lang} sizes="44vw" className="pr-step__niche pr-narrow" />
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  )
}

/** The AI assistant: two things it does, said large. There is no capture of
 * it (it sits behind a login), so the room shows none. */
function Assistant({ lang }: { lang: Lang }) {
  return (
    <Room
      className="pr-ai"
      variant="field"
      title={t(lang, 'precedentia.assistant.title')}
      mode="fall"
      decor={<Arch className="pr-ai__arch" />}
    >
      <RevealText as="ul" className="pr-ai__list" stagger={0.12}>
        {[0, 1].map((i) => (
          <li key={i}>
            <h3 className="h3">{t(lang, `precedentia.assistant.items.${i}.title`)}</h3>
            <p>{t(lang, `precedentia.assistant.items.${i}.text`)}</p>
          </li>
        ))}
      </RevealText>
    </Room>
  )
}

/** Where the decisions come from, and how many. Figures verified on
 * 2026-12-12: 475,468 indexed in total, 241,906 of them ÎCCJ (Romania),
 * which a search includes only on request. */
function Sources({ lang }: { lang: Lang }) {
  const shotRef = useScrollVar<HTMLDivElement>('--p', { start: 'top 95%', end: 'top 35%' })
  return (
    <Room className="pr-src" title={t(lang, 'precedentia.sources.title')} mode="rise">
      <div className="pr-src__grid">
        <RevealText className="pr-src__copy" stagger={0.1}>
          <p className="lead">{t(lang, 'precedentia.sources.text')}</p>
          <p className="lead">{t(lang, 'precedentia.sources.sync')}</p>
        </RevealText>
        <div className="pr-src__shot" ref={shotRef}>
          <Plate item={COURTS.wide} lang={lang} sizes="52vw" className="pr-wide" />
          <Niche product="precedentia" item={COURTS.phone} lang={lang} sizes="44vw" className="pr-narrow" />
        </div>
      </div>
      <Figures
        items={[
          { value: 3, label: t(lang, 'precedentia.facts.modes.label') },
          { value: 4, label: t(lang, 'precedentia.facts.sources.label') },
          {
            value: 475,
            suffix: t(lang, 'precedentia.facts.decisions.suffix'),
            label: t(lang, 'precedentia.facts.decisions.label'),
          },
        ]}
      />
      <p className="pp-note">{t(lang, 'precedentia.sources.note')}</p>
    </Room>
  )
}

export default function Precedentia() {
  const lang = useLang()
  const open = t(lang, 'precedentia.hero.cta1')

  return (
    <>
      <Seo
        page="precedentia"
        lang={lang}
        jsonLd={[softwareApplicationJsonLd('precedentia', lang), faqPageJsonLd(lang, 'precedentia')]}
      />

      <ProductHero
        className="pr-hero"
        name={t(lang, 'precedentia.hero.name')}
        line={t(lang, 'precedentia.hero.line')}
        sky={<GalaxyRBBackground className="pp-hero__sky" poster={<div className="sky sky--precedentia" />} />}
        actions={
          <>
            <Pill href={APP_URL} target="_blank" rel="noopener noreferrer">
              {open}
            </Pill>
            <a className="textlink" href="#cautare">
              {t(lang, 'precedentia.hero.cta2')}
            </a>
          </>
        }
      >
        <Plate item={HOME.wide} lang={lang} sizes="54vw" className="pr-hero__screen pr-wide" />
        <Plate item={HOME.phone} lang={lang} sizes="64vw" className="pr-hero__screen pr-narrow" />
      </ProductHero>

      <Search lang={lang} />
      <Assistant lang={lang} />
      <Sources lang={lang} />
      <FaqRoom page="precedentia" lang={lang} />

      <ProductFinal
        sky={<GalaxyRBBackground poster={<div className="sky sky--precedentia" />} />}
        title={t(lang, 'precedentia.final.title')}
        text={t(lang, 'precedentia.final.text')}
      >
        <Pill href={APP_URL} target="_blank" rel="noopener noreferrer">
          {open}
        </Pill>
        <Pill href={localePath(lang, 'contacts')} tone="line">
          {t(lang, 'precedentia.final.cta2')}
        </Pill>
      </ProductFinal>
    </>
  )
}
