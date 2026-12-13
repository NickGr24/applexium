import { type RefObject, useEffect, useRef } from 'react'
import { gsap } from './gsap'
import { useReducedMotion } from './useReducedMotion'

/**
 * Big display type leans a few degrees with scroll velocity and settles when
 * the page does. Affects only `.lean` elements inside the returned ref, only
 * while that block is on screen; never use it on body text.
 */
export function useLean<T extends HTMLElement>(max = 5): RefObject<T | null> {
  const ref = useRef<T | null>(null)
  const reduced = useReducedMotion()
  useEffect(() => {
    const el = ref.current
    if (!el || reduced) return
    const targets = el.querySelectorAll<HTMLElement>('.lean')
    if (!targets.length) return
    const set = gsap.quickSetter(targets, 'skewX', 'deg')
    let last = window.scrollY
    let lean = 0
    let live = false
    const tick = () => {
      const y = window.scrollY
      const v = y - last
      last = y
      const want = Math.max(-max, Math.min(max, v * -0.09))
      const next = lean + (want - lean) * 0.1
      if (Math.abs(next) < 0.01 && Math.abs(lean) < 0.01) return
      lean = Math.abs(next) < 0.01 ? 0 : next
      set(lean)
    }
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting === live) return
      live = entry.isIntersecting
      if (live) {
        last = window.scrollY
        gsap.ticker.add(tick)
      } else {
        gsap.ticker.remove(tick)
        lean = 0
        set(0)
      }
    })
    io.observe(el)
    return () => {
      io.disconnect()
      gsap.ticker.remove(tick)
      set(0)
    }
  }, [max, reduced])
  return ref
}
