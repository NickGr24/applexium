import type { ReactNode } from 'react'
import { ArchWindow } from '../../components/Arch'
import type { Lang } from '../../i18n'
import { useScrollVar } from '../../motion/useScrollVar'
import { type MediaItem, media, mediaAlt, mediaImg } from '../../site/media'
import type { SkyKey } from '../../site/palette'
import './site-window.css'

/** Keys of `public/media/manifest.json` that are client sites. */
export type SiteKey =
  | 'eurobridge'
  | 'dareEu'
  | 'cmda'
  | 'inj'
  | 'enverde'
  | 'energiq'
  | 'penitaDreptului'
  | 'startItPlanet'

/** The sky each site's window opens onto: chosen against the capture's own
 * colours (a navy site on the pale dusk, a white one on the deep blue), and
 * the same on /projects and on the case page, so the window you click is the
 * window you arrive at. */
export const SITE_SKY: Record<SiteKey, SkyKey> = {
  eurobridge: 'sun',
  dareEu: 'legalia',
  cmda: 'emmi',
  inj: 'precedentia',
  enverde: 'sun',
  energiq: 'emmi',
  penitaDreptului: 'legalia',
  startItPlanet: 'precedentia',
}

/** Captures that are real but must not stand next to our own story: CMDA's
 * "results" block shows the centre's own figures (consultations, training
 * participations), which are not results of this work. */
const WITHHELD = new Set(['/media/cmda/desktop-programmes-results.webp'])

const stem = (src: string) => src.slice(src.lastIndexOf('/') + 1).replace(/\.[a-z0-9]+$/i, '')

/**
 * A site's still captures, split by device. Where the manifest has both an
 * English and a Romanian capture of the same view (`desktop-home` and
 * `desktop-home-ro`), the page's own language gets its own and the other is
 * dropped.
 */
export function siteShots(key: SiteKey, lang: Lang): { desktop: MediaItem[]; phone: MediaItem | undefined } {
  const all = media(key).filter((m) => /\.(webp|avif|jpe?g|png)$/i.test(m.src) && !WITHHELD.has(m.src))
  const names = new Set(all.map((m) => stem(m.src)))
  const desktop = all.filter((m) => {
    if (m.kind !== 'desktop') return false
    const name = stem(m.src)
    if (name.endsWith('-ro')) return lang === 'ro'
    return !(lang === 'ro' && names.has(`${name}-ro`))
  })
  return { desktop, phone: all.find((m) => m.kind === 'phone') }
}

/** "decembrie 2026" / "December 2026" for a capture — the manifest records
 * the day each one was taken. Fixed to UTC so the pre-rendered text and the
 * hydrated text cannot disagree. Empty when the manifest has no date. */
export function capturedIn(item: MediaItem, lang: Lang): string {
  const iso = (item as MediaItem & { capturedAt?: string }).capturedAt
  if (!iso) return ''
  return new Intl.DateTimeFormat(lang === 'ro' ? 'ro-RO' : 'en-GB', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${iso}T00:00:00Z`))
}

/** "https://www.inj.md/" -> "inj.md". */
export function domainOf(href: string): string {
  return href.replace(/^https?:\/\/(www\.)?/, '').replace(/[/#?].*$/, '')
}

/** How wide the two plates are drawn when the window takes half of the wall
 * (a bay on /projects, a case page's opening): the `sizes` the browser
 * picks a file by. A window of another width passes its own. */
const HALF_WALL = {
  desktop: '(max-width: 860px) 72vw, 36vw',
  phone: '(max-width: 860px) 27vw, 13vw',
}

function Plate({
  item,
  lang,
  eager,
  sizes,
  className,
}: {
  item: MediaItem
  lang: Lang
  eager: boolean
  sizes: string
  className: string
}) {
  return (
    <span className={`sw__plate ${className}`}>
      <img
        {...mediaImg(item, sizes)}
        alt={mediaAlt(item, lang)}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        fetchPriority={eager ? 'high' : undefined}
      />
    </span>
  )
}

/**
 * A client's real site seen through an arched window: a sky in the opening,
 * the desktop capture standing in it, and the phone capture standing in
 * front of the wall. Passing the window on scroll moves the two plates at
 * their own speeds (`--p`), and they answer the pointer by depth where an
 * ancestor provides `--mx` (see `usePointerVars`); without either they sit
 * still in the settled composition.
 *
 * Props
 *  - `desktop?` / `phone?`  the captures (from `siteShots`). With only a
 *                           desktop capture the window is a little lower.
 *  - `sky`                  the still sky behind them (`SITE_SKY`)
 *  - `scene?`               a `*Background` scene instead of the still sky
 *  - `eager?`               first-viewport window: load now, at high priority
 *  - `sizes?`               the plates' drawn widths as CSS `sizes` values,
 *                           when the window is not about half the wall wide
 *  - `className?`           the page sizes it: give it a width
 */
export function SiteWindow({
  desktop,
  phone,
  lang,
  sky,
  scene,
  eager = false,
  sizes = HALF_WALL,
  className = '',
}: {
  desktop?: MediaItem
  phone?: MediaItem
  lang: Lang
  sky: SkyKey
  scene?: ReactNode
  eager?: boolean
  sizes?: { desktop: string; phone: string }
  className?: string
}) {
  const ref = useScrollVar<HTMLSpanElement>('--p')
  return (
    <span ref={ref} className={`sw${phone ? '' : ' sw--solo'}${className ? ` ${className}` : ''}`}>
      <ArchWindow className="sw__arch">
        {scene ?? <span className={`sky sky--${sky}`} />}
        {desktop ? <Plate item={desktop} lang={lang} eager={eager} sizes={sizes.desktop} className="sw__plate--desk" /> : null}
      </ArchWindow>
      {phone ? <Plate item={phone} lang={lang} eager={false} sizes={sizes.phone} className="sw__plate--phone" /> : null}
    </span>
  )
}
