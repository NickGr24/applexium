import { type RefObject, useEffect, useRef } from 'react'
import { ScrollTrigger } from './gsap'
import { useReducedMotion } from './useReducedMotion'

/**
 * Scroll progress (0..1) of an element, written to a CSS custom property on
 * it — the cheapest way to drive parallax and scrubbed states from CSS:
 *
 *   const ref = useScrollVar<HTMLElement>('--p')
 *   .thing { translate: 0 calc((var(--p, 0.5) - 0.5) * -12vh); }
 *
 * ALWAYS give the var a fallback in CSS equal to the settled value: the
 * property is not set on the server, with JavaScript off, or under reduced
 * motion (it is removed again then), so the fallback IS the still state.
 * `start` / `end` are ScrollTrigger positions; the default spans the
 * element's whole pass through the viewport.
 */
export function useScrollVar<T extends HTMLElement>(
  name = '--p',
  { start = 'top bottom', end = 'bottom top' }: { start?: string; end?: string } = {},
): RefObject<T | null> {
  const ref = useRef<T | null>(null)
  const reduced = useReducedMotion()
  useEffect(() => {
    const el = ref.current
    if (!el || reduced) return
    const write = (self: ScrollTrigger) => el.style.setProperty(name, self.progress.toFixed(4))
    const st = ScrollTrigger.create({ trigger: el, start, end, onUpdate: write, onRefresh: write })
    write(st)
    return () => {
      st.kill()
      el.style.removeProperty(name)
    }
  }, [name, start, end, reduced])
  return ref
}
