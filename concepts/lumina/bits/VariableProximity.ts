/**
 * React Bits — TextAnimations/VariableProximity, as a hook. The effect is the
 * original: each letter's `font-variation-settings` is interpolated between
 * two values by its distance to the pointer (gaussian falloff). The original
 * renders its letters through framer-motion, which is not installed and was
 * only used as a plain <span>; here the letters are the `.ch` spans the page's
 * own <Title> already renders, so one split serves the entrance and this.
 *
 * Differences that matter on this page:
 * - `roots()` may return several identical blocks (a product name is drawn
 *   twice, ink outside the arch and light inside); distances are measured on
 *   the first and written to every copy, so the two stay glyph-for-glyph
 *   aligned at the arch edge;
 * - the loop runs on the shared GSAP ticker, only on fine pointers, only while
 *   the block is near the viewport, and does nothing while the pointer and
 *   the page are still or the pointer is out of range: rects are read in one
 *   batch, then weights are written in one batch.
 */
import { type RefObject, useEffect } from 'react'
import { gsap, useReducedMotion } from '../../shared/motion'

type Range = readonly [number, number]

export function useVariableProximity(
  host: RefObject<HTMLElement | null>,
  roots: (host: HTMLElement) => HTMLElement[],
  {
    radius = 190,
    serif = [300, 620] as Range,
    sans = [500, 780] as Range,
    enabled = true,
  }: { radius?: number; serif?: Range; sans?: Range; enabled?: boolean } = {},
): void {
  const reduced = useReducedMotion()
  const [s0, s1] = serif
  const [g0, g1] = sans

  useEffect(() => {
    const el = host.current
    if (!el || reduced || !enabled || !matchMedia('(pointer: fine)').matches) return
    const blocks = roots(el)
    if (!blocks.length) return
    const sets = blocks.map((b) => Array.from(b.querySelectorAll<HTMLElement>('.ch')))
    const ref = sets[0]
    if (!ref.length) return
    const ranges = ref.map((ch) => (ch.closest('.serif') ? ([s0, s1] as const) : ([g0, g1] as const)))
    const active = new Set<number>()
    const centres = new Float32Array(ref.length * 2)

    let px = -1e5
    let py = -1e5
    let seenX = NaN
    let seenY = NaN
    let seenScroll = NaN
    const onMove = (e: PointerEvent) => {
      px = e.clientX
      py = e.clientY
    }

    const reset = () => {
      for (const i of active) for (const set of sets) set[i]?.style.removeProperty('font-variation-settings')
      active.clear()
    }

    const tick = () => {
      if (px === seenX && py === seenY && scrollY === seenScroll) return
      seenX = px
      seenY = py
      seenScroll = scrollY
      const box = blocks[0].getBoundingClientRect()
      if (px < box.left - radius || px > box.right + radius || py < box.top - radius || py > box.bottom + radius) {
        if (active.size) reset()
        return
      }
      for (let i = 0; i < ref.length; i++) {
        const r = ref[i].getBoundingClientRect()
        centres[i * 2] = r.left + r.width / 2
        centres[i * 2 + 1] = r.top + r.height / 2
      }
      for (let i = 0; i < ref.length; i++) {
        const d = Math.hypot(px - centres[i * 2], py - centres[i * 2 + 1])
        if (d >= radius) {
          if (active.has(i)) {
            active.delete(i)
            for (const set of sets) set[i]?.style.removeProperty('font-variation-settings')
          }
          continue
        }
        const k = Math.exp(-((d / (radius / 2)) ** 2) / 2)
        const [from, to] = ranges[i]
        const value = `'wght' ${(from + (to - from) * k).toFixed(1)}`
        active.add(i)
        for (const set of sets) if (set[i]) set[i].style.fontVariationSettings = value
      }
    }

    let running = false
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !running) {
          running = true
          window.addEventListener('pointermove', onMove, { passive: true })
          gsap.ticker.add(tick)
        } else if (!entry.isIntersecting && running) {
          running = false
          window.removeEventListener('pointermove', onMove)
          gsap.ticker.remove(tick)
          reset()
        }
      },
      { rootMargin: '10% 0px' },
    )
    io.observe(el)
    return () => {
      io.disconnect()
      window.removeEventListener('pointermove', onMove)
      gsap.ticker.remove(tick)
      reset()
    }
    // `roots` is a module-level function at every call site.
  }, [host, roots, radius, s0, s1, g0, g1, enabled, reduced])
}
