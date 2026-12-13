import { lazy, type ReactNode } from 'react'
import type { GraphicsTier } from './graphicsTier'
import { SceneSlot } from './SceneSlot'

// Dynamic import only: keeps `ogl` out of whatever chunk imports this.
const ThreadsCanvas = lazy(() => import('./ThreadsCanvas').then((m) => ({ default: m.ThreadsCanvas })))

/**
 * Emmi's sky: fine threads of light drifting across the blue (React Bits
 * Threads, OGL), in the palette's thread colour.
 *
 * Props: `poster` (required — `<div className="sky sky--emmi" />`),
 * `amplitude?` / `distance?` (the wave's height and the spread between
 * lines; numbers only), `className?`, `margin?`, `tier?` — see `SceneSlot`.
 */
export function ThreadsBackground({
  poster,
  className,
  margin,
  tier,
  amplitude = 1.5,
  distance = 0.35,
}: {
  poster: ReactNode
  className?: string
  margin?: string
  tier?: GraphicsTier
  amplitude?: number
  distance?: number
}) {
  return (
    <SceneSlot poster={poster} className={className} margin={margin} tier={tier}>
      {() => <ThreadsCanvas amplitude={amplitude} distance={distance} />}
    </SceneSlot>
  )
}
