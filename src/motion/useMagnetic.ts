import { type RefObject, useEffect } from 'react'
import { easeOut, gsap } from './gsap'
import { FINE_POINTER } from './useMedia'
import { useReducedMotion } from './useReducedMotion'

/**
 * Pointer attraction — the site's ONE magnetic implementation (`Pill` uses
 * it; reuse it for anything else that should lean toward the pointer). The
 * element leans by `pull` of the pointer's offset from its centre, and a
 * child matching `inner` (default `.pill__in`) a little further. Fine
 * pointers only; nothing is attached on touch or under reduced motion.
 */
export function useMagnetic<T extends HTMLElement>(ref: RefObject<T | null>, pull = 0.3, inner = '.pill__in'): void {
  const reduced = useReducedMotion()
  useEffect(() => {
    const el = ref.current
    if (!el || reduced || !matchMedia(FINE_POINTER).matches) return
    const label = el.querySelector<HTMLElement>(inner)
    const xTo = gsap.quickTo(el, 'x', { duration: 0.9, ease: easeOut })
    const yTo = gsap.quickTo(el, 'y', { duration: 0.9, ease: easeOut })
    const ixTo = label ? gsap.quickTo(label, 'x', { duration: 0.9, ease: easeOut }) : null
    const iyTo = label ? gsap.quickTo(label, 'y', { duration: 0.9, ease: easeOut }) : null
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      const ox = Number(gsap.getProperty(el, 'x')) || 0
      const oy = Number(gsap.getProperty(el, 'y')) || 0
      const dx = e.clientX - (r.left - ox + r.width / 2)
      const dy = e.clientY - (r.top - oy + r.height / 2)
      xTo(dx * pull)
      yTo(dy * pull)
      ixTo?.(dx * pull * 0.35)
      iyTo?.(dy * pull * 0.35)
    }
    const onLeave = () => {
      xTo(0)
      yTo(0)
      ixTo?.(0)
      iyTo?.(0)
    }
    el.addEventListener('pointermove', onMove)
    el.addEventListener('pointerleave', onLeave)
    return () => {
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerleave', onLeave)
      gsap.killTweensOf(label ? [el, label] : el)
      gsap.set(label ? [el, label] : el, { clearProps: 'transform' })
    }
  }, [ref, pull, inner, reduced])
}
