/**
 * The colonnade: a camera dolly along Z through a row of walls, each with one
 * arch-shaped opening, in real CSS 3D. Reusable — the home page walks two of
 * them (hero → manifesto, and the last room).
 *
 * Geometry. The stage carries `perspective: 1000px`; every wall is the same
 * element (an arch-shaped hole with plain rectangles of stone around it, see
 * corridor.css for why rectangles) pushed back with `translateZ`. Distances are in units of the
 * perspective: a plane at distance d is drawn at scale 1/d, so d = 1 is where
 * DOM is life-size. Wall i stands at `near + i·gap`; scroll moves the camera
 * forward by `travel`, chosen so the LAST wall finishes at `frame` — the
 * distance at which an arch just frames the viewport — and `end` finishes at
 * d = 1 with no transform left on it: the scene hands its text back to plain
 * DOM when it settles.
 *
 * Cost. Per frame only transforms, opacities and visibility change; walls
 * are promoted (`will-change`) only while the camera moves and released when
 * it rests, so at rest every layer is re-rastered sharp.
 *
 * Two states, one DOM.
 *  - STILL (`.cor--still`): what the server renders and what reduced motion
 *    keeps. Planes are placed by CSS alone. With a `front`, the still picture
 *    is exactly the walk's first frame (so nothing jumps when motion arms)
 *    and `end` follows in normal flow below the stage; without one, `end`
 *    stands life-size inside three nested arches.
 *  - ARMED: after hydration, when motion is allowed, the section becomes a
 *    tall track with a sticky stage and a ScrollTrigger scrubs the camera
 *    (no GSAP pin). The pointer tilts the scene a couple of degrees (fine
 *    pointers only).
 *
 * Arrival (`intro`). On a hard load the server-painted still picture shows
 * the colonnade behind the type INTRO further back (flat 2D, see
 * corridor.css: the first frame stays cheap and nothing is hidden), and the
 * moment motion arms those walls come onto their marks from exactly there.
 * The first wall and the type do not take part: the type is life-size and
 * still from the first paint, and no jamb ever crosses it. On a client-side
 * navigation the same tween plays once the curtain has covered. Without
 * script or with reduced motion every wall stands on its mark.
 *
 * Styles: corridor.css. Size the opening per instance with `--a-w`, `--a-top`
 * and the track with `--len` on `className`.
 */
import { type CSSProperties, type ReactNode, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { CURTAIN_SECONDS, useServerPainted } from '../motion/firstLoad'
import { easeOut, gsap, ScrollTrigger } from '../motion/gsap'
import { holdStage } from '../motion/stage'
import { FINE_POINTER, NARROW, useMedia } from '../motion/useMedia'
import { useReducedMotion } from '../motion/useReducedMotion'
import './corridor.css'

const P = 1000
/** Past this distance a wall's hole is wider than the viewport: it is gone. */
const HIDE = 0.36
/** How far back the walls behind the type start the arrival, and for how
 * long they settle. corridor.css's `.cor--arrive` rule uses the same number. */
const INTRO = 0.5
const INTRO_SECONDS = 1.55
/** Spacing of the nested arches in the still composition without a `front`. */
const STILL_GAP = 0.34
const STILL_WALLS = 3

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)
const smooth = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a))
  return t * t * (3 - 2 * t)
}

type Vars = CSSProperties & Record<`--${string}`, string | number>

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
  /** Number of walls on wide and on narrow (<= 860px) screens. */
  count: number
  countMobile: number
  /** Distance of the first wall before any scroll; `frame` puts you inside it. */
  near: number | 'frame'
  /** Distance between two walls. */
  gap: number
  /** What the far end opens onto: a `*Background` scene or a `.sky` poster. */
  sky: ReactNode
  /** Hangs life-size before any scroll, between the first two walls. */
  front?: ReactNode
  /** Waits beyond the last wall and is life-size at the end of the walk. */
  end: ReactNode
  /** Flat chrome over the stage that leaves as soon as the camera moves. */
  overlay?: ReactNode
  /** Distances between which `end` fades in; omit to see it from the start.
   * Pass a module constant: identity is an effect dependency. */
  endFade?: readonly [number, number]
  /** Play the arrival: the camera settles onto its mark. */
  intro?: boolean
  /** id of the heading inside `front`/`end` that names this section. */
  labelledBy?: string
}) {
  const reduced = useReducedMotion()
  const narrow = useMedia(NARROW)
  const painted = useServerPainted()
  const [armed, setArmed] = useState(false)
  /** The arrival plays once per mount, not again when the layout re-arms. */
  const arrived = useRef(false)

  const n = narrow ? countMobile : count
  const frame = narrow ? 0.7 : 0.72
  const first = near === 'frame' ? frame : near
  const travel = first - frame + (n - 1) * gap

  const track = useRef<HTMLElement>(null)
  const world = useRef<HTMLDivElement>(null)
  const frontEl = useRef<HTMLDivElement>(null)
  const endEl = useRef<HTMLDivElement>(null)
  const overlayEl = useRef<HTMLDivElement>(null)

  // Arm once motion is allowed.
  useLayoutEffect(() => {
    setArmed(!reduced)
  }, [reduced])

  useLayoutEffect(() => {
    const section = track.current
    const scene = world.current
    if (!armed || !section || !scene) return
    const walls = Array.from(scene.querySelectorAll<HTMLElement>('.cor__wall')).reverse()
    const f = frontEl.current
    const e = endEl.current
    const o = overlayEl.current
    const s = { p: 0, intro: 0, tx: 0, ty: 0 }

    const show = (el: HTMLElement, on: boolean) => {
      const want = on ? 'visible' : 'hidden'
      if (el.style.visibility !== want) el.style.visibility = want
    }

    const draw = () => {
      const q = Math.min(1, s.p / 0.94)
      const c = travel * (1 - Math.pow(1 - q, 1.35))
      for (let i = 0; i < walls.length; i++) {
        // The arrival sets back every wall but the first (see `intro`).
        const d = first + i * gap - c + (i > 0 ? s.intro : 0)
        show(walls[i], d > HIDE)
        if (d > HIDE) walls[i].style.transform = `translate3d(0,0,${((1 - d) * P).toFixed(1)}px)`
      }
      if (f) {
        const cf = c
        const fo = 1 - smooth(0.07, 0.3, cf)
        show(f, fo > 0.002)
        if (fo > 0.002) {
          f.style.transform = Math.abs(cf) < 0.0005 ? 'none' : `translate3d(0,0,${(cf * P).toFixed(1)}px)`
          f.style.setProperty('--fo', fo.toFixed(3))
        }
      }
      if (e) {
        const d = 1 + travel - c + s.intro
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
      // The tilt eases away as the walk ends. The world keeps a rotation
      // even when it is zero: going from `transform: none` to a rotation
      // makes Safari lay the whole scene out and rebuild its layers, a
      // 36-98ms frame at the first move of the pointer (measured 2026-12-13).
      const k = 1 - smooth(0.84, 0.96, s.p)
      scene.style.transform = `rotateX(${(-s.ty * 1.5 * k).toFixed(3)}deg) rotateY(${(s.tx * 2.2 * k).toFixed(3)}deg)`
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
    // A hard load was painted from INTRO back (corridor.css) and the camera
    // leaves from there — unless the page was restored further down, where
    // nobody is looking at the stage. A page mounted by a client-side
    // navigation plays the same move once the curtain has covered and reset
    // the scroll.
    const play = painted ? window.scrollY < 8 : true
    // While it plays, nothing that stalls the main thread may start (the
    // sky's WebGL context waits for this; see motion/stage.ts).
    let release: (() => void) | undefined
    let startFrame = 0
    if (intro && play && !arrived.current) {
      release = holdStage()
      arrival = gsap.fromTo(
        s,
        { intro: INTRO },
        {
          intro: 0,
          duration: INTRO_SECONDS,
          delay: painted ? 0 : CURTAIN_SECONDS,
          ease: easeOut,
          paused: true,
          onStart: moving,
          onUpdate: draw,
          onComplete: release,
        },
      )
      // The move starts once the armed scene has been on screen for a frame.
      // Arming turns the flat still into real 3D layers, and that first
      // frame is a long one (48-73ms in Safari, measured 2026-12-13): a
      // tween already running would spend its fastest stretch inside it and
      // the camera would start with a jump. The picture does not change
      // while this waits — the armed scene is drawn where the still was.
      startFrame = requestAnimationFrame(() => {
        startFrame = requestAnimationFrame(() => arrival?.play())
      })
    }
    arrived.current = true
    draw()

    // Pointer tilt, eased on the ticker, only while the stage is on screen.
    const target = { x: 0, y: 0 }
    const fine = matchMedia(FINE_POINTER).matches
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
      cancelAnimationFrame(startFrame)
      arrival?.kill()
      release?.()
      io.disconnect()
      window.removeEventListener('pointermove', onMove)
      gsap.ticker.remove(tick)
      window.clearTimeout(rest)
      section.classList.remove('is-moving')
      // Hand every plane back to the stylesheet (the still composition).
      for (const el of [...walls, f, e, o, scene]) {
        if (!el) continue
        el.style.removeProperty('transform')
        el.style.removeProperty('opacity')
        el.style.removeProperty('visibility')
        el.style.removeProperty('pointer-events')
        el.style.removeProperty('--fo')
        el.style.removeProperty('--cp')
      }
    }
  }, [armed, n, first, gap, travel, frame, intro, endFade, painted])

  // A keyboard user can reach a control at the far end before walking there:
  // go to the end of the walk so the focused control is at its natural size.
  useEffect(() => {
    const section = track.current
    const e = endEl.current
    if (!armed || !section || !e) return
    const onFocus = (ev: FocusEvent) => {
      if (!(ev.target as Element).matches(':focus-visible')) return
      const top = section.getBoundingClientRect().top + window.scrollY
      window.scrollTo({ top: top + section.offsetHeight - innerHeight })
    }
    e.addEventListener('focusin', onFocus)
    return () => e.removeEventListener('focusin', onFocus)
  }, [armed])

  // ---- planes, far to near. Still: placed by CSS from --i / --gap (see
  // corridor.css); armed: placed by draw().
  const nested = !armed && !front
  const wallCount = armed ? n : nested ? Math.min(count, STILL_WALLS) : count
  const stillGap = nested ? STILL_GAP : gap

  const planes: ReactNode[] = []
  for (let i = wallCount - 1; i >= 0; i--) {
    const far = !armed && i >= countMobile ? '' : undefined
    planes.push(
      <div
        className="cor__wall"
        key={`w${i}`}
        style={{ '--i': i } as Vars}
        data-far={far}
        data-near={i === 0 ? '' : undefined}
      >
        <i className="cor__stone cor__stone--top" />
        <i className="cor__stone cor__stone--left" />
        <i className="cor__stone cor__stone--right" />
        <i className="cor__floor" />
        <i className="cor__pool" />
      </div>,
    )
    if (i === 1 && front) {
      planes.push(
        <div className="cor__plane cor__front" key="front" ref={frontEl}>
          {front}
        </div>,
      )
    }
  }

  const vars: Vars = { '--gap': stillGap }
  const state = armed ? 'is-armed' : `cor--still${intro && painted ? ' cor--arrive' : ''}`
  const endPlane = (
    <div className="cor__plane cor__end" key="end" ref={endEl}>
      {end}
    </div>
  )

  return (
    <section
      className={`cor ${state}${className ? ` ${className}` : ''}`}
      id={id}
      ref={track}
      style={vars}
      aria-labelledby={labelledBy}
    >
      <div className="cor__stage">
        {sky}
        <div className="cor__world" ref={world}>
          {armed || nested ? endPlane : null}
          {planes}
        </div>
        {overlay ? (
          <div className="cor__overlay" ref={overlayEl}>
            {overlay}
          </div>
        ) : null}
      </div>
      {!armed && front ? <div className="cor__after">{end}</div> : null}
    </section>
  )
}
