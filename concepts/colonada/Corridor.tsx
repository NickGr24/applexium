/**
 * The colonnade: a camera dolly along Z through a row of walls, each with one
 * arch-shaped opening, in real CSS 3D.
 *
 * Geometry. The stage carries `perspective: 1000px`; every wall is the same
 * element (an arch whose huge box-shadow spread paints the wall around the
 * hole) pushed back with `translateZ`. Distances are kept in units of the
 * perspective: a plane at distance d is drawn at scale 1/d, so d = 1 is the
 * plane where DOM is at its natural size. Wall i stands at `near + i·gap`;
 * scroll moves the camera forward by `travel`, chosen so that the LAST wall
 * finishes at `frame` — the distance at which an arch just frames the
 * viewport — and the `end` content finishes at d = 1, i.e. with no transform
 * left on it: the scene hands its text back to plain DOM when it settles.
 *
 * Atmosphere. Between two walls hangs a flat fog plane whose opacity is the
 * haze of that slab of air (Beer–Lambert over its thickness), so far walls
 * are lighter and a wall clears as you reach it — without ever repainting a
 * wall. Per frame only transforms, opacities and visibility change.
 *
 * Cost. Walls are promoted (`will-change`) only while the camera is moving
 * and released when it rests, so at rest every layer is re-rastered sharp.
 * The pointer tilts the whole scene a couple of degrees (fine pointers only).
 *
 * Reduced motion: a still composition — three nested arches around `front`
 * (or around `end` when there is no front), and `end` in normal flow.
 */
import { type ReactNode, useEffect, useLayoutEffect, useRef } from 'react'
import { easeOut, gsap, ScrollTrigger, useReducedMotion } from '../shared/motion'
import { useMedia } from './ui'

const P = 1000
/** Past this distance a wall's hole is wider than the viewport: it is gone. */
const HIDE = 0.36
/** Haze per unit of distance: about a fifth of the light per 0.4 of air. */
const BETA = 0.56
const FINE = '(hover: hover) and (pointer: fine)'

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)
const smooth = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a))
  return t * t * (3 - 2 * t)
}

function Wall({ depth }: { depth?: number }) {
  return (
    <div
      className="cor__wall"
      style={depth === undefined ? undefined : { transform: `translateZ(${((1 - depth) * P).toFixed(1)}px)` }}
    >
      <i className="cor__floor" />
      <i className="cor__pool" />
    </div>
  )
}

export function Corridor({
  id,
  className = '',
  count,
  countMobile,
  near,
  gap,
  sky,
  front,
  end,
  overlay,
  endFade,
  intro = false,
  labelledBy,
}: {
  id?: string
  className?: string
  /** Number of walls on wide and on narrow screens. */
  count: number
  countMobile: number
  /** Distance of the first wall before any scroll; `frame` puts you inside it. */
  near: number | 'frame'
  /** Distance between two walls. */
  gap: number
  /** What the far end opens onto. */
  sky: ReactNode
  /** Hangs at d = 1 before any scroll, between the first two walls. */
  front?: ReactNode
  /** Waits beyond the last wall and reaches d = 1 at the end of the walk. */
  end: ReactNode
  /** Flat chrome over the stage that leaves as soon as the camera moves. */
  overlay?: ReactNode
  /** Distances between which `end` fades in; omit to see it from the start. */
  endFade?: [number, number]
  /** Play the arrival: the camera settles onto its mark. */
  intro?: boolean
  labelledBy?: string
}) {
  const reduced = useReducedMotion()
  const narrow = useMedia('(max-width: 860px)')
  const n = narrow ? countMobile : count
  const frame = narrow ? 0.7 : 0.72
  const first = near === 'frame' ? frame : near
  const travel = first - frame + (n - 1) * gap

  const track = useRef<HTMLElement>(null)
  const world = useRef<HTMLDivElement>(null)
  const frontEl = useRef<HTMLDivElement>(null)
  const endEl = useRef<HTMLDivElement>(null)
  const overlayEl = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const section = track.current
    const scene = world.current
    if (reduced || !section || !scene) return
    const walls = Array.from(scene.querySelectorAll<HTMLElement>('.cor__wall')).reverse()
    const fogs = Array.from(scene.querySelectorAll<HTMLElement>('.cor__fog:not(.cor__fog--sky)')).reverse()
    const skyFog = scene.querySelector<HTMLElement>('.cor__fog--sky')
    const f = frontEl.current
    const e = endEl.current
    const o = overlayEl.current
    const s = { p: 0, intro: 0, tx: 0, ty: 0 }

    const show = (el: HTMLElement, on: boolean) => {
      const want = on ? '' : 'hidden'
      if (el.style.visibility !== want) el.style.visibility = want
    }

    const draw = () => {
      const q = Math.min(1, s.p / 0.94)
      const c = travel * (1 - Math.pow(1 - q, 1.35)) - s.intro
      for (let i = 0; i < walls.length; i++) {
        const d = first + i * gap - c
        show(walls[i], d > HIDE)
        if (d > HIDE) walls[i].style.transform = `translate3d(0,0,${((1 - d) * P).toFixed(1)}px)`
      }
      // fogs[k] hangs just in front of wall k+1: the air between k and k+1.
      for (let k = 0; k < fogs.length; k++) {
        const far = first + (k + 1) * gap - c
        const air = far - Math.max(first + k * gap - c, frame)
        const a = far > HIDE && air > 0 ? 1 - Math.exp(-BETA * air) : 0
        show(fogs[k], a > 0.004)
        if (a > 0.004) {
          fogs[k].style.transform = `translate3d(0,0,${((1 - far) * P + 1).toFixed(1)}px)`
          fogs[k].style.opacity = a.toFixed(3)
        }
      }
      // The far end is the haziest thing there is: the sky starts as light and
      // only takes its colour as the last wall is reached.
      if (skyFog) {
        const last = first + (walls.length - 1) * gap - c
        const a = 1 - Math.exp(-1.15 * Math.max(0, last - frame))
        show(skyFog, a > 0.004)
        if (a > 0.004) {
          skyFog.style.transform = `translate3d(0,0,${((c - travel - 0.08) * P).toFixed(1)}px)`
          skyFog.style.opacity = a.toFixed(3)
        }
      }
      if (f) {
        // The type takes only part of the arrival's camera move.
        const cf = c + s.intro * 0.72
        const fo = 1 - smooth(0.07, 0.3, cf)
        show(f, fo > 0.002)
        if (fo > 0.002) {
          f.style.transform = Math.abs(cf) < 0.0005 ? 'none' : `translate3d(0,0,${(cf * P).toFixed(1)}px)`
          f.style.setProperty('--fo', fo.toFixed(3))
        }
      }
      if (e) {
        const d = 1 + travel - c
        const eo = endFade ? smooth(endFade[0], endFade[1], d) : 1
        const z = (1 - d) * P
        e.style.transform = Math.abs(z) < 0.5 ? 'none' : `translate3d(0,0,${z.toFixed(1)}px)`
        e.style.opacity = eo.toFixed(3)
        e.style.pointerEvents = eo > 0.6 ? '' : 'none'
        e.style.setProperty('--cp', s.p.toFixed(4))
      }
      if (o) {
        const oo = 1 - clamp01(s.p / 0.05)
        show(o, oo > 0.002)
        o.style.opacity = oo.toFixed(3)
      }
      // The tilt eases away as the walk ends, so the last frame is flat DOM.
      const k = 1 - smooth(0.84, 0.96, s.p)
      scene.style.transform =
        k * (Math.abs(s.tx) + Math.abs(s.ty)) < 0.002
          ? 'none'
          : `rotateX(${(-s.ty * 1.5 * k).toFixed(3)}deg) rotateY(${(s.tx * 2.2 * k).toFixed(3)}deg)`
    }

    let rest = 0
    const moving = () => {
      section.classList.add('is-moving')
      window.clearTimeout(rest)
      rest = window.setTimeout(() => section.classList.remove('is-moving'), 240)
    }

    const st = ScrollTrigger.create({
      trigger: section,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: (self) => {
        s.p = self.progress
        moving()
        draw()
      },
      onRefresh: (self) => {
        s.p = self.progress
        draw()
      },
    })

    let arrival: gsap.core.Tween | undefined
    if (intro && window.scrollY < 8) {
      s.intro = 0.62
      arrival = gsap.to(s, { intro: 0, duration: 1.55, ease: easeOut, onStart: moving, onUpdate: draw })
    }
    draw()

    // Pointer tilt, eased on the ticker, only while the stage is on screen.
    const target = { x: 0, y: 0 }
    const fine = matchMedia(FINE).matches
    const onMove = (ev: PointerEvent) => {
      target.x = (ev.clientX / innerWidth) * 2 - 1
      target.y = (ev.clientY / innerHeight) * 2 - 1
    }
    const tick = () => {
      if (Math.abs(target.x - s.tx) < 0.0006 && Math.abs(target.y - s.ty) < 0.0006) return
      s.tx += (target.x - s.tx) * 0.06
      s.ty += (target.y - s.ty) * 0.06
      draw()
    }
    let live = false
    const io = new IntersectionObserver(([entry]) => {
      if (!fine || entry.isIntersecting === live) return
      live = entry.isIntersecting
      if (live) {
        window.addEventListener('pointermove', onMove, { passive: true })
        gsap.ticker.add(tick)
      } else {
        window.removeEventListener('pointermove', onMove)
        gsap.ticker.remove(tick)
      }
    })
    io.observe(section)

    return () => {
      st.kill()
      arrival?.kill()
      io.disconnect()
      window.removeEventListener('pointermove', onMove)
      gsap.ticker.remove(tick)
      window.clearTimeout(rest)
      section.classList.remove('is-moving')
    }
  }, [reduced, n, first, gap, travel, frame, intro, endFade])

  // A keyboard user can reach a control at the far end before walking there:
  // go to the end of the walk so the focused control is at its natural size.
  useEffect(() => {
    const section = track.current
    const e = endEl.current
    if (reduced || !section || !e) return
    const onFocus = (ev: FocusEvent) => {
      if (!(ev.target as Element).matches(':focus-visible')) return
      const top = section.getBoundingClientRect().top + window.scrollY
      window.scrollTo({ top: top + section.offsetHeight - innerHeight })
    }
    e.addEventListener('focusin', onFocus)
    return () => e.removeEventListener('focusin', onFocus)
  }, [reduced])

  if (reduced) {
    return (
      <section className={`cor cor--still ${className}`} id={id} aria-labelledby={labelledBy}>
        <div className="cor__stage">
          {sky}
          <div className="cor__world" aria-hidden="true">
            {[2, 1, 0].map((i) => (
              <Wall key={i} depth={frame + i * 0.34} />
            ))}
          </div>
          <div className="cor__plane cor__front">{front ?? end}</div>
          {overlay ? <div className="cor__overlay">{overlay}</div> : null}
        </div>
        {front ? <div className="cor__after">{end}</div> : null}
      </section>
    )
  }

  const planes: ReactNode[] = []
  for (let i = n - 1; i >= 0; i--) {
    planes.push(<Wall key={`w${i}`} />)
    if (i > 0) planes.push(<div className="cor__fog" key={`f${i}`} />)
    if (i === 1 && front) {
      planes.push(
        <div className="cor__plane cor__front" key="front" ref={frontEl}>
          {front}
        </div>,
      )
    }
  }

  return (
    <section className={`cor ${className}`} id={id} ref={track} aria-labelledby={labelledBy}>
      <div className="cor__stage">
        {sky}
        <div className="cor__world" ref={world}>
          <div className="cor__fog cor__fog--sky" />
          <div className="cor__plane cor__end" ref={endEl}>
            {end}
          </div>
          {planes}
        </div>
        {overlay ? (
          <div className="cor__overlay" ref={overlayEl}>
            {overlay}
          </div>
        ) : null}
      </div>
    </section>
  )
}
