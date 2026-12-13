import { type CSSProperties, useEffect, useRef, useState } from 'react'
import { Pill } from '../../components/Pill'
import { RevealText } from '../../components/RevealText'
import { Room } from '../../components/Room'
import { Seo } from '../../components/Seo'
import { type Lang, localePath, t, useLang } from '../../i18n'
import { useReducedMotion } from '../../motion/useReducedMotion'
import { useScrollVar } from '../../motion/useScrollVar'
import { IridescenceBackground } from '../../scenes/IridescenceBackground'
import { faqPageJsonLd, softwareApplicationJsonLd } from '../../site/jsonld'
import { mediaAlt, type MediaItem } from '../../site/media'
import { FaqRoom, Figures, Niche, Plate, ProductFinal, ProductHero } from './ProductPage'
import { shot } from './shots'
import './legalia.css'

/** The product's own site and store listings: the page sends visitors to
 * the product first and to a conversation with us second. */
const LEGALIA_URL = 'https://legalia.md/'
const LEGALIA_PLAY_URL = 'https://play.google.com/store/apps/details?id=legalia.md'
const LEGALIA_APPSTORE_URL = 'https://apps.apple.com/md/app/legalia-grile-de-drept/id6815587488'

/* The captures each room stands on. Only screens of the app itself: no
   store-listing images (they carry a device frame and a caption) and no
   `app-home*` (a demo profile name is visible there). The onboarding
   welcome screen is left out as well: its counters are older than the
   figures this page states. */
const HERO = [shot('legalia', 'app-roadmap'), shot('legalia', 'app-quiz-feedback'), shot('legalia', 'app-podcast')]
const PATH = [shot('legalia', 'app-roadmap'), shot('legalia', 'app-podcast'), shot('legalia', 'app-quiz-hint')]
/* Left, centre, right of the fan (the list beside it has its own order). */
const HABIT = [
  shot('legalia', 'app-leaderboard-universities'),
  shot('legalia', 'app-streak'),
  shot('legalia', 'app-result-perfect'),
]
const DEMO = shot('legalia', 'demo')
/* The recording's own first frame is the welcome screen; the still shown
   before it plays is where the recording ends, the finished plan. */
const DEMO_STILL = shot('legalia', 'web-05-onboarding-plan')
/** Seconds: playback starts, and loops back to, the first onboarding step. */
const DEMO_FROM = 1
const EXAMS = shot('legalia', 'web-06-onboarding-exam-choice')

/** Disciplines per programme, in the order of `legalia.programs.items`
 * (verified against the public catalogue on 2026-12-12; they add up to 66). */
const PROGRAMS = [7, 12, 27, 18, 2]

type Vars = CSSProperties & Record<`--${string}`, number>

/** The learning loop, one arch per step: the path, the lesson, the test.
 * Each phone comes up from the floor of its arch as the row arrives (--p;
 * standing without it). On a phone the row is swiped sideways. */
function Path({ lang }: { lang: Lang }) {
  const row = useScrollVar<HTMLOListElement>('--p', { start: 'top 92%', end: 'top 30%' })
  return (
    <Room className="lg-path" title={t(lang, 'legalia.path.title')} mode="rise">
      <ol className="lg-path__row" ref={row}>
        {PATH.map((item, i) => (
          <li className="lg-step" key={item.src} style={{ '--i': i } as Vars}>
            <Niche product="legalia" item={item} lang={lang} sizes="(max-width: 860px) 45vw, 18vw" />
            <h3 className="h3">{t(lang, `legalia.path.items.${i}.title`)}</h3>
            <p>{t(lang, `legalia.path.items.${i}.text`)}</p>
          </li>
        ))}
      </ol>
    </Room>
  )
}

/** What keeps a student coming back: three screens fanned in one wide arch,
 * the three reasons listed beside it. */
function Habit({ lang }: { lang: Lang }) {
  const arch = useScrollVar<HTMLDivElement>('--p', { start: 'top 90%', end: 'top 25%' })
  return (
    <Room className="lg-habit" variant="field" title={t(lang, 'legalia.habit.title')} mode="slide">
      <div className="lg-habit__grid">
        <div ref={arch}>
          <Niche product="legalia" lang={lang} className="lg-habit__arch">
            {HABIT.map((item, i) => (
              <Plate
                key={item.src}
                item={item}
                lang={lang}
                sizes="(max-width: 860px) 28vw, 14vw"
                className={`lg-habit__phone lg-habit__phone--${i}`}
              />
            ))}
          </Niche>
        </div>
        <RevealText as="ul" className="lg-habit__list rows" stagger={0.1}>
          {[0, 1, 2].map((i) => (
            <li key={i}>
              <h3 className="h3">{t(lang, `legalia.habit.items.${i}.title`)}</h3>
              <p>{t(lang, `legalia.habit.items.${i}.text`)}</p>
            </li>
          ))}
        </RevealText>
      </div>
    </Room>
  )
}

/**
 * The screen recording, standing in an arch. It never loads until it is
 * about to play (`preload="none"`, a still as poster), has no sound track
 * and stays muted, and plays by itself only while it is on screen and only
 * when motion is allowed; under reduced motion it is the still until the
 * visitor presses play. The button always pauses and resumes it.
 */
function Recording({ lang }: { lang: Lang }) {
  const reduced = useReducedMotion()
  const video = useRef<HTMLVideoElement>(null)
  const [playing, setPlaying] = useState(false)
  /** The visitor paused it: scrolling back must not start it again. */
  const held = useRef(false)

  useEffect(() => {
    const el = video.current
    if (!el || reduced || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !held.current) void el.play().catch(() => {})
        else el.pause()
      },
      { threshold: 0.45 },
    )
    io.observe(el)
    return () => {
      io.disconnect()
      el.pause()
    }
  }, [reduced])

  const toggle = () => {
    const el = video.current
    if (!el) return
    if (el.paused) {
      held.current = false
      void el.play().catch(() => {})
    } else {
      held.current = true
      el.pause()
    }
  }

  const again = () => {
    const el = video.current
    if (!el) return
    el.currentTime = DEMO_FROM
    void el.play().catch(() => {})
  }

  return (
    <figure className="lg-film__fig">
      <Niche product="legalia" lang={lang} className="lg-film__niche">
        <div className="pp-plate pp-plate--phone pp-niche__phone">
          <div className="pp-plate__frame">
            <video
              ref={video}
              muted
              playsInline
              preload="none"
              poster={DEMO_STILL.src}
              width={DEMO.w}
              height={DEMO.h}
              aria-label={mediaAlt(DEMO as MediaItem, lang)}
              onPlay={() => setPlaying(true)}
              onPause={() => setPlaying(false)}
              onEnded={again}
            >
              <source src={`${DEMO.src}#t=${DEMO_FROM}`} type="video/mp4" />
            </video>
          </div>
        </div>
      </Niche>
      <figcaption className="lg-film__caption">
        <span>{t(lang, 'legalia.film.caption')}</span>
        <button type="button" className="textlink" onClick={toggle}>
          {t(lang, playing ? 'legalia.film.pause' : 'legalia.film.play')}
        </button>
      </figcaption>
    </figure>
  )
}

/** The onboarding, filmed: what the first minute in the app decides. */
function Film({ lang }: { lang: Lang }) {
  return (
    <Room
      id="aplicatia"
      className="lg-film"
      variant="split"
      title={t(lang, 'legalia.film.title')}
      intro={t(lang, 'legalia.film.text')}
      mode="fall"
    >
      <Recording lang={lang} />
    </Room>
  )
}

/** The five programmes. The numeral is the programme's number of
 * disciplines, which its sentence states too. */
function Programs({ lang }: { lang: Lang }) {
  const niche = useScrollVar<HTMLDivElement>('--p', { start: 'top 90%', end: 'top 30%' })
  return (
    <Room className="lg-prog" title={t(lang, 'legalia.programs.title')} mode="chars">
      <div className="lg-prog__grid">
        <RevealText as="ol" className="lg-prog__list rows" stagger={0.08}>
          {PROGRAMS.map((count, i) => (
            <li className="lg-prog__row" key={i}>
              <span className="lg-prog__n display-serif" aria-hidden="true">
                {count}
              </span>
              <h3 className="h3">{t(lang, `legalia.programs.items.${i}.name`)}</h3>
              <p>{t(lang, `legalia.programs.items.${i}.text`)}</p>
            </li>
          ))}
        </RevealText>
        <div className="lg-prog__niche" ref={niche}>
          <Niche product="legalia" item={EXAMS} lang={lang} sizes="(max-width: 860px) 40vw, 16rem" />
        </div>
      </div>
    </Room>
  )
}

/** Rounded-down figures of the public catalogue (verified 2026-12-12: 5
 * programmes, 66 disciplines, 642 topics, 12,035 questions). */
function Facts({ lang }: { lang: Lang }) {
  return (
    <Room className="lg-facts" title={t(lang, 'legalia.facts.title')} mode="depth">
      <Figures
        items={[
          { value: 5, label: t(lang, 'legalia.facts.programs.label') },
          { value: 60, suffix: t(lang, 'legalia.facts.disciplines.suffix'), label: t(lang, 'legalia.facts.disciplines.label') },
          { value: 640, suffix: t(lang, 'legalia.facts.topics.suffix'), label: t(lang, 'legalia.facts.topics.label') },
          { value: 12, suffix: t(lang, 'legalia.facts.questions.suffix'), label: t(lang, 'legalia.facts.questions.label') },
        ]}
      />
    </Room>
  )
}

export default function Legalia() {
  const lang = useLang()
  const open = t(lang, 'legalia.hero.open')

  return (
    <>
      <Seo page="legalia" lang={lang} jsonLd={[softwareApplicationJsonLd('legalia', lang), faqPageJsonLd(lang, 'legalia')]} />

      <ProductHero
        className="lg-hero"
        name={t(lang, 'legalia.hero.name')}
        line={t(lang, 'legalia.hero.line')}
        sky={<IridescenceBackground sky="legalia" className="pp-hero__sky" poster={<div className="sky sky--legalia" />} />}
        actions={
          <>
            <Pill href={LEGALIA_URL} target="_blank" rel="noopener">
              {open}
            </Pill>
            <a className="textlink" href={LEGALIA_PLAY_URL} target="_blank" rel="noopener" aria-label={t(lang, 'legalia.hero.play')}>
              Google Play
            </a>
            <a
              className="textlink"
              href={LEGALIA_APPSTORE_URL}
              target="_blank"
              rel="noopener"
              aria-label={t(lang, 'legalia.hero.appstore')}
            >
              App Store
            </a>
          </>
        }
      >
        {HERO.map((item, i) => (
          <Plate
            key={item.src}
            item={item}
            lang={lang}
            sizes={i === 1 ? '(max-width: 860px) 47vw, 16vw' : '(max-width: 860px) 31vw, 12vw'}
            className={`pp-hero__screen lg-hero__phone--${i}${i === 1 ? '' : ' pp-hero__screen--far'}`}
          />
        ))}
      </ProductHero>

      <Path lang={lang} />
      <Habit lang={lang} />
      <Film lang={lang} />
      <Programs lang={lang} />
      <Facts lang={lang} />
      <FaqRoom page="legalia" lang={lang} />

      <ProductFinal
        sky={<IridescenceBackground sky="legalia" poster={<div className="sky sky--legalia" />} />}
        title={t(lang, 'legalia.final.title')}
        text={t(lang, 'legalia.final.text')}
      >
        <Pill href={LEGALIA_URL} target="_blank" rel="noopener">
          {open}
        </Pill>
        <Pill href={localePath(lang, 'contacts')} tone="line">
          {t(lang, 'legalia.final.contact')}
        </Pill>
      </ProductFinal>
    </>
  )
}
