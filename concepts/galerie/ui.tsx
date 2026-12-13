/**
 * Small parts every section of Galerie shares: the ↘ arrow, the two-register
 * title with its entrance choreographies, the magnetic pill and the cursor.
 */
import {
  type AnchorHTMLAttributes,
  type CSSProperties,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
} from 'react'
import { easeOut, gsap, ScrollTrigger, useReducedMotion } from '../shared/motion'

export const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v))
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const smooth = (t: number) => {
  const x = clamp(t)
  return x * x * (3 - 2 * x)
}

const finePointer = () => typeof matchMedia === 'function' && matchMedia('(hover: hover) and (pointer: fine)').matches

/* ------------------------------------------------------------------ arrow */

/** Two arrows in one box: on hover the first leaves through the corner it
 * points at and the second arrives from the opposite one. */
export function Arrow() {
  return (
    <span className="arrow" aria-hidden="true">
      <svg viewBox="0 0 12 12" width="11" height="11">
        <path d="M2 2 L10 10 M10 3.5 V10 H3.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
      </svg>
      <svg viewBox="0 0 12 12" width="11" height="11">
        <path d="M2 2 L10 10 M10 3.5 V10 H3.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
      </svg>
    </span>
  )
}

/* ------------------------------------------------------------------ title */

export type TitleMode = 'rise' | 'chars' | 'slide' | 'flip' | 'wipe' | 'drop'

function Words({ text, chars, from }: { text: string; chars: boolean; from: number }) {
  return (
    <>
      {text.split(' ').map((word, i) => (
        <span key={i}>
          <span className="tw">
            <span className="tw__in" style={{ '--i': from + i } as CSSProperties}>
              {chars
                ? Array.from(word).map((c, j) => (
                    <span className="tc" key={j}>
                      {c}
                    </span>
                  ))
                : word}
            </span>
          </span>{' '}
        </span>
      ))}
    </>
  )
}

/**
 * One sentence in two registers — `lead` in Switzer, `tail` in Boska italic —
 * split into masked words (and characters where the mode needs them) so each
 * section can bring its title in its own way. The words are real text in
 * reading order; the heading also carries the sentence as its label so a
 * screen reader never spells it out letter by letter. Nothing is hidden until
 * the script sets the start state, and under reduced motion nothing is.
 */
export function Title({
  lead,
  tail,
  mode = 'rise',
  as: Tag = 'h2',
  className = 'h2',
  id,
  start = 'top 88%',
  armed,
}: {
  lead: string
  tail?: string
  mode?: TitleMode
  as?: 'h2' | 'h3' | 'p'
  className?: string
  id?: string
  start?: string
  /** Given, the entrance waits for this to turn true instead of for the
   * title's own place in the viewport (titles that arrive sideways). */
  armed?: boolean
}) {
  const ref = useRef<HTMLHeadingElement & HTMLParagraphElement>(null)
  const reduced = useReducedMotion()
  const chars = mode === 'chars' || mode === 'flip'
  const leadCount = lead.split(' ').length
  const manual = armed !== undefined
  const tween = useRef<gsap.core.Tween | null>(null)

  useLayoutEffect(() => {
    const el = ref.current
    if (!el || reduced) return
    const ctx = gsap.context(() => {
      const words = el.querySelectorAll('.tw__in')
      const letters = el.querySelectorAll('.tc')
      const when: gsap.TweenVars = manual ? { paused: true } : { scrollTrigger: { trigger: el, start, once: true } }
      if (mode === 'rise') {
        tween.current = gsap.from(words, { yPercent: 118, duration: 1.15, ease: easeOut, stagger: 0.07, ...when })
      } else if (mode === 'chars') {
        tween.current = gsap.from(letters, { yPercent: 125, rotate: 7, duration: 1, ease: easeOut, stagger: 0.022, ...when })
      } else if (mode === 'flip') {
        gsap.set(el, { perspective: 900 })
        tween.current = gsap.from(letters, {
          rotateX: -96,
          yPercent: 40,
          opacity: 0,
          transformOrigin: '50% 100%',
          duration: 1.1,
          ease: easeOut,
          stagger: 0.02,
          ...when,
        })
      } else if (mode === 'slide') {
        tween.current = gsap.from(words, { x: '1.6em', opacity: 0, duration: 1.3, ease: easeOut, stagger: 0.08, ...when })
      } else if (mode === 'drop') {
        tween.current = gsap.from(words, {
          yPercent: -118,
          duration: 1.2,
          ease: easeOut,
          stagger: { each: 0.07, from: 'end' },
          ...when,
        })
      } else {
        tween.current = gsap.fromTo(
          el,
          { clipPath: 'inset(-12% 100% -24% -4%)', x: '-0.4em' },
          { clipPath: 'inset(-12% -6% -24% -4%)', x: 0, duration: 1.5, ease: easeOut, ...when },
        )
      }
    }, el)
    return () => {
      tween.current = null
      ctx.revert()
    }
  }, [reduced, mode, start, manual])

  useEffect(() => {
    if (armed) tween.current?.play()
  }, [armed, reduced, mode, manual])

  return (
    <Tag ref={ref} id={id} className={`${className} title title--${mode}`} aria-label={tail ? `${lead} ${tail}` : lead}>
      <span aria-hidden="true">
        <Words text={lead} chars={chars} from={0} />
        {tail ? (
          <em className="serif">
            <Words text={tail} chars={chars} from={leadCount} />
          </em>
        ) : null}
      </span>
    </Tag>
  )
}

/* ------------------------------------------------------------------- pill */

/** Pull toward the pointer, on fine pointers only. The element moves a third
 * of the way; its label a little further, so the pill feels heavy. */
export function useMagnet<T extends HTMLElement>(strength = 0.32) {
  const ref = useRef<T | null>(null)
  const reduced = useReducedMotion()
  useEffect(() => {
    const el = ref.current
    if (!el || reduced || !finePointer()) return
    const inner = el.querySelector<HTMLElement>('.pill__in')
    const x = gsap.quickTo(el, 'x', { duration: 0.7, ease: easeOut })
    const y = gsap.quickTo(el, 'y', { duration: 0.7, ease: easeOut })
    const ix = inner ? gsap.quickTo(inner, 'x', { duration: 0.7, ease: easeOut }) : null
    const iy = inner ? gsap.quickTo(inner, 'y', { duration: 0.7, ease: easeOut }) : null
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      const r = el.getBoundingClientRect()
      // The rect already includes the current pull; measure from its rest place.
      const cx = r.left + r.width / 2 - Number(gsap.getProperty(el, 'x'))
      const cy = r.top + r.height / 2 - Number(gsap.getProperty(el, 'y'))
      const dx = e.clientX - cx
      const dy = e.clientY - cy
      x(dx * strength)
      y(dy * strength)
      ix?.(dx * 0.1)
      iy?.(dy * 0.1)
    }
    const onLeave = () => {
      x(0)
      y(0)
      ix?.(0)
      iy?.(0)
    }
    el.addEventListener('pointermove', onMove)
    el.addEventListener('pointerleave', onLeave)
    return () => {
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerleave', onLeave)
      gsap.killTweensOf([el, inner])
      gsap.set([el, inner], { clearProps: 'transform' })
    }
  }, [reduced, strength])
  return ref
}

export function Pill({
  tone = 'ink',
  word,
  children,
  className = '',
  ...rest
}: {
  tone?: 'ink' | 'light' | 'line' | 'glow'
  /** Carried by the cursor while it is over the pill. */
  word?: string
  children: ReactNode
} & AnchorHTMLAttributes<HTMLAnchorElement>) {
  const ref = useMagnet<HTMLAnchorElement>()
  return (
    <a ref={ref} className={`pill pill--${tone} ${className}`} data-cursor={word} {...rest}>
      <span className="pill__in">
        {children}
        <Arrow />
      </span>
    </a>
  )
}

/* ----------------------------------------------------------------- cursor */

/**
 * A dot that sits on the pointer and a ring that trails it. Over anything
 * interactive the ring opens; over an element with `data-cursor="word"` it
 * becomes a disc carrying that word; over `[data-cursor-drag]` it shows the
 * two directions the wall can be pulled. Drawn only for a hovering fine
 * pointer with motion allowed — otherwise the native cursor is left alone.
 */
export function Cursor() {
  const dot = useRef<HTMLDivElement>(null)
  const ring = useRef<HTMLDivElement>(null)
  const label = useRef<HTMLSpanElement>(null)
  const reduced = useReducedMotion()

  useEffect(() => {
    const d = dot.current
    const r = ring.current
    const l = label.current
    if (!d || !r || !l || reduced || !finePointer()) return
    const root = document.documentElement
    const target = { x: -100, y: -100 }
    const now = { x: -100, y: -100 }
    let seen = false
    const dotX = gsap.quickSetter(d, 'x', 'px')
    const dotY = gsap.quickSetter(d, 'y', 'px')
    const ringX = gsap.quickSetter(r, 'x', 'px')
    const ringY = gsap.quickSetter(r, 'y', 'px')

    const read = (el: Element | null) => {
      const host = el?.closest<HTMLElement>('[data-cursor], a, button, [role="radio"], summary, [data-cursor-drag]')
      const word = host?.dataset.cursor
      const drag = !word && host?.hasAttribute('data-cursor-drag')
      r.classList.toggle('is-word', !!word)
      r.classList.toggle('is-link', !!host && !word && !drag)
      r.classList.toggle('is-drag', !!drag)
      d.classList.toggle('is-off', !!host && !drag)
      if (word) l.textContent = word
    }

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      target.x = e.clientX
      target.y = e.clientY
      if (!seen) {
        seen = true
        now.x = target.x
        now.y = target.y
        root.classList.add('has-cursor')
      }
      dotX(target.x)
      dotY(target.y)
      read(e.target as Element)
    }
    const onDown = (e: PointerEvent) => e.isTrusted && r.classList.add('is-down')
    const onUp = () => r.classList.remove('is-down')
    const onOut = (e: PointerEvent) => {
      if (e.relatedTarget === null) root.classList.remove('is-cursor-in')
    }
    const onIn = () => root.classList.add('is-cursor-in')
    // The page moves under a resting pointer; re-read what is beneath it.
    const onScroll = () => seen && read(document.elementFromPoint(target.x, target.y))

    const tick = () => {
      const dx = target.x - now.x
      const dy = target.y - now.y
      if (Math.abs(dx) < 0.05 && Math.abs(dy) < 0.05) return
      now.x += dx * 0.16
      now.y += dy * 0.16
      ringX(now.x)
      ringY(now.y)
    }

    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerdown', onDown, { passive: true })
    window.addEventListener('pointerup', onUp, { passive: true })
    document.addEventListener('pointerout', onOut)
    document.addEventListener('pointerover', onIn)
    window.addEventListener('scroll', onScroll, { passive: true })
    root.classList.add('is-cursor-in')
    gsap.ticker.add(tick)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointerup', onUp)
      document.removeEventListener('pointerout', onOut)
      document.removeEventListener('pointerover', onIn)
      window.removeEventListener('scroll', onScroll)
      gsap.ticker.remove(tick)
      root.classList.remove('has-cursor', 'is-cursor-in')
    }
  }, [reduced])

  return (
    <div className="cur" aria-hidden="true">
      <div className="cur__ring" ref={ring}>
        <span className="cur__word" ref={label} />
        <span className="cur__drag">
          <i />
          <i />
        </span>
      </div>
      <div className="cur__dot" ref={dot} />
    </div>
  )
}

/* ---------------------------------------------------------------- helpers */

/** Stops whatever Lenis is easing toward and puts the page at `y`. Lenis
 * resets itself on a middle-button pointerdown on its wrapper; that is the
 * one handle it offers without the instance, which lives in shared/motion.
 * After it, a native scroll is simply adopted as the new position. */
export function scrollPageTo(y: number) {
  window.dispatchEvent(new PointerEvent('pointerdown', { button: 1 }))
  window.scrollTo(0, y)
}

export { ScrollTrigger }
