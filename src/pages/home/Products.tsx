import { Fragment } from 'react'
import { Link } from 'react-router-dom'
import { Sill } from '../../components/Arch'
import { Title } from '../../components/Title'
import { Pill } from '../../components/Pill'
import { type Lang, localePath, t } from '../../i18n'
import { usePointerVars } from '../../motion/usePointerVars'
import { useReducedMotion } from '../../motion/useReducedMotion'
import { useScrollVar } from '../../motion/useScrollVar'
import { GalaxyRBBackground } from '../../scenes/GalaxyRBBackground'
import type { GraphicsTier } from '../../scenes/graphicsTier'
import { IridescenceBackground } from '../../scenes/IridescenceBackground'
import { ThreadsBackground } from '../../scenes/ThreadsBackground'
import { type MediaItem, mediaAlt, mediaImg, windowMedia } from '../../site/media'
import type { ProductKey } from '../../site/palette'

/** Equal weight, and in this order. */
export const PRODUCT_ORDER: ProductKey[] = ['legalia', 'precedentia', 'emmi']

/* The window's sky is on screen for as long as its stage is; the small
   margin lets the canvas be ready just before, and released just after. */
const SKY_MARGIN = '5% 0px'

/** What a product's window opens onto. Each is a `SceneSlot`: its canvas
 * exists only while that window is on screen, so of the three windows only
 * the one being looked at (two during a hand-over) holds a WebGL context —
 * pinned by tests/windows.test.tsx. */
export function ProductSky({ product, tier }: { product: ProductKey; tier?: GraphicsTier }) {
  const poster = <div className={`sky sky--${product}`} />
  if (product === 'legalia') {
    return <IridescenceBackground sky="legalia" className="portal__sky" margin={SKY_MARGIN} poster={poster} tier={tier} />
  }
  if (product === 'precedentia') {
    return <GalaxyRBBackground className="portal__sky" margin={SKY_MARGIN} poster={poster} tier={tier} />
  }
  return <ThreadsBackground className="portal__sky" margin={SKY_MARGIN} poster={poster} tier={tier} />
}

/**
 * The product's own screens, standing at different depths inside its window:
 * a real perspective scene, so they close in as the arch opens and answer
 * the pointer by depth. Generic over whatever site/media.ts lists for the
 * product (phones and desktops, up to four); renders nothing while it lists
 * none.
 */
/** Slot widths of a capture in a window (home.css `.pm__item`): at most
 * 12.2vw / 23vw on wide screens, about a third of a phone's width below. */
const PHONE_SIZES = '(max-width: 860px) 30vw, 12vw'
const DESKTOP_SIZES = '(max-width: 860px) 60vw, 23vw'

function ProductMedia({ items, lang }: { items: MediaItem[]; lang: Lang }) {
  if (!items.length) return null
  return (
    <div className="pm">
      {items.map((item, i) => (
        <figure key={item.src} className={`pm__item pm__item--${i}`} data-kind={item.kind}>
          <img
            {...mediaImg(item, item.kind === 'phone' ? PHONE_SIZES : DESKTOP_SIZES)}
            alt={mediaAlt(item, lang)}
            loading="lazy"
            decoding="async"
          />
        </figure>
      ))}
    </div>
  )
}

/**
 * A product's copy. A window that stands open (server, reduced motion) has
 * one, complete. An armed window has two that share one layout:
 *   - `text`, the real one, lies over the wall, so its words read on the
 *     stone around the opening and on the sky inside it alike;
 *   - `media`, a silent double under the wall, shows only the screens, so
 *     the opening crops them the way a window would.
 */
function ProductCopy({
  product,
  lang,
  part,
  media,
}: {
  product: ProductKey
  lang: Lang
  part: 'full' | 'text' | 'media'
  media: MediaItem[]
}) {
  const href = localePath(lang, product)
  const cta = t(lang, 'home.products.cta')
  const name = t(lang, `home.products.${product}.name`)
  const double = part === 'media'
  return (
    <div className={`pc ${double ? 'pc--under' : 'pc--top'}`} aria-hidden={double || undefined}>
      <p className="label pc__label">{t(lang, `home.products.${product}.label`)}</p>
      {double ? (
        <p className="pc__name display-serif">{name}</p>
      ) : (
        <h3 className="pc__name display-serif">
          <Link to={href} data-cursor={cta}>
            {name}
          </Link>
        </h3>
      )}
      {media.length ? (
        <div className="pc__media">{part === 'text' ? null : <ProductMedia items={media} lang={lang} />}</div>
      ) : null}
      <p className="pc__line">{t(lang, `home.products.${product}.line`)}</p>
      <ul className="pc__facts">
        {[1, 2, 3].map((n) => (
          <li key={n}>{t(lang, `home.products.${product}.fact${n}`)}</li>
        ))}
      </ul>
      <Pill href={href} tabIndex={double ? -1 : undefined}>
        {cta}
      </Pill>
    </div>
  )
}

/** One window: an arch in the wall that opens, as you scroll, until it IS
 * the wall. --p runs 0..1 across the sticky stage and the stylesheet turns it
 * into how far the arch has opened; without it (server, reduced motion) the
 * window simply stands open, in normal flow.
 *
 * Bottom to top: the sky with the product's screens, the wall (stone drawn
 * around the opening, home.css `.portal__wall`), the copy. The wall is
 * ordinary boxes over the sky and not a rounded clip of it: on a Samsung
 * phone the clip left noise in the corners outside the arch (2026-12-13). */
function Portal({ product, lang }: { product: ProductKey; lang: Lang }) {
  const reduced = useReducedMotion()
  const track = useScrollVar<HTMLElement>('--p', { start: 'top top', end: 'bottom bottom' })
  const pointer = usePointerVars<HTMLDivElement>()
  const media = windowMedia(product)
  return (
    <article className={`portal portal--${product}${reduced ? '' : ' is-armed'}`} ref={track}>
      <div className="portal__stage" ref={pointer}>
        <div className="portal__open">
          <ProductSky product={product} />
          {reduced ? null : <ProductCopy product={product} lang={lang} part="media" media={media} />}
        </div>
        {reduced ? null : (
          <div className="portal__wall" aria-hidden="true">
            <i className="portal__stone portal__stone--top" />
            <i className="portal__stone portal__stone--left" />
            <i className="portal__stone portal__stone--right" />
            <i className="portal__hole" />
          </div>
        )}
        <ProductCopy product={product} lang={lang} part={reduced ? 'full' : 'text'} media={media} />
      </div>
    </article>
  )
}

/** Block 4: the three products, one window each. */
export function Products({ lang }: { lang: Lang }) {
  return (
    <section className="products" id="produse" aria-labelledby="produse-title">
      <div className="products__head wrap">
        <Title id="produse-title" text={t(lang, 'home.products.title')} mode="depth" />
      </div>
      {PRODUCT_ORDER.map((product) => (
        <Fragment key={product}>
          <Portal product={product} lang={lang} />
          <Sill always />
        </Fragment>
      ))}
    </section>
  )
}
