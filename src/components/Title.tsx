import { Fragment, type ReactNode, useLayoutEffect, useRef } from 'react'
import { alreadySeen, entranceDelay, useServerPainted } from '../motion/firstLoad'
import { easeOut, gsap } from '../motion/gsap'
import { useReducedMotion } from '../motion/useReducedMotion'

export type TitleMode = 'rise' | 'fall' | 'chars' | 'depth' | 'slide'

function words(text: string, chars: boolean): ReactNode {
  return text.split(' ').map((word, i) => (
    <Fragment key={i}>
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
 * A heading: ONE phrase in ONE typeface (the grotesk), entering the first
 * time it is seen. Emphasis comes from scale and from the line break, never
 * from switching face or style inside the sentence — there is deliberately
 * no way to set part of a title in the serif.
 *
 * Each section picks its own choreography with `mode`:
 *  rise  — words come up through their masks
 *  fall  — words come down through their masks, last word first
 *  chars — characters come up through word masks with a small turn
 *  depth — words arrive along Z, from in front of the camera
 *  slide — words slide in along the baseline through their masks
 *
 * Props: `text`, `as` (h1/h2/h3/p, default h2), `className` (default `h2`),
 * `mode?` (default `rise`), `id?`.
 *
 * The real text is the element's `aria-label`; the split words inside are
 * `aria-hidden`. Start states are set by script, so the server HTML, a
 * no-JS visitor and reduced motion all get the plain, settled title — and a
 * title the visitor is already looking at when the page hydrates is left
 * alone (see motion/firstLoad.ts).
 */
export function Title({
  as: Tag = 'h2',
  className = 'h2',
  text,
  mode = 'rise',
  id,
}: {
  as?: 'h1' | 'h2' | 'h3' | 'p'
  className?: string
  text: string
  mode?: TitleMode
  id?: string
}) {
  const ref = useRef<HTMLHeadingElement & HTMLParagraphElement>(null)
  const reduced = useReducedMotion()
  const painted = useServerPainted()
  const chars = mode === 'chars'

  useLayoutEffect(() => {
    const el = ref.current
    if (!el || reduced || alreadySeen(el, painted)) return
    if (mode === 'depth') el.classList.add('is-open')
    // A title at the top of a page that a navigation has just mounted waits
    // for the curtain to lift.
    const wait = entranceDelay(el, painted)
    const ctx = gsap.context(() => {
      const st = wait ? undefined : { trigger: el, start: 'top 90%', once: true }
      const base = { ease: easeOut, delay: wait, scrollTrigger: st }
      const all = el.querySelectorAll('.lw__i')
      if (mode === 'rise') {
        gsap.from(all, { ...base, yPercent: 120, duration: 1.25, stagger: 0.07 })
      } else if (mode === 'fall') {
        gsap.from(all, { ...base, yPercent: -120, duration: 1.25, stagger: { each: 0.07, from: 'end' } })
      } else if (mode === 'chars') {
        gsap.from(el.querySelectorAll('.lc'), { ...base, yPercent: 125, rotate: 9, duration: 1.05, stagger: 0.022 })
      } else if (mode === 'depth') {
        gsap.from(all, { ...base, scale: 1.8, opacity: 0, duration: 1.5, stagger: 0.09 })
      } else {
        gsap.from(all, { ...base, xPercent: -105, duration: 1.4, stagger: 0.08 })
      }
    }, el)
    return () => {
      ctx.revert()
      el.classList.remove('is-open')
    }
  }, [mode, reduced, painted])

  return (
    <Tag ref={ref} id={id} className={`lettering ${className}`} aria-label={text}>
      <span aria-hidden="true">{words(text, chars)}</span>
    </Tag>
  )
}
