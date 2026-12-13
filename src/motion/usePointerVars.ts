import { type RefObject, useEffect, useRef } from 'react'
import { gsap } from './gsap'
import { useReducedMotion } from './useReducedMotion'

/**
 * Pointer position as CSS variables --mx / --my (-1..1 across the viewport)
 * on the element, eased on the GSAP ticker, for depth parallax in CSS:
 *
 *   translate: calc(var(--mx, 0) * 12px) calc(var(--my, 0) * 8px);
 *
 * Fine pointers only, never under reduced motion, and only while the element
 * is on screen (the ticker callback is removed otherwise).
 */
export function usePointerVars<T extends HTMLElement>(): RefObject<T | null> {
  const ref = useRef<T | null>(null)
  const reduced = useReducedMotion()
  useEffect(() => {
    const el = ref.current
    if (!el || reduced || !matchMedia('(pointer: fine)').matches) return
    const target = { x: 0, y: 0 }
    const now = { x: 0, y: 0 }
    const onMove = (e: PointerEvent) => {
      target.x = (e.clientX / innerWidth) * 2 - 1
      target.y = (e.clientY / innerHeight) * 2 - 1
    }
    const tick = () => {
      if (Math.abs(target.x - now.x) < 0.0005 && Math.abs(target.y - now.y) < 0.0005) return
      now.x += (target.x - now.x) * 0.08
      now.y += (target.y - now.y) * 0.08
      el.style.setProperty('--mx', now.x.toFixed(4))
      el.style.setProperty('--my', now.y.toFixed(4))
    }
    let live = false
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting === live) return
      live = entry.isIntersecting
      if (live) {
        window.addEventListener('pointermove', onMove, { passive: true })
        gsap.ticker.add(tick)
      } else {
        window.removeEventListener('pointermove', onMove)
        gsap.ticker.remove(tick)
      }
    })
    io.observe(el)
    return () => {
      io.disconnect()
      window.removeEventListener('pointermove', onMove)
      gsap.ticker.remove(tick)
      el.style.removeProperty('--mx')
      el.style.removeProperty('--my')
    }
  }, [reduced])
  return ref
}
