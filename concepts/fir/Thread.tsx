/**
 * The thread: one SVG path through every `[data-station]` in document order,
 * lit from the hero node down to a tip that rides at 62% of the viewport.
 *
 * Geometry is measured from the DOM (station centres), so the layout owns the
 * route — CSS moves a station, the thread follows — and it is rebuilt whenever
 * <main> changes size (fonts arriving, an FAQ answer opening, a breakpoint).
 *
 * Only two things change per scroll frame: the height of one clip rect (the
 * path is monotonic in y, so a rect reveals exactly "the thread so far") and
 * the head's transform. No dash animation on a page-long path, no filters —
 * the glow is a second, wider, low-opacity stroke.
 */
import { useEffect, useRef } from 'react'
import { ScrollTrigger, useReducedMotion } from '../shared/motion'

/** Where the tip rides, as a fraction of viewport height. The services rows
 * use the same line for their focus trigger, so the tip is what lights them. */
export const TIP_LINE = 0.62

/** Written by the hero's load timeline (0 → 1) so the thread leaves the node
 * only after the channel lines have arrived. */
export const threadState = { intro: 0, update: () => {} }

type Pt = { x: number; y: number }

function route(pts: Pt[]): string {
  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]
    const b = pts[i]
    const dx = b.x - a.x
    const dy = b.y - a.y
    if (Math.abs(dx) < 1 || dy <= 1) {
      d += ` L ${b.x.toFixed(1)} ${b.y.toFixed(1)}`
      continue
    }
    // Run straight down, then swing across in one S just before the station.
    const s = Math.min(dy, Math.max(240, Math.abs(dx) * 0.85))
    const y0 = b.y - s
    if (y0 > a.y + 1) d += ` L ${a.x.toFixed(1)} ${y0.toFixed(1)}`
    d += ` C ${a.x.toFixed(1)} ${(y0 + s * 0.55).toFixed(1)}, ${b.x.toFixed(1)} ${(b.y - s * 0.55).toFixed(1)}, ${b.x.toFixed(1)} ${b.y.toFixed(1)}`
  }
  return d
}

export function Thread({ rootRef }: { rootRef: React.RefObject<HTMLElement | null> }) {
  const reduced = useReducedMotion()
  const svgRef = useRef<SVGSVGElement>(null)
  const trackRef = useRef<SVGPathElement>(null)
  const glowRef = useRef<SVGPathElement>(null)
  const coreRef = useRef<SVGPathElement>(null)
  const clipRef = useRef<SVGRectElement>(null)
  const headRef = useRef<SVGGElement>(null)
  const channelsRef = useRef<SVGGElement>(null)

  useEffect(() => {
    const root = rootRef.current
    const svg = svgRef.current
    const core = coreRef.current
    if (!root || !svg || !core) return

    let stations: { el: HTMLElement; y: number }[] = []
    let ys: number[] = []
    let xs: number[] = []
    let startY = 0
    let endY = 0
    let rootTop = 0
    let lit = -1
    let force = true

    const xAt = (y: number): number => {
      let lo = 0
      let hi = ys.length - 1
      while (lo < hi) {
        const mid = (lo + hi) >> 1
        if (ys[mid] < y) lo = mid + 1
        else hi = mid
      }
      return xs[lo] ?? 0
    }

    const update = () => {
      if (!ys.length) return
      const target = reduced ? endY : window.scrollY + window.innerHeight * TIP_LINE - rootTop
      const clamped = Math.min(endY, Math.max(startY, target))
      const tip = reduced ? endY : startY + (clamped - startY) * threadState.intro
      clipRef.current?.setAttribute('height', (tip + 1).toFixed(1))
      headRef.current?.setAttribute('transform', `translate(${xAt(tip).toFixed(1)} ${tip.toFixed(1)})`)
      // Stations are sorted by y, so one moving index covers both directions.
      let next = lit
      while (next + 1 < stations.length && stations[next + 1].y <= tip + 2) next++
      while (next >= 0 && stations[next].y > tip + 2) next--
      if (next !== lit || force) {
        stations.forEach((s, i) => s.el.classList.toggle('is-lit', i <= next))
        lit = next
        force = false
      }
    }

    const build = () => {
      const rb = root.getBoundingClientRect()
      rootTop = rb.top + window.scrollY
      const w = root.clientWidth
      const h = root.scrollHeight
      svg.setAttribute('width', String(w))
      svg.setAttribute('height', String(h))
      svg.setAttribute('viewBox', `0 0 ${w} ${h}`)
      clipRef.current?.setAttribute('width', String(w))

      const els = Array.from(root.querySelectorAll<HTMLElement>('[data-station]'))
      const pts: Pt[] = []
      stations = []
      for (const el of els) {
        if (el.offsetParent === null) continue // display: none at this breakpoint
        const r = el.getBoundingClientRect()
        const p = { x: r.left + r.width / 2 - rb.left, y: r.top + r.height / 2 - rb.top }
        if (pts.length && p.y <= pts[pts.length - 1].y) continue
        pts.push(p)
        if (el.dataset.station !== 'pass') stations.push({ el, y: p.y })
      }
      if (pts.length < 2) return

      const d = route(pts)
      trackRef.current?.setAttribute('d', d)
      glowRef.current?.setAttribute('d', d)
      core.setAttribute('d', d)
      startY = pts[0].y
      endY = pts[pts.length - 1].y

      // y → x lookup for the head.
      const total = core.getTotalLength()
      const step = 10
      ys = []
      xs = []
      for (let l = 0; l <= total; l += step) {
        const p = core.getPointAtLength(l)
        ys.push(p.y)
        xs.push(p.x)
      }

      // The five channel lines: in from the right edge, down into the node.
      const node = pts[0]
      const labels = Array.from(root.querySelectorAll<HTMLElement>('[data-channel]'))
      const paths = channelsRef.current ? Array.from(channelsRef.current.querySelectorAll('path')) : []
      labels.forEach((label, i) => {
        const r = label.getBoundingClientRect()
        const sx = w + 2
        const sy = r.bottom + 7 - rb.top
        const cd = `M ${sx} ${sy.toFixed(1)} C ${(sx - (sx - node.x) * 0.55).toFixed(1)} ${sy.toFixed(1)}, ${node.x.toFixed(1)} ${(node.y - (node.y - sy) * 0.72).toFixed(1)}, ${node.x.toFixed(1)} ${node.y.toFixed(1)}`
        // Three strokes per channel: resting line, lit line, travelling pulse.
        for (let k = 0; k < 3; k++) paths[i * 3 + k]?.setAttribute('d', cd)
      })

      lit = -1
      force = true
      update()
    }

    threadState.update = update
    if (reduced) threadState.intro = 1

    let raf = 0
    const schedule = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(build)
    }
    const ro = new ResizeObserver(schedule)
    ro.observe(root)
    build()
    document.fonts?.ready.then(schedule)

    const st = reduced ? null : ScrollTrigger.create({ start: 0, end: 'max', onUpdate: update })

    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      st?.kill()
      threadState.update = () => {}
    }
  }, [rootRef, reduced])

  return (
    <svg ref={svgRef} className="thread" aria-hidden="true" focusable="false">
      <defs>
        <clipPath id="fir-lit" clipPathUnits="userSpaceOnUse">
          <rect ref={clipRef} x="0" y="0" width="0" height="0" />
        </clipPath>
      </defs>
      <g ref={channelsRef} className="thread__channels">
        {[0, 1, 2, 3, 4].map((i) => (
          <g key={i} style={{ '--i': i } as React.CSSProperties}>
            <path className="thread__channel-rest" />
            <path className="thread__channel-lit" pathLength={1} />
            <path className="thread__channel-pulse" pathLength={1} />
          </g>
        ))}
      </g>
      <path ref={trackRef} className="thread__track" />
      <g clipPath="url(#fir-lit)">
        <path ref={glowRef} className="thread__glow" />
        <path ref={coreRef} className="thread__core" />
      </g>
      <g ref={headRef} className="thread__head">
        <circle r="16" className="thread__head-halo" />
        <circle r="7" className="thread__head-mid" />
        <circle r="2.4" className="thread__head-dot" />
      </g>
    </svg>
  )
}
