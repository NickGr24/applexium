import { type CSSProperties, useLayoutEffect } from 'react'
import { Corridor } from '../../components/Corridor'
import { Pill } from '../../components/Pill'
import { type Lang, localePath, t } from '../../i18n'
import { CURTAIN_SECONDS, useServerPainted } from '../../motion/firstLoad'
import { easeOut, gsap } from '../../motion/gsap'
import { useReducedMotion } from '../../motion/useReducedMotion'
import { IridescenceBackground } from '../../scenes/IridescenceBackground'
import { CLIENTS } from '../../site/clients'

/* Module constant on purpose: Corridor compares it by identity. */
const END_FADE = [2.5, 1.7] as const

const HERO_LOGOS = CLIENTS.filter((c) => c.hero && c.heroSrc)

type Vars = CSSProperties & Record<`--${string}`, number>

/** The statement at the far end of the walk: one sentence at headline scale,
 * the next a size step down, both in the same face. Each word carries its
 * index so the stylesheet can bring them from faint to ink as the camera
 * arrives (--cp, written by Corridor); without it every word is ink. */
function Manifesto({ lang }: { lang: Lang }) {
  const statement = t(lang, 'home.manifesto.statement').split(' ')
  const rest = t(lang, 'home.manifesto.text').split(' ')
  const word = (w: string, i: number) => (
    <span key={i} className="w" style={{ '--i': i } as Vars}>
      {w}{' '}
    </span>
  )
  return (
    <div className="manifesto">
      <p className="manifesto__text" style={{ '--n': statement.length + rest.length } as Vars}>
        <span className="manifesto__statement">{statement.map(word)}</span>
        <span className="manifesto__rest">{rest.map((w, i) => word(w, statement.length + i))}</span>
      </p>
    </div>
  )
}

/**
 * Blocks 1–2 of the home page: the hero inside the first arch of a
 * colonnade, and the manifesto waiting at its far end.
 *
 * The headline is server-rendered inside the still colonnade and is never
 * hidden on a hard load — it is the LCP element — while the camera settles
 * (Corridor's CSS arrival). Only on a client-side navigation, under the
 * curtain, do the lines rise through their masks.
 */
export function Hero({ lang }: { lang: Lang }) {
  const reduced = useReducedMotion()
  const painted = useServerPainted()

  useLayoutEffect(() => {
    if (reduced || painted) return
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: easeOut }, delay: CURTAIN_SECONDS })
      tl.from('.hero .line__in', { yPercent: 118, duration: 1.15, stagger: 0.09 }, 0.1)
        .from('.hero__sub, .hero__cta', { opacity: 0, y: 16, duration: 1, stagger: 0.08 }, 0.5)
    })
    return () => ctx.revert()
  }, [reduced, painted])

  return (
    <Corridor
      id="top"
      className="hero"
      count={7}
      countMobile={5}
      near="frame"
      gap={0.4}
      intro
      endFade={END_FADE}
      labelledBy="hero-title"
      sky={<IridescenceBackground sky="air" poster={<div className="sky sky--air" />} />}
      front={
        <div className="hero__body">
          <div className="hero__top">
            <h1 className="hero__title" id="hero-title">
              <span className="line">
                <span className="line__in">{t(lang, 'home.hero.line1')}</span>
              </span>{' '}
              <span className="line">
                <span className="line__in">{t(lang, 'home.hero.line2')}</span>
              </span>{' '}
              <span className="line">
                <span className="line__in">{t(lang, 'home.hero.line3')}</span>
              </span>
            </h1>
          </div>
          <div className="hero__low">
            <p className="hero__sub">{t(lang, 'home.hero.sub')}</p>
            <div className="hero__cta">
              <Pill href={localePath(lang, 'contacts')}>{t(lang, 'home.hero.primary')}</Pill>
              <a className="textlink" href="#portofoliu">
                {t(lang, 'home.hero.ghost')}
              </a>
            </div>
          </div>
        </div>
      }
      end={<Manifesto lang={lang} />}
      overlay={
        <div className="hero__trust">
          <p className="label label--quiet">{t(lang, 'home.hero.trusted')}</p>
          <ul className="hero__logos">
            {HERO_LOGOS.map((c) => (
              <li key={c.name} className={c.tall ? 'is-tall' : (c.w ?? 0) / (c.h ?? 1) > 4.5 ? 'is-wide' : undefined}>
                <img src={c.heroSrc} width={c.w} height={c.h} alt={c.name} decoding="async" />
              </li>
            ))}
          </ul>
        </div>
      }
    />
  )
}
