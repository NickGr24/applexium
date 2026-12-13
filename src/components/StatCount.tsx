import { useEffect, useRef } from 'react'
import { alreadySeen, useServerPainted } from '../motion/firstLoad'
import { easeOut, gsap, ScrollTrigger } from '../motion/gsap'
import { useReducedMotion } from '../motion/useReducedMotion'

/**
 * A number that counts up from 0 the first time it is seen. The final value
 * is rendered up front (`value` + `suffix`), so the server HTML and reduced
 * motion show the settled figure. Renders a bare `<span>` — style it from
 * the parent. `StatCount` below is the ready-made figure-over-label block.
 */
export function Count({ value, suffix = '' }: { value: number; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const reduced = useReducedMotion()
  const painted = useServerPainted()
  const display = `${value}${suffix}`

  useEffect(() => {
    const el = ref.current
    if (!el || reduced || alreadySeen(el, painted)) return
    const state = { v: 0 }
    const tween = gsap.to(state, {
      v: value,
      duration: 1.8,
      ease: easeOut,
      paused: true,
      onUpdate: () => {
        el.textContent = `${Math.round(state.v)}${suffix}`
      },
    })
    const st = ScrollTrigger.create({
      trigger: el,
      start: 'top 92%',
      once: true,
      onEnter: () => {
        el.textContent = `0${suffix}`
        tween.play()
      },
    })
    return () => {
      st.kill()
      tween.kill()
      el.textContent = display
    }
  }, [reduced, painted, value, suffix, display])

  return <span ref={ref}>{display}</span>
}

/**
 * A figure in the display serif over its hairline label, counting up on
 * enter. Props: `value`, `suffix?` (e.g. ".000+"), `label`.
 */
export function StatCount({ value, suffix = '', label }: { value: number; suffix?: string; label: string }) {
  return (
    <div className="stat-count">
      <span className="stat-count__value">
        <Count value={value} suffix={suffix} />
      </span>
      <span className="stat-count__label">{label}</span>
    </div>
  )
}
