/**
 * Atoms of the Colonadă fork: the palette context, the pill with its magnetic
 * pull, lettering that enters through masks, the custom cursor and a
 * scroll-velocity lean. Everything here is inert under reduced motion and on
 * coarse pointers where it is pointer-driven.
 */
import {
  type CSSProperties,
  Fragment,
  type ReactNode,
  type RefObject,
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import { easeOut, gsap, useReducedMotion } from '../shared/motion'
import { PALETTES, type Palette } from '../shared/palettes'

export const PalContext = createContext<Palette>(PALETTES.perla)
export const usePal = () => useContext(PalContext)

const FINE = '(hover: hover) and (pointer: fine)'

export function useMedia(query: string): boolean {
  const [hit, setHit] = useState(() => typeof window !== 'undefined' && matchMedia(query).matches)
  useEffect(() => {
    const m = matchMedia(query)
    const on = () => setHit(m.matches)
    on()
    m.addEventListener('change', on)
    return () => m.removeEventListener('change', on)
  }, [query])
  return hit
}

/* ------------------------------------------------------------------ pills */

export function Arrow() {
  return (
    <svg className="arrow" viewBox="0 0 12 12" width="11" height="11" aria-hidden="true">
      <path d="M2 2 L10 10 M10 3.5 V10 H3.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  )
}

/** Two arrows in one small window: on hover the first leaves down-right and
 * the second arrives from up-left, so the arrow travels its own direction. */
export function ArrowSwap() {
  return (
    <span className="swap" aria-hidden="true">
      <Arrow />
      <Arrow />
    </span>
  )
}

/** Pointer attraction for a pill: the pill leans toward the pointer and its
 * label a little further. Fine pointers only. */
export function useMagnetic<T extends HTMLElement>(ref: RefObject<T | null>, pull = 0.3): void {
  const reduced = useReducedMotion()
  useEffect(() => {
    const el = ref.current
    if (!el || reduced || !matchMedia(FINE).matches) return
    const inner = el.querySelector<HTMLElement>('.pill__in')
    const xTo = gsap.quickTo(el, 'x', { duration: 0.9, ease: easeOut })
    const yTo = gsap.quickTo(el, 'y', { duration: 0.9, ease: easeOut })
    const ixTo = inner ? gsap.quickTo(inner, 'x', { duration: 0.9, ease: easeOut }) : null
    const iyTo = inner ? gsap.quickTo(inner, 'y', { duration: 0.9, ease: easeOut }) : null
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
      gsap.killTweensOf(inner ? [el, inner] : el)
      gsap.set(inner ? [el, inner] : el, { clearProps: 'transform' })
    }
  }, [ref, pull, reduced])
}

export function Pill({
  href,
  tone = 'ink',
  children,
  className = '',
  tabIndex,
  cursor,
}: {
  href: string
  tone?: 'ink' | 'light' | 'line'
  children: ReactNode
  className?: string
  tabIndex?: number
  /** A word the cursor carries while it is over this pill. */
  cursor?: string
}) {
  const ref = useRef<HTMLAnchorElement>(null)
  useMagnetic(ref)
  return (
    <a ref={ref} className={`pill pill--${tone} ${className}`} href={href} tabIndex={tabIndex} data-cursor={cursor}>
      <span className="pill__in">
        {children}
        <ArrowSwap />
      </span>
    </a>
  )
}

/* -------------------------------------------------------------- lettering */

export type LetteringMode = 'rise' | 'fall' | 'chars' | 'depth' | 'slide'

function words(text: string, chars: boolean, base: number): ReactNode {
  return text.split(' ').map((word, i) => (
    <Fragment key={`${base}-${i}`}>
      <span className="lw">
        <span className="lw__i">
          {chars
            ? [...word].map((ch, j) => (
                <span className="lc" key={j}>
                  {ch}
                </span>
              ))
            : word}
        </span>
      </span>{' '}
    </Fragment>
  ))
}

/**
 * A two-register title (`lead` grotesk, `tail` italic serif) that enters the
 * first time it is seen. Each section picks its own choreography:
 *  rise  — words come up through their masks
 *  fall  — words come down through their masks, last word first
 *  chars — characters come up through word masks with a small turn
 *  depth — words arrive along Z, from in front of the camera
 *  slide — the grotesk rises, the italic slides in along the baseline
 * The masks are padded for comma-below diacritics and the italic's overhang.
 * Start states are set by script, so the title is simply there without it.
 */
export function Lettering({
  as: Tag = 'h2',
  className = 'h2',
  lead,
  tail,
  mode = 'rise',
  id,
}: {
  as?: 'h2' | 'h3' | 'p'
  className?: string
  lead: string
  tail?: string
  mode?: LetteringMode
  id?: string
}) {
  const ref = useRef<HTMLHeadingElement & HTMLParagraphElement>(null)
  const reduced = useReducedMotion()
  const chars = mode === 'chars'

  useLayoutEffect(() => {
    const el = ref.current
    if (!el || reduced) return
    if (mode === 'depth') el.classList.add('is-open')
    const ctx = gsap.context(() => {
      const st = { trigger: el, start: 'top 90%', once: true }
      const all = el.querySelectorAll('.lw__i')
      if (mode === 'rise') {
        gsap.from(all, { yPercent: 120, duration: 1.25, ease: easeOut, stagger: 0.07, scrollTrigger: st })
      } else if (mode === 'fall') {
        gsap.from(all, {
          yPercent: -120,
          duration: 1.25,
          ease: easeOut,
          stagger: { each: 0.07, from: 'end' },
          scrollTrigger: st,
        })
      } else if (mode === 'chars') {
        gsap.from(el.querySelectorAll('.lc'), {
          yPercent: 125,
          rotate: 9,
          duration: 1.05,
          ease: easeOut,
          stagger: 0.022,
          scrollTrigger: st,
        })
      } else if (mode === 'depth') {
        gsap.from(all, {
          scale: 1.8,
          opacity: 0,
          duration: 1.5,
          ease: easeOut,
          stagger: 0.09,
          scrollTrigger: st,
        })
      } else {
        gsap.from(el.querySelectorAll('.lt--lead .lw__i'), {
          yPercent: 120,
          duration: 1.2,
          ease: easeOut,
          stagger: 0.07,
          scrollTrigger: st,
        })
        gsap.from(el.querySelectorAll('.lt--tail .lw__i'), {
          xPercent: -105,
          duration: 1.5,
          ease: easeOut,
          stagger: 0.1,
          delay: 0.18,
          scrollTrigger: st,
        })
      }
    }, el)
    return () => {
      ctx.revert()
      el.classList.remove('is-open')
    }
  }, [mode, reduced])

  return (
    <Tag ref={ref} id={id} className={`lettering ${className}`} aria-label={tail ? `${lead} ${tail}` : lead}>
      <span aria-hidden="true">
        <span className="lt--lead">{words(lead, chars, 0)}</span>
        {tail ? <em className="serif lt--tail">{words(tail, chars, 1)}</em> : null}
      </span>
    </Tag>
  )
}

/** The two registers without any motion, for places where the parent scene
 * moves the whole sentence. */
export function Duo({ lead, tail }: { lead: string; tail: string }) {
  return (
    <>
      {lead} <em className="serif">{tail}</em>
    </>
  )
}

/* ----------------------------------------------------------------- cursor */

/**
 * A dot and a trailing ring. Over anything interactive the ring grows; over
 * an element with `data-cursor="…"` it becomes a disc carrying that word
 * (always a string from the content). `data-cursor-drag` shows the drag mark.
 * Drawn with `difference` so it reads on the pearl wall and on the night sky
 * alike. Fine pointers only, never under reduced motion: otherwise the native
 * cursor is left alone.
 */
export function Cursor() {
  const reduced = useReducedMotion()
  const fine = useMedia(FINE)
  const root = useRef<HTMLDivElement>(null)
  const dot = useRef<HTMLSpanElement>(null)
  const ring = useRef<HTMLSpanElement>(null)
  const label = useRef<HTMLSpanElement>(null)
  const on = fine && !reduced

  useEffect(() => {
    const el = root.current
    if (!on || !el || !dot.current || !ring.current || !label.current) return
    const html = document.documentElement
    html.classList.add('has-cursor')
    const dx = gsap.quickTo(dot.current, 'x', { duration: 0.12, ease: easeOut })
    const dy = gsap.quickTo(dot.current, 'y', { duration: 0.12, ease: easeOut })
    const rx = gsap.quickTo(ring.current, 'x', { duration: 0.55, ease: easeOut })
    const ry = gsap.quickTo(ring.current, 'y', { duration: 0.55, ease: easeOut })
    let seen = false
    let state = ''
    const text = label.current
    const setState = (next: string, word = '') => {
      if (next === state && text.textContent === word) return
      state = next
      el.dataset.state = next
      if (word) text.textContent = word
    }
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      if (!seen) {
        seen = true
        gsap.set([dot.current, ring.current], { x: e.clientX, y: e.clientY })
        el.classList.add('is-on')
      }
      dx(e.clientX)
      dy(e.clientY)
      rx(e.clientX)
      ry(e.clientY)
      const target = e.target as Element | null
      const worded = target?.closest<HTMLElement>('[data-cursor]')
      if (worded?.dataset.cursor) return setState('word', worded.dataset.cursor)
      if (target?.closest('[data-cursor-drag]')) return setState('drag')
      if (target?.closest('a, button, [role="button"], summary')) return setState('link')
      setState('')
    }
    const onDown = () => el.classList.add('is-down')
    const onUp = () => el.classList.remove('is-down')
    const onLeave = () => el.classList.remove('is-on')
    const onEnter = () => seen && el.classList.add('is-on')
    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerdown', onDown, { passive: true })
    window.addEventListener('pointerup', onUp, { passive: true })
    html.addEventListener('pointerleave', onLeave)
    html.addEventListener('pointerenter', onEnter)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointerup', onUp)
      html.removeEventListener('pointerleave', onLeave)
      html.removeEventListener('pointerenter', onEnter)
      html.classList.remove('has-cursor')
    }
  }, [on])

  if (!on) return null
  return (
    <div className="cur" ref={root} aria-hidden="true">
      <span className="cur__ring" ref={ring}>
        <span className="cur__disc">
          <span className="cur__word" ref={label} />
          <span className="cur__drag">
            <i />
            <i />
          </span>
        </span>
      </span>
      <span className="cur__dot" ref={dot}>
        <i />
      </span>
    </div>
  )
}

/* ---------------------------------------------------------- velocity lean */

/**
 * Big display type leans a few degrees with scroll velocity and settles when
 * the page does. Only `.lean` elements inside `ref`, only while the block is
 * on screen; never on body text.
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

export type Vars = CSSProperties & Record<`--${string}`, string | number>
