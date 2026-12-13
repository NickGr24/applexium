import { lazy, type ReactNode } from 'react'
import { IRIDESCENCE } from '../site/palette'
import type { GraphicsTier } from './graphicsTier'
import { SceneSlot } from './SceneSlot'

// Dynamic import only: keeps `ogl` out of whatever chunk imports this.
const IridescenceCanvas = lazy(() => import('./IridescenceCanvas').then((m) => ({ default: m.IridescenceCanvas })))

/**
 * A slow, folding field of light in one of the palette's skies — the hero's
 * atmosphere (`air`), Legalia's window (`legalia`) and the last room
 * (`sun`). Colours and tempo come from site/palette.ts by `sky`; callers
 * never pass arrays.
 *
 * Props: `sky`, `poster` (required — use `<div className="sky sky--air" />`
 * with the matching sky), `className?`, `margin?`, `tier?` — see `SceneSlot`.
 */
export function IridescenceBackground({
  sky,
  poster,
  className,
  margin,
  tier,
}: {
  sky: keyof typeof IRIDESCENCE
  poster: ReactNode
  className?: string
  margin?: string
  tier?: GraphicsTier
}) {
  const s = IRIDESCENCE[sky]
  return (
    <SceneSlot poster={poster} className={className} margin={margin} tier={tier}>
      {({ lite }) => (
        <IridescenceCanvas
          color={s.color}
          base={s.base}
          blend={s.blend}
          chroma={s.chroma}
          speed={s.speed}
          timeOffset={s.timeOffset}
          scale={lite ? 0.42 : 0.6}
        />
      )}
    </SceneSlot>
  )
}
