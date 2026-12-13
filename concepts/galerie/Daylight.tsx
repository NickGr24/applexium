/**
 * One sun for the whole visit.
 *
 * Sections say what time it is where they stand — `data-day="0.2,1,1.2"` are
 * hours at evenly spaced points down the element (0 morning, 1 noon, 2 golden
 * hour, 3 night). The time under the middle of the viewport is interpolated
 * between those points and turned into a handful of custom properties on the
 * root: the angle and reach of the light shafts, how warm the wall is, how far
 * dusk has come. The stylesheet builds every lit surface from those and the
 * palette tokens, so the drift works in any palette.
 *
 * The shafts are plain-alpha gradients on one fixed layer behind the page —
 * re-rasterised only when the time moves by a visible step, never blended.
 */
import { useEffect } from 'react'
import { ScrollTrigger } from '../shared/motion'

/** hour → [shaft angle°, shaft strength, warmth, dusk, shaft offset %, cast-shadow skew°] */
const KEYS: [number, number, number, number, number, number, number][] = [
  [0, 118, 0.8, 0.1, 0, 0, 26],
  [1, 99, 1, 0, 0, 5, 8],
  [2, 148, 1, 1, 0, 12, 50],
  [2.6, 160, 0.6, 0.7, 0.6, 18, 62],
  [3, 168, 0, 0.15, 1, 22, 68],
]

function sample(t: number) {
  let i = 1
  while (i < KEYS.length - 1 && t > KEYS[i][0]) i++
  const a = KEYS[i - 1]
  const b = KEYS[i]
  const k = Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0])))
  return a.map((v, j) => v + (b[j] - v) * k)
}

export default function Daylight() {
  useEffect(() => {
    const root = document.documentElement
    let points: [number, number][] = []
    let last = -1

    const update = () => {
      if (!points.length) return
      const y = window.scrollY + window.innerHeight * 0.5
      let t = points[0][1]
      if (y >= points[points.length - 1][0]) t = points[points.length - 1][1]
      else {
        for (let i = 1; i < points.length; i++) {
          if (y < points[i][0]) {
            const [y0, t0] = points[i - 1]
            const [y1, t1] = points[i]
            t = y < y0 ? t0 : t0 + ((y - y0) / Math.max(1, y1 - y0)) * (t1 - t0)
            break
          }
        }
      }
      if (Math.abs(t - last) < 0.004) return
      last = t
      const [, angle, strength, warm, dusk, shift, skew] = sample(t)
      root.style.setProperty('--day', t.toFixed(3))
      root.style.setProperty('--sun-g', `${angle.toFixed(1)}deg`)
      root.style.setProperty('--sun-o', strength.toFixed(3))
      root.style.setProperty('--warm', warm.toFixed(3))
      root.style.setProperty('--dusk', dusk.toFixed(3))
      root.style.setProperty('--sun-x', `${shift.toFixed(2)}%`)
      root.style.setProperty('--sun-skew', `${skew.toFixed(1)}deg`)
    }

    const measure = () => {
      points = []
      document.querySelectorAll<HTMLElement>('[data-day]').forEach((el) => {
        const hours = (el.dataset.day ?? '').split(',').map(Number)
        const rect = el.getBoundingClientRect()
        const top = rect.top + window.scrollY
        hours.forEach((hour, i) => {
          points.push([top + (hours.length > 1 ? (rect.height * i) / (hours.length - 1) : 0), hour])
        })
      })
      points.sort((p, q) => p[0] - q[0])
      last = -1
      update()
    }

    ScrollTrigger.addEventListener('refresh', measure)
    window.addEventListener('scroll', update, { passive: true })
    measure()
    return () => {
      ScrollTrigger.removeEventListener('refresh', measure)
      window.removeEventListener('scroll', update)
      for (const name of ['--day', '--sun-g', '--sun-o', '--warm', '--dusk', '--sun-x', '--sun-skew']) {
        root.style.removeProperty(name)
      }
    }
  }, [])

  return (
    <div className="day" aria-hidden="true">
      <div className="day__wall" />
      <div className="day__shafts" />
    </div>
  )
}
