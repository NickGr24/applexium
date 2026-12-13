/** Scroll progress of the closing section, read every frame by FinalRays'
 * `intensity` uniform. Lives in its own module so Page.tsx can write to it
 * without statically importing the (lazy) scenes chunk. */
export const finalRaysIntensity = { current: 0.35 }
