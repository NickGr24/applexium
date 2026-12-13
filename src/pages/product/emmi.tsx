import { type ReactNode, useCallback } from 'react'
import { Pill } from '../../components/Pill'
import { RevealText } from '../../components/RevealText'
import { Room } from '../../components/Room'
import { Seo } from '../../components/Seo'
import { type Lang, localePath, t, useLang } from '../../i18n'
import { useScrollVar } from '../../motion/useScrollVar'
import { ThreadsBackground } from '../../scenes/ThreadsBackground'
import { faqPageJsonLd, softwareApplicationJsonLd } from '../../site/jsonld'
import { FaqRoom, Plate, ProductFinal, ProductHero } from './ProductPage'
import { type Shot, shot } from './shots'
import './emmi.css'

// The live widget itself (loader URL with its cache-bust query, demo agent
// id, injection after `load`) lives in src/components/EmmiWidget.tsx and is
// mounted on every page by SiteLayout. This page only triggers the FAB it
// finds in the DOM.

/** The product's own site: sign-up and the client dashboard. */
const EMMI_SITE = 'https://emmi-agent.com/'

/* Real captures: the live widget on emmi-agent.com and pages of the Emmi
   dashboard. Nothing illustrative (the product site's sample conversations
   are mock-ups and stay out). */
const WIDGET_OPEN = shot('emmi', 'phone-widget-open')
const WIDGET_TALK = shot('emmi', 'phone-widget-conversation')
const DASH_CHANNELS = shot('emmi', 'dashboard-channels')
const DASH_STUDIO = shot('emmi', 'dashboard-widget-studio')
const DASH_KNOWLEDGE = shot('emmi', 'dashboard-knowledge')
const DASH_SOURCES = shot('emmi', 'dashboard-knowledge-list')
const DASH_AGENTS = shot('emmi', 'dashboard-agents')

/** The channels, in the order they are listed everywhere on this page. */
const CHANNELS = ['phone', 'web', 'instagram', 'whatsapp', 'telegram', 'messenger'] as const

const HOW_STEPS = [0, 1, 2, 3] as const
const CAPABILITIES = [0, 1, 2, 3, 4, 5, 6] as const
const GUARANTEES = ['always', 'voice', 'documents', 'connections', 'memory'] as const

/** A dashboard capture on its plate. A capture the manifest flags as showing
 * sample rows gets the "Demo data" line after its caption. */
function Dash({
  item,
  lang,
  sizes,
  caption,
  focus,
  className,
}: {
  item: Shot
  lang: Lang
  sizes: string
  caption?: string
  focus?: number
  className?: string
}) {
  const demo = item.demoData ? t(lang, 'emmi.dashboard.demo') : null
  const text: ReactNode =
    caption && demo ? (
      <>
        {caption} {demo}.
      </>
    ) : (
      (caption ?? demo)
    )
  return <Plate item={item} lang={lang} sizes={sizes} caption={text} focus={focus} className={className} />
}

/** Every way a customer can reach the organisation: the dashboard's own
 * Channels page across the room, the six channels under it. */
function Channels({ lang }: { lang: Lang }) {
  return (
    <Room
      id="canale"
      className="em-ch"
      title={t(lang, 'emmi.channels.title')}
      intro={t(lang, 'emmi.channels.intro')}
      mode="rise"
    >
      <Dash
        item={DASH_CHANNELS}
        lang={lang}
        sizes="(max-width: 860px) 195vw, 100vw"
        caption={t(lang, 'emmi.channels.caption')}
        focus={0}
        className="em-ch__shot em-crop"
      />
      <RevealText as="ul" className="em-ch__list" stagger={0.07}>
        {CHANNELS.map((key) => (
          <li key={key}>
            <h3 className="h3">{t(lang, `emmi.channels.items.${key}.title`)}</h3>
            <p>{t(lang, `emmi.channels.items.${key}.text`)}</p>
          </li>
        ))}
      </RevealText>
    </Room>
  )
}

/** The website widget: the studio where it is styled, and the widget itself
 * as a visitor's phone shows it, standing in front. */
function Widget({ lang, onTry }: { lang: Lang; onTry: () => void }) {
  const stage = useScrollVar<HTMLDivElement>('--p', { start: 'top 95%', end: 'top 20%' })
  return (
    <Room className="em-wid" variant="field" title={t(lang, 'emmi.widget.title')} mode="slide">
      <div className="em-wid__grid">
        <div className="em-wid__copy">
          <p className="lead">{t(lang, 'emmi.widget.text')}</p>
          <Pill tone="line" onClick={onTry}>
            {t(lang, 'emmi.hero.cta2')}
          </Pill>
        </div>
        <div className="em-wid__stage" ref={stage}>
          <Dash
            item={DASH_STUDIO}
            lang={lang}
            sizes="(max-width: 860px) 190vw, 51vw"
            caption={t(lang, 'emmi.widget.caption')}
            focus={100}
            className="em-wid__studio em-crop"
          />
          <Plate item={WIDGET_OPEN} lang={lang} sizes="(max-width: 860px) 32vw, 13vw" className="em-wid__phone" />
        </div>
      </div>
    </Room>
  )
}

/** "How Emmi works" as one ordered list (the 2026-11 GEO pass asked for a
 * quotable answer): the order is the content, so the steps are numbered.
 * Beside them, the page of the dashboard where step one happens. */
function HowItWorks({ lang }: { lang: Lang }) {
  const stage = useScrollVar<HTMLDivElement>('--p', { start: 'top 95%', end: 'top 25%' })
  return (
    <Room
      id="cum-functioneaza"
      className="em-how"
      title={t(lang, 'emmi.how.title')}
      intro={t(lang, 'emmi.how.intro')}
      mode="chars"
    >
      <div className="em-how__grid">
        <div>
          <RevealText as="ol" className="em-how__steps rows" stagger={0.08}>
            {HOW_STEPS.map((i) => (
              <li key={i}>
                <span className="em-how__n display-serif" aria-hidden="true">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <p>{t(lang, `emmi.how.steps.${i}`)}</p>
              </li>
            ))}
          </RevealText>
          <p className="em-how__site">
            {t(lang, 'emmi.how.site')}{' '}
            <a className="textlink" href={EMMI_SITE} target="_blank" rel="noopener">
              emmi-agent.com
            </a>
          </p>
        </div>
        <div className="em-how__stage" ref={stage}>
          <Dash item={DASH_KNOWLEDGE} lang={lang} sizes="42vw" focus={62} className="em-how__back em-crop" />
          <Dash
            item={DASH_SOURCES}
            lang={lang}
            sizes="(max-width: 860px) 195vw, 45vw"
            caption={t(lang, 'emmi.how.caption')}
            focus={30}
            className="em-how__front em-crop"
          />
        </div>
      </div>
    </Room>
  )
}

/** What the agent can do, beside the dashboard page where an agent's
 * language, voice and memory are set. */
function Capabilities({ lang }: { lang: Lang }) {
  return (
    <Room className="em-cap" title={t(lang, 'emmi.capabilities.title')} mode="fall">
      <div className="em-cap__grid">
        <Dash
          item={DASH_AGENTS}
          lang={lang}
          sizes="(max-width: 860px) 300vw, 100vw"
          caption={t(lang, 'emmi.capabilities.caption')}
          className="em-cap__shot em-zoom"
        />
        <RevealText as="ul" className="em-cap__list" stagger={0.06}>
          {CAPABILITIES.map((i) => (
            <li key={i}>
              <h3>{t(lang, `emmi.capabilities.items.${i}.title`)}</h3>
              <p>{t(lang, `emmi.capabilities.items.${i}.text`)}</p>
            </li>
          ))}
        </RevealText>
      </div>
    </Room>
  )
}

/** What stands behind an answer. The last statement is the trust page's own
 * (`trust.items.isolation`), quoted, never reworded here. */
function Guarantees({ lang }: { lang: Lang }) {
  return (
    <Room className="em-guar" variant="field center" title={t(lang, 'emmi.guarantees.title')} mode="depth">
      <RevealText as="ul" className="em-guar__list" stagger={0.07}>
        {GUARANTEES.map((key) => (
          <li key={key}>
            <h3>{t(lang, `emmi.guarantees.${key}.title`)}</h3>
            <p>{t(lang, `emmi.guarantees.${key}.text`)}</p>
          </li>
        ))}
        <li>
          <h3>{t(lang, 'trust.items.isolation.title')}</h3>
          <p>{t(lang, 'trust.items.isolation.text')}</p>
        </li>
      </RevealText>
      <div className="em-guar__more">
        <Pill href={localePath(lang, 'incredere')} tone="line">
          {t(lang, 'footer.legal.trust')}
        </Pill>
      </div>
    </Room>
  )
}

/**
 * "Try Emmi live" / "Open the live widget". If the widget has finished
 * loading (its root, `#voiceagent-widget-root`, exists), bring it into view
 * and lift it for a moment; otherwise there is nothing on the page to point
 * at yet, so fall back to the contacts page.
 */
function useEmmiWidgetTrigger(lang: Lang): () => void {
  return useCallback(() => {
    const root = document.getElementById('voiceagent-widget-root')
    if (!root) {
      window.location.href = localePath(lang, 'contacts')
      return
    }
    root.scrollIntoView({ behavior: 'smooth', block: 'end' })
    root.style.transition = 'transform 0.4s cubic-bezier(0.22, 1, 0.36, 1), filter 0.4s ease'
    root.style.transform = 'scale(1.18)'
    root.style.filter = 'drop-shadow(0 0 24px rgba(157, 185, 255, 0.9))'
    window.setTimeout(() => {
      root.style.transform = 'scale(1)'
      window.setTimeout(() => {
        root.style.filter = ''
      }, 600)
    }, 600)
  }, [lang])
}

export default function Emmi() {
  const lang = useLang()
  const openWidget = useEmmiWidgetTrigger(lang)

  return (
    <>
      <Seo page="emmi" lang={lang} jsonLd={[softwareApplicationJsonLd('emmi', lang), faqPageJsonLd(lang, 'emmi')]} />

      <ProductHero
        className="em-hero"
        name={t(lang, 'emmi.hero.name')}
        line={t(lang, 'emmi.hero.line')}
        sky={<ThreadsBackground className="pp-hero__sky" poster={<div className="sky sky--emmi" />} />}
        actions={
          <>
            <Pill href={localePath(lang, 'contacts')}>{t(lang, 'emmi.hero.cta1')}</Pill>
            <button type="button" className="textlink" onClick={openWidget}>
              {t(lang, 'emmi.hero.cta2')}
            </button>
          </>
        }
        extra={
          <ul className="em-hero__channels">
            {CHANNELS.map((key) => (
              <li key={key}>{t(lang, `emmi.channels.items.${key}.title`)}</li>
            ))}
          </ul>
        }
      >
        <Plate
          item={WIDGET_OPEN}
          lang={lang}
          sizes="(max-width: 860px) 36vw, 13vw"
          className="pp-hero__screen pp-hero__screen--far em-hero__phone--0"
        />
        <Plate item={WIDGET_TALK} lang={lang} sizes="(max-width: 860px) 46vw, 15vw" className="pp-hero__screen em-hero__phone--1" />
      </ProductHero>

      <Channels lang={lang} />
      <Widget lang={lang} onTry={openWidget} />
      <HowItWorks lang={lang} />
      <Capabilities lang={lang} />
      <Guarantees lang={lang} />
      <FaqRoom page="emmi" lang={lang} />

      <ProductFinal
        sky={<ThreadsBackground poster={<div className="sky sky--emmi" />} />}
        title={t(lang, 'emmi.final.title')}
        text={t(lang, 'emmi.final.text')}
      >
        <Pill onClick={openWidget}>{t(lang, 'emmi.final.cta2')}</Pill>
        <Pill href={localePath(lang, 'contacts')} tone="line">
          {t(lang, 'emmi.final.cta1')}
        </Pill>
      </ProductFinal>
    </>
  )
}
