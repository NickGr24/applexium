/**
 * Motion plumbing shared by the three concepts. It follows the rules the live
 * site already keeps (CLAUDE.md, "Motion conventions"), so the winning concept
 * can be ported without re-deriving them:
 *
 * - one easing curve (`easeOut`, same bezier as --ease-out);
 * - full-viewport stages are CSS `position: sticky` scrubbed by ScrollTrigger,
 *   never a GSAP `pin`;
 * - `prefers-reduced-motion` means the settled state, not a shorter tween;
 * - WebGL mounts lazily and only while its section is near the viewport.
 */
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { type ReactNode, Suspense, useEffect, useRef, useState } from 'react'
import { easeOut } from '../../src/motion/ease'
import { useReducedMotion } from '../../src/motion/useReducedMotion'

gsap.registerPlugin(ScrollTrigger)

export { easeOut, gsap, ScrollTrigger, useReducedMotion }

/** Lenis smooth scroll driven by the GSAP ticker; a no-op under reduced motion. */
export function useSmoothScroll(): void {
  const reduced = useReducedMotion()
  useEffect(() => {
    if (reduced) return
    const lenis = new Lenis({ lerp: 0.12 })
    lenis.on('scroll', ScrollTrigger.update)
    const raf = (time: number) => lenis.raf(time * 1000)
    gsap.ticker.add(raf)
    gsap.ticker.lagSmoothing(0)
    // In-page anchors go through Lenis so they ease instead of jumping.
    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[href^="#"]')
      if (!a) return
      const target = a.getAttribute('href')!
      if (target.length < 2 || !document.querySelector(target)) return
      e.preventDefault()
      lenis.scrollTo(target, { offset: 0 })
    }
    document.addEventListener('click', onClick)
    return () => {
      document.removeEventListener('click', onClick)
      gsap.ticker.remove(raf)
      lenis.destroy()
    }
  }, [reduced])
}

/** True while the element is within `margin` of the viewport. */
export function useNearViewport<T extends HTMLElement>(margin = '25% 0px'): [React.RefObject<T | null>, boolean] {
  const ref = useRef<T | null>(null)
  const [near, setNear] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([entry]) => setNear(entry.isIntersecting), { rootMargin: margin })
    io.observe(el)
    return () => io.disconnect()
  }, [margin])
  return [ref, near]
}

function supportsWebGL(): boolean {
  try {
    return document.createElement('canvas').getContext('webgl2') !== null
  } catch {
    return false
  }
}

/**
 * Poster-first WebGL slot. `poster` is always rendered (it is the whole visual
 * for reduced-motion visitors, no-WebGL devices and the gap before the first
 * frame); `children` — a React.lazy() canvas — mounts only once the page has
 * loaded and the slot is near the viewport, and unmounts when it scrolls away,
 * so no more than the scenes actually on screen hold a GL context.
 */
export function Scene({
  poster,
  children,
  className = '',
  margin,
}: {
  poster: ReactNode
  children: ReactNode
  className?: string
  margin?: string
}) {
  const reduced = useReducedMotion()
  const [ref, near] = useNearViewport<HTMLDivElement>(margin)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    if (reduced || !supportsWebGL()) return
    let idle = 0
    const arm = () => {
      idle = window.setTimeout(() => setReady(true), 120)
    }
    if (document.readyState === 'complete') arm()
    else window.addEventListener('load', arm, { once: true })
    return () => {
      window.removeEventListener('load', arm)
      window.clearTimeout(idle)
    }
  }, [reduced])

  return (
    <div ref={ref} className={`scene ${className}`} aria-hidden="true">
      <div className="scene__poster">{poster}</div>
      {ready && near && !reduced && (
        <Suspense fallback={null}>
          <div className="scene__canvas">{children}</div>
        </Suspense>
      )}
    </div>
  )
}

/**
 * Scroll progress (0..1) of an element through the viewport, written to a CSS
 * custom property on that element — the cheapest way to drive parallax from
 * CSS (`translate: 0 calc(var(--p) * -12vh)`). Stays at `rest` under reduced
 * motion. `start`/`end` are ScrollTrigger positions.
 */
export function useScrollVar<T extends HTMLElement>(
  name = '--p',
  { start = 'top bottom', end = 'bottom top', rest = 0.5 }: { start?: string; end?: string; rest?: number } = {},
): React.RefObject<T | null> {
  const ref = useRef<T | null>(null)
  const reduced = useReducedMotion()
  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (reduced) {
      el.style.setProperty(name, String(rest))
      return
    }
    const st = ScrollTrigger.create({
      trigger: el,
      start,
      end,
      onUpdate: (self) => el.style.setProperty(name, self.progress.toFixed(4)),
      onRefresh: (self) => el.style.setProperty(name, self.progress.toFixed(4)),
    })
    return () => st.kill()
  }, [name, start, end, rest, reduced])
  return ref
}

/**
 * Pointer position as CSS variables --mx / --my (-1..1) on the element, eased
 * on the GSAP ticker. Fine pointers only; nothing runs on touch or under
 * reduced motion.
 */
export function usePointerVars<T extends HTMLElement>(): React.RefObject<T | null> {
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
    window.addEventListener('pointermove', onMove, { passive: true })
    gsap.ticker.add(tick)
    return () => {
      window.removeEventListener('pointermove', onMove)
      gsap.ticker.remove(tick)
    }
  }, [reduced])
  return ref
}
