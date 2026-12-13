/**
 * Noapte for the shaders: the RGB triples (0..1) and settings each WebGL sky
 * is drawn with. The CSS side of the same skies — the posters — is
 * `--sky-*` in src/styles/tokens.css; change a sky in both places.
 *
 * Everything here is a MODULE CONSTANT on purpose: the OGL canvases compare
 * props by identity in their effect dependencies, so an array written inline
 * at a call site would rebuild the WebGL context on every parent render.
 */

export type Rgb = readonly [number, number, number]

/** The skies a window can open onto. `air` is the hero's atmosphere, `sun`
 * the last room's; the other three belong to the products. */
export type SkyKey = 'air' | 'legalia' | 'precedentia' | 'emmi' | 'sun'

export type ProductKey = 'legalia' | 'precedentia' | 'emmi'

/** Settings for an Iridescence sky (see scenes/IridescenceCanvas.tsx). */
export type IridescenceSky = {
  /** Shader tint and the colour it washes toward. */
  color: Rgb
  base: Rgb
  /** 0 = only `base`, 1 = the raw folds. */
  blend: number
  /** 1 = the stock rainbow; lower mutes the hues so `color` decides. */
  chroma: number
  speed: number
  /** Seconds added to the clock so two skies never show the same frame. */
  timeOffset: number
}

export const IRIDESCENCE: Record<'air' | 'legalia' | 'sun', IridescenceSky> = {
  air: { color: [0.42, 0.6, 1.0], base: [0.07, 0.13, 0.36], blend: 0.5, chroma: 0.3, speed: 0.24, timeOffset: 0 },
  legalia: { color: [0.62, 0.5, 1.0], base: [0.2, 0.13, 0.5], blend: 0.6, chroma: 1, speed: 0.3, timeOffset: 37 },
  sun: { color: [0.56, 0.62, 1.0], base: [0.1, 0.16, 0.5], blend: 0.38, chroma: 0.4, speed: 0.28, timeOffset: 91 },
}

/** Emmi's threads are drawn in light itself over its blue sky. */
export const THREAD_COLOR: Rgb = [1, 1, 1]

/** Precedentia's stars: colourless, slow, over the dusk poster. */
export const GALAXY = {
  density: 1.1,
  glowIntensity: 0.3,
  saturation: 0,
  hueShift: 140,
  speed: 0.45,
  twinkleIntensity: 0.45,
  rotationSpeed: 0.015,
} as const

/** Which sky a product's window opens onto. */
export const PRODUCT_SKY: Record<ProductKey, SkyKey> = {
  legalia: 'legalia',
  precedentia: 'precedentia',
  emmi: 'emmi',
}
