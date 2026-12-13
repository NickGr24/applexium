/**
 * Lumină — the small parts every room uses: the arrow, the magnetic pill, the
 * split title with its entrances, the sunlit arch, the cursor.
 */
import {
  type AnchorHTMLAttributes,
  type CSSProperties,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
} from 'react'
import { easeOut, gsap, useReducedMotion } from '../shared/motion'
import GlassSurface from './bits/GlassSurface'
import { useVariableProximity } from './bits/VariableProximity'

/* ------------------------------------------------------------------ arrow */

export function Arrow() {
  return (
    <svg className="arrow" viewBox="0 0 12 12" width="11" height="11" aria-hidden="true">
      <path d="M2 2 L10 10 M10 3.5 V10 H3.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  )
}

/* ------------------------------------------------------------------- pill */

/**
 * The pill has weight: on a fine pointer it is drawn toward the cursor and its
 * label a little further, then let go on the page's one easing curve. The
 * arrow's own answer to the hover is CSS (it leaves through the corner and
 * comes back in from the opposite one).
 */
export function Pill({
  tone = 'ink',
  className = '',
  children,
  ...rest
}: { tone?: 'ink' | 'light' | 'line' } & AnchorHTMLAttributes<HTMLAnchorElement>) {
  const ref = useRef<HTMLAnchorElement>(null)
  const reduced = useReducedMotion()

  useEffect(() => {
    const el = ref.current
    if (!el || reduced || !matchMedia('(pointer: fine)').matches) return
    const inner = el.querySelector<HTMLElement>('.pill__in')
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      const dx = e.clientX - (r.left + r.width / 2)
      const dy = e.clientY - (r.top + r.height / 2)
      gsap.to(el, { x: dx * 0.24, y: dy * 0.36, duration: 0.7, ease: easeOut, overwrite: 'auto' })
      if (inner) gsap.to(inner, { x: dx * 0.1, y: dy * 0.12, duration: 0.7, ease: easeOut, overwrite: 'auto' })
    }
    const onLeave = () => {
      gsap.to(el, { x: 0, y: 0, duration: 1.1, ease: easeOut, overwrite: 'auto' })
      if (inner) gsap.to(inner, { x: 0, y: 0, duration: 1.1, ease: easeOut, overwrite: 'auto' })
    }
    el.addEventListener('pointermove', onMove)
    el.addEventListener('pointerleave', onLeave)
    return () => {
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerleave', onLeave)
      gsap.killTweensOf(inner ? [el, inner] : el)
      gsap.set(inner ? [el, inner] : el, { clearProps: 'transform' })
    }
  }, [reduced])

  return (
    <a ref={ref} className={`pill pill--${tone} ${className}`} {...rest}>
      <span className="pill__in">
        {children}
        <span className="pill__arrow" aria-hidden="true">
          <Arrow />
          <Arrow />
        </span>
      </span>
    </a>
  )
}

/* ------------------------------------------------------------------ title */

function Word({ text }: { text: string }) {
  return (
    <span className="wd">
      <span className="wd__in">
        {Array.from(text).map((ch, i) => (
          <span className="ch" key={i}>
            {ch}
          </span>
        ))}
      </span>
    </span>
  )
}

/** Words as masks, letters as spans; the string itself is never changed. */
export function Split({ text }: { text: string }) {
  const words = text.split(' ')
  return (
    <>
      {words.map((w, i) => (
        <span key={i}>
          <Word text={w} />
          {i < words.length - 1 ? ' ' : null}
        </span>
      ))}
    </>
  )
}

/**
 * How a title comes in. One per room, so the page never repeats an entrance:
 * rise — words up through their masks, in reading order;
 * cascade — letters up, a ripple along the line;
 * drop — letters down from above, one after another (the Process sequence);
 * tilt — words swing up from a lean;
 * spread — letters up from the middle outward;
 * reverse — words up, last word first;
 * wipe — the line is uncovered left to right, like a shadow leaving it.
 */
export type Fx = 'rise' | 'cascade' | 'drop' | 'tilt' | 'spread' | 'reverse' | 'wipe' | 'none'

const SELF = (el: HTMLElement) => [el]

export function Title({
  lead,
  tail,
  fx = 'rise',
  as: Tag = 'h2',
  className = 'h2',
  id,
  start = 'top 88%',
  brk = false,
}: {
  lead: string
  tail: string
  fx?: Fx
  as?: 'h2' | 'h3' | 'p'
  className?: string
  id?: string
  start?: string
  /** Put the italic register on its own line. */
  brk?: boolean
}) {
  const ref = useRef<HTMLHeadingElement & HTMLParagraphElement>(null)
  const reduced = useReducedMotion()

  useLayoutEffect(() => {
    const el = ref.current
    if (!el || reduced || fx === 'none') return
    const ctx = gsap.context(() => {
      const scrollTrigger = { trigger: el, start, once: true }
      const words = '.wd__in'
      const chars = '.ch'
      if (fx === 'rise') gsap.from(words, { yPercent: 140, duration: 1.25, stagger: 0.08, ease: easeOut, scrollTrigger })
      if (fx === 'reverse')
        gsap.from(words, { yPercent: 140, duration: 1.25, stagger: { each: 0.08, from: 'end' }, ease: easeOut, scrollTrigger })
      if (fx === 'tilt')
        gsap.from(words, {
          yPercent: 140,
          rotate: 9,
          transformOrigin: '0% 100%',
          duration: 1.35,
          stagger: 0.1,
          ease: easeOut,
          scrollTrigger,
        })
      if (fx === 'cascade') gsap.from(chars, { yPercent: 150, duration: 1.1, stagger: 0.022, ease: easeOut, scrollTrigger })
      if (fx === 'drop') gsap.from(chars, { yPercent: -150, duration: 1.1, stagger: 0.03, ease: easeOut, scrollTrigger })
      if (fx === 'spread')
        gsap.from(chars, { yPercent: 150, duration: 1.2, stagger: { each: 0.024, from: 'center' }, ease: easeOut, scrollTrigger })
      if (fx === 'wipe')
        gsap.fromTo(
          '.title__vis',
          { clipPath: 'inset(-12% 104% -24% -4%)', x: '-0.35em' },
          { clipPath: 'inset(-12% -4% -24% -4%)', x: 0, duration: 1.5, ease: easeOut, scrollTrigger },
        )
    }, el)
    return () => ctx.revert()
  }, [fx, reduced, start])

  useVariableProximity(ref, SELF)

  return (
    <Tag ref={ref} id={id} className={`title ${className}`}>
      <span className="sr-only">
        {lead} {tail}
      </span>
      <span className="title__vis" aria-hidden="true">
        <Split text={lead} />
        {brk ? <br /> : ' '}
        <em className="serif">
          <Split text={tail} />
        </em>
      </span>
    </Tag>
  )
}

/* ------------------------------------------------------------------- arch */

/**
 * One opening in the wall, lit by the page's sun (sundial.ts → --sun on the
 * enclosing [data-sun] room). Five cheap layers, all driven by transforms and
 * opacity: the cast shadow (a skewed gradient, hinged at the base), the fogged
 * opening, and for each half of the day a shadowed jamb on the side away from
 * the sun with a warm lit rim on the side facing it.
 */
export function Arch({ className = '', style }: { className?: string; style?: CSSProperties }) {
  return (
    <span className={`arch ${className}`} style={style}>
      <i className="arch__cast" />
      <i className="arch__fill" />
      <i className="arch__edge arch__edge--am" />
      <i className="arch__edge arch__edge--pm" />
    </span>
  )
}

/** A shaft of light raking the wall at the sun's angle. */
export function Shaft({ className = '' }: { className?: string }) {
  return <i className={`shaft ${className}`} />
}

/* ----------------------------------------------------------------- cursor */

/**
 * A dot and a trailing ring. Over anything interactive the ring opens; over a
 * link that carries `data-cursor` it becomes a small ink pill with that word
 * (always a string from the content); over an open product window
 * (`data-lens`) it becomes an arch of glass that refracts the sky behind it.
 * Fine pointers without reduced motion only — everyone else keeps the native
 * cursor, which is hidden only while this one is being drawn.
 */
export function Cursor() {
  const root = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()

  useEffect(() => {
    const el = root.current
    if (!el || reduced || !matchMedia('(pointer: fine)').matches) return
    const dot = el.querySelector<HTMLElement>('.cur__dot')!
    const ring = el.querySelector<HTMLElement>('.cur__ring')!
    const word = el.querySelector<HTMLElement>('.cur__word span')!
    const html = document.documentElement

    const dotX = gsap.quickTo(dot, 'x', { duration: 0.14, ease: easeOut })
    const dotY = gsap.quickTo(dot, 'y', { duration: 0.14, ease: easeOut })
    const ringX = gsap.quickTo(ring, 'x', { duration: 0.55, ease: easeOut })
    const ringY = gsap.quickTo(ring, 'y', { duration: 0.55, ease: easeOut })

    let on = false
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return
      if (!on) {
        on = true
        gsap.set([dot, ring], { x: e.clientX, y: e.clientY })
        el.classList.add('is-on')
        html.classList.add('has-cursor')
      }
      dotX(e.clientX)
      dotY(e.clientY)
      ringX(e.clientX)
      ringY(e.clientY)
    }
    const onOver = (e: PointerEvent) => {
      const t = e.target as Element | null
      if (!t?.closest) return
      const link = t.closest('a, button, [role="button"]')
      const carrier = t.closest<HTMLElement>('[data-cursor]')
      const label = carrier?.dataset.cursor ?? ''
      const lens = !link && !!t.closest('[data-lens]')
      if (label) word.textContent = label
      el.classList.toggle('is-word', !!label)
      el.classList.toggle('is-link', !!link && !label)
      el.classList.toggle('is-lens', lens)
      el.classList.toggle('is-light', t.closest<HTMLElement>('[data-tone]')?.dataset.tone === 'light')
    }
    const onLeave = () => {
      on = false
      el.classList.remove('is-on')
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    document.addEventListener('pointerover', onOver, { passive: true })
    html.addEventListener('pointerleave', onLeave)
    return () => {
      window.removeEventListener('pointermove', onMove)
      document.removeEventListener('pointerover', onOver)
      html.removeEventListener('pointerleave', onLeave)
      html.classList.remove('has-cursor')
      el.classList.remove('is-on', 'is-word', 'is-link', 'is-lens', 'is-light')
    }
  }, [reduced])

  return (
    <div className="cur" ref={root} aria-hidden="true">
      <div className="cur__ring">
        <i className="cur__circle" />
        <div className="cur__lens">
          <GlassSurface shape="arch" distortionScale={-120} borderWidth={0.12} blur={9} displace={0.4} />
        </div>
        <div className="cur__word">
          <span />
        </div>
      </div>
      <div className="cur__dot">
        <i />
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ rooms */

/**
 * A room that waits while the next one rises over it through an arch.
 *
 * The room is `position: sticky` inside this wrapper, stuck once its own
 * bottom edge reaches the bottom of the viewport (so a room taller than the
 * screen is read to its end first). The wrapper is longer than the room by one
 * viewport (plus `dwell`), and whatever follows is pulled up by that viewport
 * (`.rise`), so it travels over the waiting room with its arched top edge.
 * When the wrapper ends the room is fully covered and scrolls away with it —
 * nothing stays stuck under the page. No GSAP pin anywhere.
 *
 * `--cover` (0..1, how far the next room has come) is written on the wrapper
 * for the room's own answer: it sinks back and dims a little. `onCovered`
 * lets a room drop its WebGL while it is hidden.
 */
export function Hold({
  children,
  className = '',
  dwell = 0,
  long = false,
  rise = false,
  onCovered,
}: {
  children: ReactNode
  className?: string
  /** Extra scroll, in vh, during which the room simply stands before the next one starts over it. */
  dwell?: number
  /**
   * Keep the room waiting for 220vh instead of 100: for a successor that is a
   * sticky stage of its own (the final arch opens over the waiting room).
   */
  long?: boolean
  /** This wrapper itself rises over the previous room. */
  rise?: boolean
  onCovered?: (covered: boolean) => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  const cb = useRef(onCovered)
  cb.current = onCovered

  useEffect(() => {
    const el = ref.current
    const room = el?.firstElementChild as HTMLElement | null
    if (!el || !room || reduced) return
    el.classList.add('is-live')
    const measure = () => el.style.setProperty('--room-h', `${room.offsetHeight}px`)
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(room)
    let covered = false
    const st = gsap.context(() => {
      // The wrapper's bottom is one viewport below the top of the next room.
      const set = (p: number) => {
        el.style.setProperty('--cover', p.toFixed(4))
        const now = p > 0.995
        if (now !== covered) {
          covered = now
          cb.current?.(now)
        }
      }
      gsap.timeline({
        scrollTrigger: {
          trigger: el,
          start: long ? 'bottom 320%' : 'bottom 200%',
          end: long ? 'bottom 220%' : 'bottom bottom',
          onUpdate: (self) => set(self.progress),
          onRefresh: (self) => set(self.progress),
        },
      })
    })
    return () => {
      st.revert()
      ro.disconnect()
      el.classList.remove('is-live')
      el.style.removeProperty('--room-h')
      el.style.removeProperty('--cover')
    }
  }, [reduced, long])

  return (
    <div
      ref={ref}
      className={`hold${rise ? ' rise' : ''}${long ? ' hold--long' : ''} ${className}`}
      style={{ '--dwell': `${dwell}vh` } as CSSProperties}
    >
      {children}
    </div>
  )
}
