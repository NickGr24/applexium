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

function ProductCopy({
  product,
  lang,
  decorative,
  media,
}: {
  product: ProductKey
  lang: Lang
  /** The wall copy is a visual double of the one inside the window. */
  decorative?: boolean
  media: MediaItem[]
}) {
  const href = localePath(lang, product)
  const cta = t(lang, 'home.products.cta')
  const name = t(lang, `home.products.${product}.name`)
  return (
    <div className={`pc ${decorative ? 'pc--wall' : 'pc--sky'}`} aria-hidden={decorative || undefined}>
      <p className="label pc__label">{t(lang, `home.products.${product}.label`)}</p>
      {decorative ? (
        <p className="pc__name display-serif">{name}</p>
      ) : (
        <h3 className="pc__name display-serif">
          <Link to={href} data-cursor={cta}>
            {name}
          </Link>
        </h3>
      )}
      {media.length ? (
        <div className="pc__media">{decorative ? null : <ProductMedia items={media} lang={lang} />}</div>
      ) : null}
      <p className="pc__line">{t(lang, `home.products.${product}.line`)}</p>
      <ul className="pc__facts">
        {[1, 2, 3].map((n) => (
          <li key={n}>{t(lang, `home.products.${product}.fact${n}`)}</li>
        ))}
      </ul>
      <Pill href={href} tabIndex={decorative ? -1 : undefined}>
        {cta}
      </Pill>
    </div>
  )
}

/** One window: an arch in the wall that opens, as you scroll, until it IS
 * the wall. --p runs 0..1 across the sticky stage and the stylesheet turns it
 * into how far the arch has opened; without it (server, reduced motion) the
 * window simply stands open, in normal flow. */
function Portal({ product, lang }: { product: ProductKey; lang: Lang }) {
  const reduced = useReducedMotion()
  const track = useScrollVar<HTMLElement>('--p', { start: 'top top', end: 'bottom bottom' })
  const pointer = usePointerVars<HTMLDivElement>()
  const media = windowMedia(product)
  return (
    <article className={`portal portal--${product}${reduced ? '' : ' is-armed'}`} ref={track}>
      <div className="portal__stage" ref={pointer}>
        {reduced ? null : <ProductCopy product={product} lang={lang} decorative media={media} />}
        <div className="portal__open">
          <ProductSky product={product} />
          <ProductCopy product={product} lang={lang} media={media} />
        </div>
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
