/**
 * The product pages' view of the real captures in public/media/ — read
 * through site/media.ts (the one module that touches the manifest), looked
 * up by file name so a page says which screen it wants.
 *
 * The manifest carries a few fields site/media.ts does not type (`poster`
 * for a recording, `demoData` for a dashboard filled with sample rows);
 * they are typed here, where they are used.
 */
import { type MediaItem, media } from '../../site/media'
import type { ProductKey } from '../../site/palette'

export type Shot = Omit<MediaItem, 'kind'> & {
  kind: 'phone' | 'desktop' | 'phone-video'
  /** Still frame for a recording. */
  poster?: string
  /** True when a dashboard capture shows sample rows: it then needs the
   * "Demo data" caption (`Plate` adds it). */
  demoData?: boolean
}

const stem = (src: string) => src.slice(src.lastIndexOf('/') + 1).replace(/\.[a-z0-9]+$/i, '')

/**
 * One capture of a product, by file name without extension. Throws when the
 * manifest has no such file: a product page without its screens is a broken
 * build, not a page to ship quietly.
 */
export function shot(product: ProductKey, name: string): Shot {
  const hit = (media(product) as Shot[]).find((m) => stem(m.src) === name)
  if (!hit) throw new Error(`media: no "${name}" listed for "${product}" in public/media/manifest.json`)
  return hit
}
