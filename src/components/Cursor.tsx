import { useEffect, useRef } from 'react'
import { easeOut, gsap } from '../motion/gsap'
import { FINE_POINTER, useMedia } from '../motion/useMedia'
import { useReducedMotion } from '../motion/useReducedMotion'

/**
 * The site's one custom cursor: a dot and a trailing ring. Over anything
 * interactive the ring grows; over an element with `data-cursor="word"` it
 * becomes a disc carrying that word (always a translated string — pass
 * `t(lang, …)`); `data-cursor-drag` shows the drag mark.
 *
 * Mounted once from SiteLayout. Fine pointers only and never under reduced
 * motion — otherwise it renders nothing and the native cursor is left alone
 * (the server renders nothing either, so there is no hydration mismatch).
 */
export function Cursor() {
  const reduced = useReducedMotion()
  const fine = useMedia(FINE_POINTER)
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
      if (next === state && (!word || text.textContent === word)) return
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
      if (target?.closest('a, button, [role="button"], summary, label, select')) return setState('link')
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
