/**
 * Real product and project media — the ONE module pages read it through.
 *
 * The files and their manifest live in `public/media/`:
 *   public/media/manifest.json = { [key]: [{ src, w, h, alt_ro, alt_en, kind }] }
 * with `key` a product (`legalia`, `precedentia`, `emmi`) or a project
 * (`cmda`, `dareEu`, …), `src` a root-relative URL under /media/, `w`/`h` the
 * file's real pixel size and `kind` the device it was captured on.
 *
 * The manifest is picked up when present (a build-time import, so the list
 * is in the static HTML); while it is absent every key is simply empty and
 * callers render without media. Nothing else in the app may hard-code a
 * path under /media/.
 */
import type { Lang } from '../i18n'

export type MediaItem = {
  /** Root-relative URL, e.g. `/media/legalia/app-home.webp`. */
  src: string
  /** Intrinsic pixel size — goes on the <img> so its box is known up front. */
  w: number
  h: number
  alt_ro: string
  alt_en: string
  kind: 'phone' | 'desktop'
  /** A smaller copy of the same capture (400px wide for phones, 720px for
   * desktops), present when the original is clearly larger. Use it through
   * `mediaImg()` wherever the capture is shown small. */
  sm?: { src: string; w: number; h: number }
}

type Manifest = Record<string, MediaItem[]>

// A glob rather than a plain import: it resolves to nothing, instead of
// failing the build, while the manifest has not landed.
const found = import.meta.glob<Manifest>('../../public/media/manifest.json', { eager: true, import: 'default' })
const MANIFEST: Manifest = Object.values(found)[0] ?? {}

/** Every item listed for a key, in the manifest's order. */
export function media(key: string): MediaItem[] {
  return MANIFEST[key] ?? []
}

export function mediaAlt(item: MediaItem, lang: Lang): string {
  return lang === 'en' ? item.alt_en : item.alt_ro
}

/**
 * `<img>` attributes for a capture shown in a slot of about `sizes` (a CSS
 * `sizes` value, e.g. `"12vw"` or `"(max-width: 860px) 30vw, 12vw"`): the
 * browser picks the small copy or the original by the slot's real width and
 * the screen's density. `width`/`height` stay the original's, so the box and
 * its aspect ratio are known before anything loads.
 */
export function mediaImg(item: MediaItem, sizes: string) {
  const base = { src: item.sm?.src ?? item.src, width: item.w, height: item.h }
  if (!item.sm) return base
  return { ...base, srcSet: `${item.sm.src} ${item.sm.w}w, ${item.src} ${item.w}w`, sizes }
}

/**
 * Which captures stand in a product's window on the home page, by file name
 * (no extension), in slot order: near left, far right, near right, far left.
 * Chosen so that nothing legible in a capture contradicts the copy next to it
 * (an older question count on Legalia's start screen, a channel Emmi's copy
 * does not list). A name the manifest no longer has is skipped, and the
 * window is filled up by `windowMedia`'s general rule.
 */
const WINDOW_PICKS: Record<string, string[]> = {
  legalia: ['app-quiz-feedback', 'app-roadmap', 'web-08-free-quiz-question-explained', 'app-podcast'],
  precedentia: ['phone-dark-results', 'desktop-dark-home', 'phone-dark-decision', 'desktop-dark-results-list'],
  emmi: ['phone-demo', 'dashboard-agents', 'phone-widget-conversation', 'dashboard-knowledge'],
}

const stem = (src: string) => src.slice(src.lastIndexOf('/') + 1).replace(/\.[a-z0-9]+$/i, '')

/**
 * Up to `max` still images for a product's window on the home page: the
 * picks above first, then phones and desktops alternating as far as the
 * manifest allows, so every product gets the same kind of composition
 * whatever it has more of.
 */
export function windowMedia(key: string, max = 4): MediaItem[] {
  const all = media(key).filter((m) => /\.(webp|avif|jpe?g|png)$/i.test(m.src))
  const out: MediaItem[] = []
  for (const name of WINDOW_PICKS[key] ?? []) {
    const hit = all.find((m) => stem(m.src) === name)
    if (hit && out.length < max) out.push(hit)
  }
  const rest = all.filter((m) => !out.includes(m))
  const phones = rest.filter((m) => m.kind === 'phone')
  const desktops = rest.filter((m) => m.kind === 'desktop')
  while (out.length < max && (phones.length || desktops.length)) {
    const next = out.length % 2 === 0 ? (phones.shift() ?? desktops.shift()) : (desktops.shift() ?? phones.shift())
    if (next) out.push(next)
  }
  return out
}
