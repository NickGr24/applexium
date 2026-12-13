/**
 * The six WebGL layers of «Fir», each a ready React Bits shader with only
 * palette and parameters changed. Everything here is reached through
 * `React.lazy()` from Page.tsx, so ogl and the shaders stay out of the first
 * paint, and each one is mounted by <Scene> only while it is near the
 * viewport.
 *
 * Array props are module constants on purpose: the OGL canvases list every
 * prop in their effect deps (ported verbatim from React Bits), so an inline
 * array would rebuild the GL context on each parent render.
 */
import { GalaxyRBCanvas } from '../../../src/scenes/GalaxyRBCanvas'
import { ThreadsCanvas } from '../../../src/scenes/ThreadsCanvas'
import DarkVeil from './DarkVeil'
import { finalRaysIntensity } from './intensity'
import LightRays from './LightRays'

const ICE = '#CFF3FF'
/** #CFF3FF normalised for Threads' `uColor`. */
const ICE_RGB: [number, number, number] = [0.812, 0.953, 1]
const DPR = typeof window === 'undefined' ? 1 : Math.min(window.devicePixelRatio || 1, 1.5)

/** Raking down-left across the frame, along the channel lines. */
const HERO_AIM = [-0.82, 1] as const

/** Hero: the one dominant light, entering from the top-right. */
export function HeroRays() {
  return (
    <LightRays
      raysOrigin="top-right"
      direction={HERO_AIM}
      raysColor={ICE}
      raysSpeed={0.55}
      lightSpread={1.25}
      rayLength={2.4}
      fadeDistance={1.4}
      saturation={1}
      followMouse
      mouseInfluence={0.07}
      noiseAmount={0.08}
      distortion={0.03}
    />
  )
}

/** Closing scene: the same light returns from straight above. */
export function FinalRays() {
  return (
    <LightRays
      raysOrigin="top-center"
      raysColor={ICE}
      raysSpeed={0.5}
      lightSpread={0.7}
      rayLength={1.5}
      fadeDistance={1}
      followMouse
      mouseInfluence={0.05}
      noiseAmount={0.08}
      distortion={0.02}
      intensityRef={finalRaysIntensity}
    />
  )
}

/** Emmi: many threads, one direction. */
export function EmmiThreads() {
  return <ThreadsCanvas color={ICE_RGB} amplitude={1.35} distance={0.18} dpr={DPR} />
}

/** Legalia: a slow indigo veil. */
export function LegaliaVeil() {
  return (
    <DarkVeil
      color="#3D4BFF"
      speed={0.35}
      scale={1.15}
      flow={0.9}
      warp={0.25}
      brightness={0.85}
      sheen={0.25}
      glow={0.35}
      grain={0.04}
      quality={0.5}
      mouseInteraction={false}
      intro={false}
      dpr={DPR}
    />
  )
}

const GALAXY_FOCAL: [number, number] = [0.72, 0.42]
const GALAXY_ROTATION: [number, number] = [1, 0]

/** Precedentia: the corpus as a field of points. */
export function PrecedentiaGalaxy() {
  return (
    <GalaxyRBCanvas
      focal={GALAXY_FOCAL}
      rotation={GALAXY_ROTATION}
      density={1.15}
      hueShift={215}
      saturation={0.18}
      glowIntensity={0.3}
      twinkleIntensity={0.35}
      rotationSpeed={0.04}
      starSpeed={0.35}
      speed={0.6}
      mouseInteraction={false}
      mouseRepulsion={false}
      dpr={DPR}
    />
  )
}

const STARS_FOCAL: [number, number] = [0.5, 0.5]

/** Manifesto: a sparse, colourless far layer — depth, not decoration. */
export function FarStars() {
  return (
    <GalaxyRBCanvas
      focal={STARS_FOCAL}
      rotation={GALAXY_ROTATION}
      density={1.35}
      hueShift={215}
      saturation={0.1}
      glowIntensity={0.12}
      twinkleIntensity={0.25}
      rotationSpeed={0.015}
      starSpeed={0.12}
      speed={0.4}
      mouseInteraction={false}
      mouseRepulsion={false}
      dpr={DPR}
    />
  )
}
