import { type RefObject, useLayoutEffect, useRef } from 'react'
import { alreadySeen, entranceDelay, useServerPainted } from '../../motion/firstLoad'
import { easeOut, gsap } from '../../motion/gsap'
import { useReducedMotion } from '../../motion/useReducedMotion'

/**
 * Staged arrival for the people pages. Inside the returned ref, every element
 * carrying `data-arrive="<seconds>"` enters once, the first time it is seen,
 * after that many seconds:
 *  - a `.portrait` rises out of the floor (its arch is unveiled from the
 *    bottom up while the picture settles back from a step closer, never
 *    more than the 1.06 a photograph of a person is allowed);
 *  - anything else lifts and fades in.
 *
 * Start states are set here, by script: the server HTML, a visitor without
 * JavaScript and reduced motion all keep the settled composition, and what
 * the visitor is already looking at when the page hydrates is left alone. At
 * the top of a page mounted by a client-side navigation the arrival waits
 * for the curtain.
 */
export function useArrival<T extends HTMLElement>(): RefObject<T | null> {
  const ref = useRef<T | null>(null)
  const reduced = useReducedMotion()
  const painted = useServerPainted()

  useLayoutEffect(() => {
    const root = ref.current
    if (!root || reduced) return
    const ctx = gsap.context(() => {
      root.querySelectorAll<HTMLElement>('[data-arrive]').forEach((el) => {
        if (alreadySeen(el, painted)) return
        const wait = entranceDelay(el, painted)
        const delay = wait + Number(el.dataset.arrive || 0)
        const scrollTrigger = wait ? undefined : { trigger: el, start: 'top 90%', once: true }
        if (el.classList.contains('portrait')) {
          gsap.fromTo(
            el,
            { clipPath: 'inset(100% 0% 0% 0%)' },
            { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.5, ease: easeOut, delay, scrollTrigger, clearProps: 'clipPath' },
          )
          gsap.from(el.querySelector('img'), {
            scale: 1.06,
            duration: 2.2,
            ease: easeOut,
            delay,
            scrollTrigger,
            clearProps: 'transform',
          })
        } else {
          gsap.from(el, { y: 22, opacity: 0, duration: 1.2, ease: easeOut, delay, scrollTrigger, clearProps: 'transform,opacity' })
        }
      })
    }, root)
    return () => ctx.revert()
  }, [reduced, painted])

  return ref
}
