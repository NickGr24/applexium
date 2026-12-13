import type { CSSProperties, ReactNode } from 'react'
import { useReducedMotion } from '../motion/useReducedMotion'

/**
 * A quiet niche in the wall holding a little light — decoration for a room.
 * Absolutely positioned: place and size it with `className` / `style` from
 * the page's stylesheet (its parent must be positioned, usually with
 * `isolation: isolate; overflow: clip`). Always `aria-hidden`.
 */
export function Arch({ className = '', style }: { className?: string; style?: CSSProperties }) {
  return <span className={`arch ${className}`} style={style} aria-hidden="true" />
}

/**
 * An arch-shaped window with something behind it: pass a sky
 * (`<div className="sky sky--legalia" />`), a `*Background` scene or an
 * image as children. Size it from the page (`width` + `aspect-ratio`).
 */
export function ArchWindow({ className = '', children }: { className?: string; children?: ReactNode }) {
  return <span className={`arch-window ${className}`}>{children}</span>
}

/**
 * The curved seam between two rooms: a rise in the next room's colour that
 * overlaps the last stretch of the section above it. Render it right after a
 * `Corridor` or another full-viewport sticky stage. `tall` is the deeper
 * curve used after the hero; set `--sill` on it (via `className`) if the
 * next room is not the wall colour.
 *
 * After a sticky stage it only appears once motion is armed: in the still
 * layout that stage is in normal flow and an overlapping curve would cover
 * its content. Pass `always` when the section above simply ends in enough
 * empty padding for the curve to rise over.
 */
export function Sill({
  tall = false,
  always = false,
  className = '',
}: {
  tall?: boolean
  always?: boolean
  className?: string
}) {
  const reduced = useReducedMotion()
  return (
    <div
      className={`sill${tall ? ' sill--tall' : ''}${always || !reduced ? ' is-armed' : ''}${className ? ` ${className}` : ''}`}
      aria-hidden="true"
    />
  )
}
