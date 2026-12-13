/**
 * The sundial: one sun for the whole page.
 *
 * `--sun` runs from -1 (morning: the light comes in low from the left, shadows
 * lean long to the right) through 0 (noon: short, upright) to +1 (evening:
 * long the other way). It is a function of page scroll, leans a little ahead
 * while the page is moving, and is nudged a few degrees by the pointer. Every
 * arch's cast shadow, jamb, lit rim and every shaft of light derive their
 * transforms from it in CSS, so the lighting of everything on screen turns
 * together.
 *
 * Cost: the value is written only to the `[data-sun]` rooms currently near
 * the viewport (not to :root — a custom property on the root would restyle the
 * whole document every frame), only when it has changed, and everything that
 * reads it is a transform, an opacity or a clip-path: no layout.
 *
 * `--vel` (scroll velocity, -1..1, eased, exactly 0 at rest) rides along on
 * the same rooms for the lean on big type and plates.
 */
import { useEffect } from 'react'
import { gsap, ScrollTrigger } from '../shared/motion'

/** Added to the sun by the arrival timeline (the light swings into place). */
export const sunIntro = { value: 0 }

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

/** Morning at the top of the page, evening at the bottom. */
const sunAt = (progress: number) => -1 + clamp(progress, 0, 1) * 2

function write(el: HTMLElement, sun: number, vel: number) {
  el.style.setProperty('--sun', sun.toFixed(4))
  el.style.setProperty('--sun-abs', Math.abs(sun).toFixed(4))
  el.style.setProperty('--vel', vel.toFixed(3))
}

export function useSundial(reduced: boolean): void {
  useEffect(() => {
    const rooms = Array.from(document.querySelectorAll<HTMLElement>('[data-sun]'))
    if (!rooms.length) return

    if (reduced) {
      // Settled: every room keeps the hour of its own place on the page.
      const max = Math.max(1, document.documentElement.scrollHeight - innerHeight)
      for (const el of rooms) {
        const y = el.getBoundingClientRect().top + scrollY
        write(el, clamp(sunAt(y / max), -0.9, 0.9), 0)
      }
      return () => {
        for (const el of rooms) for (const name of ['--sun', '--sun-abs', '--vel']) el.style.removeProperty(name)
      }
    }

    const live = new Set<HTMLElement>()
    let dirty = true
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            live.add(entry.target as HTMLElement)
            dirty = true
          } else live.delete(entry.target as HTMLElement)
        }
      },
      { rootMargin: '20% 0px' },
    )
    for (const el of rooms) io.observe(el)

    let progress = 0
    let velTarget = 0
    let vel = 0
    let nudgeTarget = 0
    let nudge = 0
    let lastSun = NaN
    let lastVel = NaN

    const st = ScrollTrigger.create({
      start: 0,
      end: 'max',
      onUpdate: (self) => {
        progress = self.progress
        velTarget = clamp(self.getVelocity() / 2800, -1, 1)
      },
      onRefresh: (self) => {
        progress = self.progress
      },
    })

    const fine = matchMedia('(pointer: fine)').matches
    const onMove = (e: PointerEvent) => {
      nudgeTarget = (e.clientX / innerWidth) * 2 - 1
    }
    if (fine) window.addEventListener('pointermove', onMove, { passive: true })

    const tick = () => {
      velTarget *= 0.86
      vel += (velTarget - vel) * 0.14
      nudge += (nudgeTarget - nudge) * 0.06
      const v = Math.abs(vel) < 0.003 ? 0 : vel
      // While the page moves the light leans ahead of it, then settles back.
      const sun = clamp(sunAt(progress) + v * 0.16 + nudge * 0.07 + sunIntro.value, -1.6, 1.6)
      if (!dirty && Math.abs(sun - lastSun) < 0.0004 && v === lastVel) return
      dirty = false
      lastSun = sun
      lastVel = v
      for (const el of live) write(el, sun, v)
    }
    gsap.ticker.add(tick)

    return () => {
      gsap.ticker.remove(tick)
      st.kill()
      io.disconnect()
      window.removeEventListener('pointermove', onMove)
      for (const el of rooms) for (const name of ['--sun', '--sun-abs', '--vel']) el.style.removeProperty(name)
    }
  }, [reduced])
}
