import { type CSSProperties, type ReactNode, useId, useLayoutEffect } from 'react'
import { Sill } from '../../components/Arch'
import { Faq } from '../../components/Faq'
import { Room } from '../../components/Room'
import { Count } from '../../components/StatCount'
import { Title } from '../../components/Title'
import { type Lang, t } from '../../i18n'
import { CURTAIN_SECONDS, useServerPainted } from '../../motion/firstLoad'
import { easeOut, gsap } from '../../motion/gsap'
import { usePointerVars } from '../../motion/usePointerVars'
import { useReducedMotion } from '../../motion/useReducedMotion'
import { useScrollVar } from '../../motion/useScrollVar'
import { type FaqPage, faqItems } from '../../site/faq'
import { type MediaItem, mediaAlt, mediaImg } from '../../site/media'
import type { ProductKey } from '../../site/palette'
import type { Shot } from './shots'
import './product.css'

/**
 * The pieces the three product pages share. A product page is that product's
 * window from the home page, entered: the first screen is its sky with the
 * name set giant, and every room below shows the real product (captures from
 * public/media/, never drawn UI).
 *
 * Each page composes these itself and owns its layout in its own stylesheet
 * (`.lg-*`, `.pr-*`, `.em-*`); what is here is `.pp-*` in product.css.
 */

type Vars = CSSProperties & Record<`--${string}`, number | string>

/**
 * A real capture standing on a plate: a phone screen or a desktop window.
 * The image carries the file's own pixel size, so its box is known before
 * it arrives, and `sizes` (a CSS `sizes` value: how wide the slot is) lets
 * the browser take the manifest's small copy where that is enough
 * (site/media.ts `mediaImg`). Always lazy: on these pages the largest
 * element of the first screen is the name, never a capture.
 *
 * `caption` goes under the plate; `focus` (0..100) is which part of a wide
 * capture a narrow, cropped slot keeps in view.
 */
export function Plate({
  item,
  lang,
  sizes,
  className = '',
  caption,
  focus,
}: {
  item: Shot
  lang: Lang
  sizes: string
  className?: string
  caption?: ReactNode
  focus?: number
}) {
  const kind = item.kind === 'desktop' ? 'desk' : 'phone'
  const style = focus === undefined ? undefined : ({ '--focus': `${focus}%` } as Vars)
  return (
    <figure className={`pp-plate pp-plate--${kind}${className ? ` ${className}` : ''}`} style={style}>
      <div className="pp-plate__frame">
        <img {...mediaImg(item as MediaItem, sizes)} alt={mediaAlt(item as MediaItem, lang)} loading="lazy" decoding="async" />
      </div>
      {caption ? <figcaption>{caption}</figcaption> : null}
    </figure>
  )
}

/**
 * A phone standing in an arch that opens onto the product's sky — the arch
 * is the only container shape of the site, so this is how a single app
 * screen is shown at size. Pass `children` instead of `item` to stand
 * something else in the opening (the recording, a fan of phones).
 */
export function Niche({
  product,
  item,
  sizes = '',
  lang,
  className = '',
  style,
  children,
}: {
  product: ProductKey
  item?: Shot
  /** How wide the phone stands (a CSS `sizes` value); needed with `item`. */
  sizes?: string
  lang: Lang
  className?: string
  style?: CSSProperties
  children?: ReactNode
}) {
  return (
    <div className={`arch-window pp-niche${className ? ` ${className}` : ''}`} style={style}>
      <div className={`sky sky--${product}`} />
      {item ? <Plate item={item} lang={lang} sizes={sizes} className="pp-niche__phone" /> : null}
      {children}
    </div>
  )
}

/**
 * The first screen: the product's sky edge to edge, its name set giant in
 * the display serif (the h1), one plain sentence, the actions, and the
 * page's own arrangement of real screens (`children`).
 *
 * Server-rendered and never hidden on a hard load — the name is the LCP
 * element, and the pages size their screens so that it stays the largest
 * thing on the first screen. On a client-side navigation the letters, the copy and the screens
 * arrive in turn once the curtain lifts. With motion allowed, the screens
 * answer the pointer by depth and everything drifts apart as the page
 * scrolls away (`--p`, 0 at rest; `--mx` / `--my`).
 */
export function ProductHero({
  name,
  line,
  sky,
  actions,
  extra,
  className = '',
  children,
}: {
  name: string
  line: string
  /** A `*Background` scene with its poster, given `className="pp-hero__sky"`. */
  sky: ReactNode
  actions: ReactNode
  /** A line of plain information under the actions. */
  extra?: ReactNode
  className?: string
  children?: ReactNode
}) {
  const reduced = useReducedMotion()
  const painted = useServerPainted()
  const root = useScrollVar<HTMLElement>('--p', { start: 'top top', end: 'bottom top' })
  const pointer = usePointerVars<HTMLDivElement>()
  const id = useId()

  useLayoutEffect(() => {
    const el = root.current
    if (!el || reduced || painted) return
    // The letters are inline (one run of text, one LCP candidate) until they
    // have to move one by one.
    el.classList.add('is-lettered')
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: easeOut }, delay: CURTAIN_SECONDS })
      tl.from('.pp-hero__ch', { yPercent: 42, opacity: 0, duration: 1.3, stagger: 0.05 }, 0)
        .from('.pp-hero__line, .pp-hero__actions, .pp-hero__extra', { opacity: 0, y: 18, duration: 1, stagger: 0.09 }, 0.5)
        .from('.pp-hero__media > *', { opacity: 0, y: 70, duration: 1.5, stagger: 0.12 }, 0.35)
    }, el)
    return () => {
      ctx.revert()
      el.classList.remove('is-lettered')
    }
  }, [root, reduced, painted])

  return (
    <>
      <section ref={root} className={`pp-hero${className ? ` ${className}` : ''}`} aria-labelledby={id}>
        {sky}
        <div className="pp-hero__in">
          <div className="pp-hero__copy">
            <h1 id={id} className="pp-hero__name display-serif" aria-label={name}>
              <span aria-hidden="true">
                {[...name].map((ch, i) => (
                  <span className="pp-hero__ch" key={i}>
                    {ch}
                  </span>
                ))}
              </span>
            </h1>
            <p className="pp-hero__line">{line}</p>
            <div className="pp-hero__actions">{actions}</div>
            {extra ? <div className="pp-hero__extra">{extra}</div> : null}
          </div>
          <div className="pp-hero__media" ref={pointer}>
            {children}
          </div>
        </div>
      </section>
      <Sill always />
    </>
  )
}

/**
 * Figures on one floor line, each larger than the one before it, counting
 * up the first time they are seen. Order them smallest to largest.
 */
export function Figures({ items }: { items: { value: number; suffix?: string; label: string }[] }) {
  return (
    <dl className="pp-figs">
      {items.map((item) => (
        <div className="pp-fig" key={item.label}>
          <dt>{item.label}</dt>
          <dd className="display-serif">
            <Count value={item.value} suffix={item.suffix} />
          </dd>
        </div>
      ))}
    </dl>
  )
}

/** The page's questions: the same items the FAQPage structured data is built
 * from (site/faq.ts), so the markup restates what is visible. */
export function FaqRoom({ page, lang }: { page: Exclude<FaqPage, 'home'>; lang: Lang }) {
  return (
    <Room id="intrebari" className="pp-faq" variant="split" title={t(lang, `${page}.faq.title`)} mode="chars">
      <Faq items={faqItems(lang, page)} />
    </Room>
  )
}

/**
 * The last room: one wide arch opening onto the product's sky again, with
 * the closing sentence and the actions standing in it.
 */
export function ProductFinal({
  sky,
  title,
  text,
  children,
}: {
  /** A `*Background` scene with its poster. */
  sky: ReactNode
  title: string
  text: string
  children: ReactNode
}) {
  const id = useId()
  const scroll = useScrollVar<HTMLElement>('--p', { start: 'top bottom', end: 'top 15%' })
  return (
    <section ref={scroll} className="pp-final" aria-labelledby={id}>
      <div className="pp-final__arch">
        <div className="pp-final__sky">{sky}</div>
        <div className="pp-final__in">
          <Title id={id} className="pp-final__title" text={title} mode="rise" />
          <p className="pp-final__text">{text}</p>
          <div className="pp-final__actions">{children}</div>
        </div>
      </div>
    </section>
  )
}
