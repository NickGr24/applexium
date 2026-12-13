/**
 * The enfilade: after the hero the page stops going down and goes sideways.
 *
 * A sticky stage inside a tall track (CSS sticky + a scrubbed camera; no GSAP
 * pin). The camera position `c` is measured in vw along the wall. Four planes
 * move past it at their own rates — the far arcade, the wall with its doors
 * and windows, the lettering, and the foreground columns — so depth comes from
 * real parallax and from the columns crossing in front of the content.
 *
 * Scroll is the single source of truth. Dragging the wall, the arrow keys,
 * keyboard focus and the `#produse` anchor all work by putting the page at the
 * scroll position that corresponds to a place on the wall.
 *
 * Without script, under reduced motion and on very short viewports none of
 * this runs: the same markup is an ordinary vertical page with every window
 * standing open.
 */
import {
  type CSSProperties,
  lazy,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import {
  LEGALIA_MEDIA,
  MANIFESTO,
  NAV,
  PILLARS,
  PILLARS_TITLE,
  PRODUCT_CTA,
  PRODUCTS,
  PRODUCTS_TITLE,
} from '../shared/content-v2'
import { easeOut, gsap, Scene, ScrollTrigger, useReducedMotion } from '../shared/motion'
import type { Palette, Rgb } from '../shared/palettes'
import CurvedLoop, { archPath, type CurvedLoopHandle } from './bits/CurvedLoop'
import { Arrow, clamp, lerp, Pill, scrollPageTo, smooth, Title } from './ui'

const Iridescence = lazy(() => import('./bits/Iridescence'))
const Threads = lazy(() => import('./bits/Threads'))
const Galaxy = lazy(() => import('./bits/Galaxy'))

/* A module constant on purpose: the OGL effects compare props by identity. */
const THREAD: Rgb = [1, 1, 1]

/* How fast each plane passes the camera (1 = the wall itself). */
const RATE = { far: 0.32, wall: 1, text: 1.18, fore: 2.3 }

type Plan = {
  /** vh of scroll per 100vw walked. */
  pace: number
  /** Stations, in vw along the wall: a thing is centred when the camera is there. */
  title: number
  doors: number[]
  prods: number[]
  end: number
  /** Around each window the walk slows: ± this many vw take `dwellVh` of scroll. */
  dwell: number
  dwellVh: number
  /** Distance at which a window starts to open. */
  reach: number
  closed: { w: number; top: number; sill: number }
  open: { w: number; top: number }
  /** Foreground columns: station on their own plane and width, vw. */
  cols: [number, number][]
  /** How far the camera goes while the manifesto inks in. */
  ink: number
}

const WIDE: Plan = {
  pace: 85,
  title: 95,
  doors: [135, 173, 211],
  prods: [300, 410, 520],
  end: 580,
  dwell: 11,
  dwellVh: 92,
  reach: 40,
  closed: { w: 20, top: 25, sill: 15 },
  open: { w: 64, top: 5 },
  cols: [
    [-19, 9],
    [62, 8],
    [154, 7],
    [192, 10],
    [252, 8],
    [355, 11],
    [465, 8],
    [566, 10],
  ],
  ink: 40,
}

const NARROW: Plan = {
  pace: 68,
  title: 92,
  doors: [172, 254, 336],
  prods: [452, 580, 708],
  end: 776,
  dwell: 10,
  dwellVh: 100,
  reach: 46,
  closed: { w: 46, top: 30, sill: 18 },
  open: { w: 94, top: 9 },
  cols: [
    [-23, 17],
    [64, 15],
    [213, 14],
    [295, 18],
    [392, 15],
    [516, 18],
    [644, 15],
    [760, 17],
  ],
  ink: 46,
}

/* The far arcade: station on the far plane, width (vw) and height (%). */
const FAR_W = [18, 13, 24, 15, 21, 12, 26, 16]
const FAR_H = [72, 54, 88, 62, 94, 58, 80, 66]
const FAR = Array.from({ length: 17 }, (_, i) => ({
  s: -150 + i * 64 + (i % 3) * 9,
  w: FAR_W[i % FAR_W.length],
  h: FAR_H[(i * 3) % FAR_H.length],
}))

/** Scroll (vh) ↔ camera (vw): linear stretches, slower in front of each window. */
function buildMap(plan: Plan) {
  const cs = [0]
  const ss = [0]
  const to = (c: number, vhPerVw: number) => {
    const from = cs[cs.length - 1]
    if (c <= from) return
    cs.push(c)
    ss.push(ss[ss.length - 1] + (c - from) * vhPerVw)
  }
  const base = plan.pace / 100
  for (const p of plan.prods) {
    to(p - plan.reach, base)
    to(p - plan.dwell, base * 1.6)
    to(p + plan.dwell, plan.dwellVh / (2 * plan.dwell))
    to(p + plan.reach, base * 1.25)
  }
  to(plan.end, base)
  return { cs, ss, total: ss[ss.length - 1] }
}

function interp(xs: number[], ys: number[], x: number) {
  if (x <= xs[0]) return ys[0]
  for (let i = 1; i < xs.length; i++) {
    if (x <= xs[i]) return ys[i - 1] + ((x - xs[i - 1]) / (xs[i] - xs[i - 1])) * (ys[i] - ys[i - 1])
  }
  return ys[ys.length - 1]
}

/** The opening of a window `d` vw past the camera, in the stage's own pixels.
 * The radius is always half the width: a true arch at every size. */
function geometry(plan: Plan, d: number, W: number, H: number) {
  const u = W / 100
  const o = 1 - smooth((Math.abs(d) - plan.dwell) / (plan.reach - plan.dwell))
  const t = (lerp(plan.closed.top, plan.open.top, o) / 100) * H
  const b = (((1 - o) * plan.closed.sill) / 100) * H
  const w = Math.min(lerp(plan.closed.w, plan.open.w, o) * u, (H - t - b) * 2)
  const cx = W / 2 - d * u
  return { o, t, b, l: cx - w / 2, r: W - cx - w / 2, rad: w / 2, wx: -d * u }
}

const RIM_PAD = 13
const px = (v: number) => `${v.toFixed(1)}px`

const navWord = (href: string) => NAV.find((item) => item.href === href)?.label

function ProductScene({ id, pal }: { id: (typeof PRODUCTS)[number]['key']; pal: Palette }) {
  if (id === 'legalia') {
    return (
      <Iridescence
        color={pal.skies.legalia.color}
        base={pal.skies.legalia.base}
        blend={0.62}
        speed={0.3}
        amplitude={0}
        timeOffset={37}
      />
    )
  }
  if (id === 'precedentia') {
    return (
      <Galaxy density={1.1} glowIntensity={0.3} saturation={0} speed={0.45} twinkleIntensity={0.45} rotationSpeed={0.015} />
    )
  }
  return <Threads color={THREAD} amplitude={1.5} distance={0.35} />
}

export default function Walk({ pal }: { pal: Palette }) {
  const reduced = useReducedMotion()
  const [mode, setMode] = useState<'v' | 'h'>('v')
  const [narrow, setNarrow] = useState(false)
  const [live, setLive] = useState(-1)
  const [titleSeen, setTitleSeen] = useState(false)
  const plan = narrow ? NARROW : WIDE

  const trackRef = useRef<HTMLElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const anchorRef = useRef<HTMLSpanElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const rims = useRef<(CurvedLoopHandle | null)[]>([])
  const setRim = useCallback((i: number) => (h: CurvedLoopHandle | null) => void (rims.current[i] = h), [])

  // Sideways only where it is an enhancement: motion allowed and a viewport
  // tall enough for an open window to hold its copy.
  useLayoutEffect(() => {
    const motion = matchMedia('(prefers-reduced-motion: no-preference) and (min-height: 540px)')
    const small = matchMedia('(max-width: 760px)')
    const sync = () => {
      setMode(motion.matches ? 'h' : 'v')
      setNarrow(small.matches)
    }
    sync()
    motion.addEventListener('change', sync)
    small.addEventListener('change', sync)
    return () => {
      motion.removeEventListener('change', sync)
      small.removeEventListener('change', sync)
    }
  }, [])

  const leadWords = MANIFESTO.lead.split(' ')
  const tailWords = MANIFESTO.tail.split(' ')
  const wordCount = leadWords.length + tailWords.length

  /* ------------------------------------------------- standing still (v) */

  useEffect(() => {
    const stage = stageRef.current
    const anchor = anchorRef.current
    if (mode !== 'v' || !stage || !anchor) return
    const arts = Array.from(stage.querySelectorAll<HTMLElement>('.pw'))
    const place = () => {
      arts.forEach((a, i) => {
        const W = a.clientWidth
        const H = a.clientHeight
        const g = geometry(plan, 0, W, H)
        a.style.setProperty('--l', px(g.l))
        a.style.setProperty('--r', px(g.r))
        a.style.setProperty('--t', px(g.t))
        a.style.setProperty('--rad', px(g.rad))
        rims.current[i]?.set(archPath(g.l, W - g.r, g.t, H, RIM_PAD), 0)
      })
      const first = arts[0]
      if (first) anchor.style.top = `${first.offsetTop + stage.offsetTop}px`
    }
    const ro = new ResizeObserver(place)
    ro.observe(stage)
    place()
    document.fonts?.ready.then(place)
    return () => {
      ro.disconnect()
      anchor.style.removeProperty('top')
      for (const a of arts) for (const v of ['--l', '--r', '--t', '--rad']) a.style.removeProperty(v)
    }
  }, [mode, plan])

  /* ------------------------------------------------------ walking (h) */

  useEffect(() => {
    const track = trackRef.current
    const stage = stageRef.current
    const anchor = anchorRef.current
    if (mode !== 'h' || !track || !stage || !anchor) return

    const q = <T extends HTMLElement>(sel: string) => Array.from(stage.querySelectorAll<T>(sel))
    const layers = {
      far: stage.querySelector<HTMLElement>('.walk__far')!,
      wall: stage.querySelector<HTMLElement>('.walk__wall')!,
      text: stage.querySelector<HTMLElement>('.walk__text')!,
      fore: stage.querySelector<HTMLElement>('.walk__fore')!,
    }
    const mani = stage.querySelector<HTMLElement>('.mani__text')!
    const lead = stage.querySelector<HTMLElement>('.mani__lead')!
    const doors = q('.door')
    const arts = q('.pw')
    const names = arts.map((a) => Array.from(a.querySelectorAll<HTMLElement>('.pw__name')))
    const fill = stage.querySelector<HTMLElement>('.walk__progress i')!

    const setFar = gsap.quickSetter(layers.far, 'x', 'px')
    const setWall = gsap.quickSetter(layers.wall, 'x', 'px')
    const setText = gsap.quickSetter(layers.text, 'x', 'px')
    const setFore = gsap.quickSetter(layers.fore, 'x', 'px')
    const setLead = gsap.quickSetter(lead, 'x', 'px')
    const setFill = gsap.quickSetter(fill, 'scaleX')
    const nameX = names.map((pair) => pair.map((el) => gsap.quickSetter(el, 'x', 'px')))
    const leans = q('.lean').map((el) => gsap.quickSetter(el, 'skewX', 'deg'))

    const map = buildMap(plan)
    const PARK = 82
    const LIVE = plan.reach + 8
    let W = 0
    let H = 0
    let u = 1
    let c = 0
    let trackH = 0
    let liveNow = -1
    let seen = false
    const parked = arts.map(() => false)
    const nearNow = doors.map(() => '')

    const render = () => {
      setFar(-c * RATE.far * u)
      setWall(-c * RATE.wall * u)
      setText(-c * RATE.text * u)
      setFore(-c * RATE.fore * u)
      setFill(c / plan.end)

      if (c < plan.title + 20) {
        mani.style.setProperty('--w', (((c + 5) / plan.ink) * (wordCount + 3)).toFixed(2))
        setLead(-c * u * 0.1)
      }

      doors.forEach((el, i) => {
        const near = (1 - smooth(Math.abs(c - plan.doors[i]) / 36)).toFixed(3)
        if (near === nearNow[i]) return
        nearNow[i] = near
        el.style.setProperty('--near', near)
      })

      let next = -1
      arts.forEach((a, i) => {
        const d = c - plan.prods[i]
        if (Math.abs(d) > PARK) {
          if (!parked[i]) {
            parked[i] = true
            a.classList.add('is-parked')
            a.classList.remove('is-open')
          }
          return
        }
        if (parked[i]) {
          parked[i] = false
          a.classList.remove('is-parked')
        }
        const g = geometry(plan, d, W, H)
        const s = a.style
        s.setProperty('--l', px(g.l))
        s.setProperty('--r', px(g.r))
        s.setProperty('--t', px(g.t))
        s.setProperty('--b', px(g.b))
        s.setProperty('--rad', px(g.rad))
        s.setProperty('--wx', px(g.wx))
        s.setProperty('--o', g.o.toFixed(4))
        // Copy arrives while the camera is still closing in, and is all there
        // by the time the window is centred.
        s.setProperty('--q', ((d + 24) / 24).toFixed(4))
        a.classList.toggle('is-open', g.o > 0.5)
        const nx = -d * RATE.text * u
        for (const set of nameX[i]) set(nx)
        rims.current[i]?.set(archPath(g.l, W - g.r, g.t, H - g.b, RIM_PAD), -c * u * 0.5)
        if (Math.abs(d) < LIVE) next = i
      })
      if (next !== liveNow) {
        liveNow = next
        setLive(next)
      }
      if (!seen && c > plan.title - 54) {
        seen = true
        setTitleSeen(true)
      }
    }

    const camAt = (progress: number) => interp(map.ss, map.cs, progress * map.total)

    const st = ScrollTrigger.create({
      trigger: track,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: (self) => {
        c = camAt(self.progress)
        render()
      },
      onRefresh: (self) => {
        c = camAt(self.progress)
        render()
      },
      onToggle: (self) => {
        if (self.isActive) gsap.ticker.add(tick)
        else gsap.ticker.remove(tick)
      },
    })

    /** Page scroll position at which the camera stands at `cc`. */
    const yFor = (cc: number) => st.start + (interp(map.cs, map.ss, clamp(cc, 0, plan.end)) / map.total) * (st.end - st.start)

    const layout = () => {
      W = stage.clientWidth
      H = stage.clientHeight
      u = W / 100
      stage.style.setProperty('--u', `${u}px`)
      const h = Math.round(H * (1 + map.total / 100))
      // `#produse` lands where the first window has just opened.
      anchor.style.top = `${Math.round((interp(map.cs, map.ss, plan.prods[0] - plan.dwell * 0.6) / 100) * H)}px`
      if (h !== trackH) {
        trackH = h
        track.style.height = `${h}px`
        ScrollTrigger.refresh()
      } else render()
    }

    // Scroll velocity leans the big type and the doors a degree or two, and
    // lets go when the walk stops. Runs only while the stage is stuck.
    let prev = 0
    let lean = 0
    function tick() {
      const v = c - prev
      prev = c
      const target = clamp(v / 4, -1, 1) * 2
      if (Math.abs(target) < 0.004 && Math.abs(lean) < 0.004) {
        if (lean !== 0) {
          lean = 0
          for (const set of leans) set(0)
        }
        return
      }
      lean += (target - lean) * 0.14
      for (const set of leans) set(-lean)
    }

    /* Gliding: every way of moving that is not the wheel goes through here. */
    const proxy = { c: 0 }
    let glide: gsap.core.Tween | null = null
    const glideTo = (cc: number, duration = 1.1) => {
      glide?.kill()
      proxy.c = c
      glide = gsap.to(proxy, {
        c: clamp(cc, 0, plan.end),
        duration,
        ease: easeOut,
        onUpdate: () => scrollPageTo(yFor(proxy.c)),
      })
    }

    /* Drag: the wall follows the hand, then coasts. */
    let drag: { x: number; c: number; moved: boolean; lastX: number; lastT: number; v: number } | null = null
    const onDragMove = (e: PointerEvent) => {
      if (!drag) return
      const dx = e.clientX - drag.x
      if (!drag.moved && Math.abs(dx) > 5) {
        drag.moved = true
        stage.classList.add('is-dragging')
        getSelection()?.removeAllRanges()
      }
      if (!drag.moved) return
      const now = performance.now()
      const dt = Math.max(1, now - drag.lastT)
      drag.v = lerp(drag.v, -(e.clientX - drag.lastX) / u / dt, 0.5)
      drag.lastX = e.clientX
      drag.lastT = now
      scrollPageTo(yFor(drag.c - dx / u))
    }
    const onDragEnd = () => {
      window.removeEventListener('pointermove', onDragMove)
      window.removeEventListener('pointerup', onDragEnd)
      window.removeEventListener('pointercancel', onDragEnd)
      if (!drag) return
      const { moved, v, lastT } = drag
      drag = null
      if (!moved) return
      stage.classList.remove('is-dragging')
      // Swallow the click that ends a drag started on a link.
      const swallow = (e: MouseEvent) => {
        e.preventDefault()
        e.stopPropagation()
      }
      window.addEventListener('click', swallow, { capture: true, once: true })
      setTimeout(() => window.removeEventListener('click', swallow, { capture: true }), 60)
      if (performance.now() - lastT < 80 && Math.abs(v) > 0.004) glideTo(c + v * 340, 1.2)
    }
    const onDragStart = (e: PointerEvent) => {
      if (!e.isTrusted || e.pointerType === 'touch' || e.button !== 0 || !st.isActive) return
      glide?.kill()
      drag = { x: e.clientX, c, moved: false, lastX: e.clientX, lastT: performance.now(), v: 0 }
      window.addEventListener('pointermove', onDragMove)
      window.addEventListener('pointerup', onDragEnd)
      window.addEventListener('pointercancel', onDragEnd)
    }

    /* Arrow keys step from one thing on the wall to the next. */
    const stops = [0, plan.title, ...plan.doors, ...plan.prods, plan.end]
    const onKey = (e: KeyboardEvent) => {
      if (!st.isActive || e.altKey || e.metaKey || e.ctrlKey || e.shiftKey) return
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
      if ((e.target as HTMLElement).closest('input, textarea, select, [contenteditable="true"], [role="radiogroup"]')) return
      const next =
        e.key === 'ArrowRight' ? stops.find((s) => s > c + 1.5) : [...stops].reverse().find((s) => s < c - 1.5)
      if (next === undefined) return
      e.preventDefault()
      glideTo(next)
    }

    /* Keyboard focus walks the camera to whatever was focused, so the ring is
       never clipped by the stage or hidden behind a closed window. */
    const onFocus = (e: FocusEvent) => {
      const el = e.target as HTMLElement
      if (!el.matches(':focus-visible')) return
      const host = el.closest<HTMLElement>('[data-c]')
      if (!host) return
      const cc = Number(host.dataset.c)
      glide?.kill()
      requestAnimationFrame(() => scrollPageTo(yFor(cc)))
    }

    const ro = new ResizeObserver(layout)
    ro.observe(stage)
    stage.addEventListener('pointerdown', onDragStart)
    stage.addEventListener('focusin', onFocus)
    window.addEventListener('keydown', onKey)
    layout()

    return () => {
      ro.disconnect()
      stage.removeEventListener('pointerdown', onDragStart)
      stage.removeEventListener('focusin', onFocus)
      window.removeEventListener('keydown', onKey)
      onDragEnd()
      glide?.kill()
      gsap.ticker.remove(tick)
      st.kill()
      track.style.removeProperty('height')
      anchor.style.removeProperty('top')
      stage.style.removeProperty('--u')
      stage.classList.remove('is-dragging')
      mani.style.removeProperty('--w')
      gsap.set([...Object.values(layers), lead, fill, ...names.flat(), ...q('.lean')], { clearProps: 'transform' })
      for (const el of doors) el.style.removeProperty('--near')
      for (const a of arts) {
        a.classList.remove('is-parked', 'is-open')
        for (const v of ['--l', '--r', '--t', '--b', '--rad', '--wx', '--o', '--q']) a.style.removeProperty(v)
      }
      setLive(-1)
    }
  }, [mode, plan, wordCount])

  /* The demo video plays only while Legalia's window is the one in front. */
  const legaliaIndex = PRODUCTS.findIndex((p) => p.key === 'legalia')
  useEffect(() => {
    const video = videoRef.current
    if (!video || reduced) return
    if (mode === 'h') {
      if (live === legaliaIndex) video.play().catch(() => {})
      else video.pause()
      return
    }
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) video.play().catch(() => {})
      else video.pause()
    })
    io.observe(video)
    return () => io.disconnect()
  }, [mode, live, legaliaIndex, reduced])

  const stops = [plan.title, ...plan.doors, ...plan.prods]

  return (
    <section className={`walk walk--${mode}${narrow ? ' walk--narrow' : ''}`} ref={trackRef} data-day="0.15,1,1,1,1.2">
      <span className="walk__anchor" id="produse" ref={anchorRef} />
      <div className="walk__stage" ref={stageRef} data-cursor-drag={mode === 'h' ? '' : undefined}>
        <div className="walk__layer walk__far" aria-hidden="true">
          {FAR.map((a, i) => (
            <span
              className="arch at"
              key={i}
              style={{ '--s': a.s, '--aw': a.w, '--ah': `${a.h}%` } as CSSProperties}
            />
          ))}
        </div>

        <div className="walk__layer walk__text">
          <div className="mani at" style={{ '--s': 2 } as CSSProperties}>
            <p className="mani__text">
              <span className="mani__lead lean">
                {leadWords.map((w, i) => (
                  <span key={i} className="w" style={{ '--i': i } as CSSProperties}>
                    {w}{' '}
                  </span>
                ))}
              </span>
              <em className="serif mani__tail">
                {tailWords.map((w, i) => (
                  <span key={i} className="w" style={{ '--i': leadWords.length + i } as CSSProperties}>
                    {w}{' '}
                  </span>
                ))}
              </em>
            </p>
          </div>

          <div className="pil__head at lean" style={{ '--s': plan.title } as CSSProperties}>
            <Title {...PILLARS_TITLE} mode="chars" armed={mode === 'h' ? titleSeen : undefined} />
          </div>
        </div>

        <div className="walk__layer walk__wall">
          <ul className="doors">
            {PILLARS.map((p, i) => (
              <li
                className={`door door--${p.key} at lean`}
                key={p.key}
                data-c={plan.doors[i]}
                style={{ '--s': plan.doors[i] } as CSSProperties}
              >
                <a className="door__link" href={p.href} data-cursor={navWord(p.href)}>
                  <span className="door__light" aria-hidden="true" />
                  <span className="door__body">
                    <h3 className="door__title">{p.title}</h3>
                    <p className="door__text">{p.text}</p>
                  </span>
                  <span className="door__go">
                    <Arrow />
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div className="walk__products">
          <h2 className="sr-only" id="produse-title">
            {PRODUCTS_TITLE.lead} {PRODUCTS_TITLE.tail}
          </h2>
          {PRODUCTS.map((product, i) => {
            const tone = pal.skies[product.key].tone
            return (
              <article className={`pw pw--${product.key} pw--${tone}`} key={product.key} data-c={plan.prods[i]}>
                <p className="pw__name pw__name--wall serif lean" aria-hidden="true">
                  {product.name}
                </p>
                <div className="pw__open">
                  <Scene className="pw__sky" margin="5% 0px" poster={<div className={`sky sky--${product.key}`} />}>
                    {mode === 'v' || live === i ? <ProductScene id={product.key} pal={pal} /> : null}
                  </Scene>
                  {product.key === 'legalia' && (
                    <div className="pw__media" aria-hidden="true">
                      <div className="phone phone--a">
                        <img src={LEGALIA_MEDIA.screens[1]} width="588" height="1040" alt="" loading="lazy" decoding="async" />
                      </div>
                      <div className="phone phone--b">
                        <img src={LEGALIA_MEDIA.screens[3]} width="588" height="1040" alt="" loading="lazy" decoding="async" />
                      </div>
                      <div className="phone phone--c">
                        <img src={LEGALIA_MEDIA.screens[4]} width="588" height="1040" alt="" loading="lazy" decoding="async" />
                      </div>
                      <div className="phone phone--v">
                        <video
                          ref={videoRef}
                          src={LEGALIA_MEDIA.video}
                          poster={LEGALIA_MEDIA.poster}
                          width="440"
                          height="778"
                          muted
                          loop
                          playsInline
                          preload="none"
                          tabIndex={-1}
                        />
                      </div>
                    </div>
                  )}
                  <h3 className="pw__name pw__name--in serif lean">{product.name}</h3>
                  <div className="pw__body">
                    <p className="sr-only">{product.label}</p>
                    <p className="pw__line">{product.line}</p>
                    <ul className="pw__facts">
                      {product.facts.map((fact) => (
                        <li key={fact}>{fact}</li>
                      ))}
                    </ul>
                    <Pill href={product.href} tone={tone === 'light' ? 'light' : 'ink'} word={product.name}>
                      {PRODUCT_CTA}
                      <span className="sr-only"> — {product.name}</span>
                    </Pill>
                  </div>
                </div>
                <CurvedLoop ref={setRim(i)} text={product.label} className="pw__rim" />
              </article>
            )
          })}
        </div>

        <div className="walk__layer walk__fore" aria-hidden="true">
          {plan.cols.map(([s, w], i) => (
            <span className="col at" key={i} style={{ '--s': s, '--cw': w } as CSSProperties} />
          ))}
        </div>

        <div className="walk__progress" aria-hidden="true">
          <i />
          {stops.map((s) => (
            <b key={s} style={{ '--at': s / plan.end } as CSSProperties} />
          ))}
        </div>
      </div>
    </section>
  )
}
