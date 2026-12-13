import { type CSSProperties, Fragment, useEffect, useRef } from 'react'
import { PRODUCT_CTA, PRODUCTS, PRODUCTS_LABEL, type ProductKey } from '../shared/content'
import { gsap, ScrollTrigger, useReducedMotion } from '../shared/motion'
import { Arrow } from './Hero'

/* Each poster's image is one geometric motif on the module, driven by the
   poster's own scroll progress (--grow, set in <Products>). */

/** Emmi — a voice signal: five concentric arcs (five channels), each twice as
 * heavy as the one inside it, turning at their own rates. */
const RINGS = [
  { r: 45, w: 10, sweep: 300, a0: -20, spin: 260 },
  { r: 74, w: 20, sweep: 250, a0: 40, spin: -210 },
  { r: 120, w: 40, sweep: 200, a0: 160, spin: 170 },
  { r: 198, w: 80, sweep: 150, a0: -80, spin: -130 },
  { r: 304, w: 90, sweep: 105, a0: 200, spin: 95 },
]
const LIME_RING = 2

function EmmiMotif() {
  return (
    <svg className="motif motif-emmi" viewBox="0 0 700 700" aria-hidden="true">
      <circle cx="350" cy="350" r="22" fill="currentColor" />
      {RINGS.map((ring, i) => {
        const c = 2 * Math.PI * ring.r
        return (
          <circle
            key={ring.r}
            className={i === LIME_RING ? 'is-lime' : undefined}
            cx="350"
            cy="350"
            r={ring.r}
            fill="none"
            strokeWidth={ring.w}
            strokeDasharray={`${(ring.sweep / 360) * c} ${c}`}
            style={{ '--a0': `${ring.a0}deg`, '--spin': `${ring.spin}deg` } as CSSProperties}
          />
        )
      })}
    </svg>
  )
}

/** Legalia — study progress: seven bars on seven columns, stepping up. */
const BARS = [0, 1, 2, 3, 4, 5, 6]
const LIME_BAR = 4

function LegaliaMotif() {
  return (
    <div className="motif motif-legalia" aria-hidden="true">
      {BARS.map((k) => (
        <i key={k} className={k === LIME_BAR ? 'is-lime' : undefined} style={{ '--k': k } as CSSProperties} />
      ))}
    </div>
  )
}

/** Precedentia — search: a matrix of decisions read row by row; the few that
 * answer the question stay behind as large discs. */
const DOT_COLS = 14
const DOT_ROWS = 8
const DOT_COUNT = DOT_COLS * DOT_ROWS
const FOUND = new Set([17, 24, 48, 68, 72, 92, 103])

function dotClass(i: number, head: number): string {
  if (i < head) return FOUND.has(i) ? 'is-found' : 'is-read'
  return i === head ? 'is-head' : ''
}

function PrecedentiaMotif() {
  return (
    <svg
      className="motif motif-prec"
      viewBox={`0 0 ${DOT_COLS} ${DOT_ROWS}`}
      preserveAspectRatio="xMinYMax meet"
      aria-hidden="true"
    >
      {Array.from({ length: DOT_COUNT }, (_, i) => (
        // Settled state by default: everything read, the found ones standing.
        <circle
          key={i}
          className={dotClass(i, DOT_COUNT)}
          cx={(i % DOT_COLS) + 0.5}
          cy={Math.floor(i / DOT_COLS) + 0.5}
          r="0.1"
        />
      ))}
    </svg>
  )
}

const MOTIF: Record<ProductKey, () => React.JSX.Element> = {
  emmi: EmmiMotif,
  legalia: LegaliaMotif,
  precedentia: PrecedentiaMotif,
}

const FIELD: Record<ProductKey, string> = {
  emmi: 'f-cobalt',
  legalia: 'f-ink',
  precedentia: 'f-paper',
}

/**
 * Three posters that stack: every poster is `position: sticky` in one shared
 * track, with a dwell spacer after it, so each one stays up while its motif
 * plays and is then covered by the next. One ScrollTrigger on the (non-sticky)
 * track turns scroll position into per-poster progress variables:
 *   --in    0→1 while the poster rises into the viewport
 *   --grow  0→1 from just before it lands until its dwell ends (the motif)
 *   --out   0→1 while the next poster covers it (it steps back)
 */
export function Products() {
  const ref = useRef<HTMLElement | null>(null)
  const reduced = useReducedMotion()

  useEffect(() => {
    const stack = ref.current
    if (!stack) return
    if (reduced) {
      stack.classList.add('is-static')
      return () => stack.classList.remove('is-static')
    }

    const posters = Array.from(stack.querySelectorAll<HTMLElement>('.poster'))
    const gap = stack.querySelector<HTMLElement>('.stack__gap')
    const dots = Array.from(stack.querySelectorAll<SVGCircleElement>('.motif-prec circle'))
    const clamp = gsap.utils.clamp(0, 1)
    let head = -1

    const readDots = (grow: number) => {
      const next = Math.round(grow * DOT_COUNT)
      if (next === head) return
      head = next
      dots.forEach((dot, i) => dot.setAttribute('class', dotClass(i, head)))
    }

    const update = (self: ScrollTrigger) => {
      const vh = window.innerHeight
      const ph = posters[0].offsetHeight
      const gh = gap ? gap.offsetHeight : vh * 0.6
      const s = self.scroll() - (self.start + vh) // 0 when the track's top meets the viewport's top
      posters.forEach((el, i) => {
        const top = i * (ph + gh)
        const last = i === posters.length - 1
        const grow = clamp((s - (top - vh * 0.5)) / (vh * 0.5 + gh * 0.9))
        el.style.setProperty('--in', clamp((s - (top - vh)) / vh).toFixed(4))
        el.style.setProperty('--grow', grow.toFixed(4))
        el.style.setProperty('--out', last ? '0' : clamp((s - (top + gh)) / vh).toFixed(4))
        if (last) readDots(grow)
      })
    }

    const st = ScrollTrigger.create({
      trigger: stack,
      start: 'top bottom',
      end: 'bottom top',
      onUpdate: update,
      onRefresh: update,
    })
    return () => {
      st.kill()
      posters.forEach((el) => ['--in', '--grow', '--out'].forEach((v) => el.style.removeProperty(v)))
      dots.forEach((dot, i) => dot.setAttribute('class', dotClass(i, DOT_COUNT)))
    }
  }, [reduced])

  return (
    <section ref={ref} id="produse" className="stack" aria-labelledby="produse-titlu">
      <h2 id="produse-titlu" className="sr-only">
        {PRODUCTS_LABEL}
      </h2>
      {PRODUCTS.map((product) => {
        const Motif = MOTIF[product.key]
        return (
          <Fragment key={product.key}>
            <article className={`poster poster--${product.key}`}>
              <div className={`poster__inner ${FIELD[product.key]}`}>
                <div className="poster__top">
                  <div className="poster__motif">
                    <Motif />
                  </div>
                  <div className="poster__info">
                    <p className="poster__label">{product.label}</p>
                    <ul className="poster__facts">
                      {product.facts.map((fact) => (
                        <li key={fact}>{fact}</li>
                      ))}
                    </ul>
                    <a className="pill" href={product.href}>
                      {PRODUCT_CTA}
                      <Arrow />
                    </a>
                  </div>
                </div>
                <h3 className="poster__name d">{product.name}</h3>
              </div>
            </article>
            <div className="stack__gap" />
          </Fragment>
        )
      })}
    </section>
  )
}
