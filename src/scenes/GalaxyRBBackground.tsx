import { lazy, type ReactNode } from 'react'
import type { GraphicsTier } from './graphicsTier'
import { SceneSlot } from './SceneSlot'

// Dynamic import only: keeps `ogl` out of whatever chunk imports this.
const GalaxyRBCanvas = lazy(() => import('./GalaxyRBCanvas').then((m) => ({ default: m.GalaxyRBCanvas })))

/**
 * Precedentia's sky: a slow field of colourless stars (React Bits Galaxy,
 * OGL), screened over its dusk poster so the stars can only add light.
 * Settings come from site/palette.ts (`GALAXY`).
 *
 * Props: `poster` (required — `<div className="sky sky--precedentia" />`),
 * `className?`, `margin?`, `tier?` — see `SceneSlot`.
 */
export function GalaxyRBBackground({
  poster,
  className = '',
  margin,
  tier,
}: {
  poster: ReactNode
  className?: string
  margin?: string
  tier?: GraphicsTier
}) {
  return (
    <SceneSlot poster={poster} className={`scene--screen ${className}`} margin={margin} tier={tier}>
      {({ lite }) => <GalaxyRBCanvas density={lite ? 0.8 : undefined} />}
    </SceneSlot>
  )
}
