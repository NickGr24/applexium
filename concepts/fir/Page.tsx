import { lazy, useEffect, useId, useMemo, useRef, useState } from 'react'
import ro from '../../src/i18n/ro.json'
import {
  CASE_STUDIES,
  CHANNELS,
  CLIENT_LOGOS,
  CONTACT_HREF,
  FAQ,
  FAQ_TITLE,
  FINAL,
  FOOTER,
  HERO,
  MANIFESTO,
  NAV,
  PORTFOLIO,
  PRODUCT_CTA,
  PRODUCTS,
  PRODUCTS_LABEL,
  SERVICES,
  SERVICES_TITLE,
  STATS,
  STATS_TITLE,
} from '../shared/content'
import {
  easeOut,
  gsap,
  Scene,
  ScrollTrigger,
  usePointerVars,
  useReducedMotion,
  useScrollVar,
  useSmoothScroll,
} from '../shared/motion'
import { finalRaysIntensity } from './bits/intensity'
import { attachProximity } from './proximity'
import { Thread, threadState, TIP_LINE } from './Thread'

const HeroRays = lazy(() => import('./bits/scenes').then((m) => ({ default: m.HeroRays })))
const FinalRays = lazy(() => import('./bits/scenes').then((m) => ({ default: m.FinalRays })))
const FarStars = lazy(() => import('./bits/scenes').then((m) => ({ default: m.FarStars })))
const EmmiThreads = lazy(() => import('./bits/scenes').then((m) => ({ default: m.EmmiThreads })))
const LegaliaVeil = lazy(() => import('./bits/scenes').then((m) => ({ default: m.LegaliaVeil })))
const PrecedentiaGalaxy = lazy(() => import('./bits/scenes').then((m) => ({ default: m.PrecedentiaGalaxy })))

const PRODUCT_SCENE = { emmi: EmmiThreads, legalia: LegaliaVeil, precedentia: PrecedentiaGalaxy } as const

const TIP = `${Math.round(TIP_LINE * 100)}%`

function Arrow() {
  return (
    <svg className="arrow" viewBox="0 0 12 12" width="12" height="12" aria-hidden="true" focusable="false">
      <path d="M2 2 L10 10 M10 3.5 V10 H3.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  )
}

/* ------------------------------------------------------------------ nav */

function Nav() {
  const [open, setOpen] = useState(false)
  const menuId = useId()

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <header className={`nav${open ? ' is-open' : ''}`}>
      <a className="nav__brand" href="/fir/">
        <img src="/brand/applexium-horizontal.png" alt="Applexium" width="121" height="30" />
      </a>
      <button
        type="button"
        className="nav__toggle"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={open ? ro.nav.menuClose : ro.nav.menuOpen}
        onClick={() => setOpen((v) => !v)}
      >
        <span />
        <span />
      </button>
      <nav id={menuId} className="nav__menu" aria-label={ro.nav.primary}>
        <ul>
          {NAV.map((item) => (
            <li key={item.label}>
              <a href={item.href} onClick={() => setOpen(false)}>
                {item.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  )
}

/* ----------------------------------------------------------------- hero */

function Hero() {
  const reduced = useReducedMotion()
  const pointerRef = usePointerVars<HTMLElement>()
  const titleRef = useRef<HTMLHeadingElement>(null)
  const progress = useRef(0)

  // Scroll depth: light, type and aside leave at three different rates; the
  // thread and its channel lines stay put (they are the fixed plane).
  useEffect(() => {
    const el = pointerRef.current
    if (!el || reduced) return
    const st = ScrollTrigger.create({
      trigger: el,
      start: 'top top',
      end: 'bottom top',
      onUpdate: (self) => {
        progress.current = self.progress
        el.style.setProperty('--p', self.progress.toFixed(4))
      },
    })
    return () => st.kill()
  }, [pointerRef, reduced])

  // Load choreography, once: lines in, node ignites, thread leaves the node.
  useEffect(() => {
    if (reduced) return
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: easeOut } })
      tl.from('.hero .line__in', { yPercent: 112, duration: 1.15, stagger: 0.1 }, 0.05)
        .from('.hero__channels li', { opacity: 0, x: 14, duration: 0.8, stagger: 0.09 }, 0.15)
        .fromTo(
          '.thread__channel-lit',
          { strokeDashoffset: 1 },
          { strokeDashoffset: 0, duration: 1.35, stagger: 0.09 },
          0.2,
        )
        .from('.station--node', { scale: 0.3, opacity: 0, duration: 0.8 }, 1.15)
        .to(threadState, { intro: 1, duration: 1.5, onUpdate: () => threadState.update() }, 1.3)
        .from('.hero__aside > *', { opacity: 0, y: 16, duration: 0.9, stagger: 0.08 }, 0.55)
        .from('.hero__trusted', { opacity: 0, duration: 1 }, 0.95)
        .add(() => document.documentElement.classList.add('is-intro-done'))
    })
    return () => ctx.revert()
  }, [reduced])

  useEffect(() => {
    const el = titleRef.current
    if (!el) return
    return attachProximity(el, () => -progress.current * 0.07 * window.innerHeight)
  }, [])

  return (
    <section className="hero" ref={pointerRef}>
      <div className="hero__light">
        <Scene poster={<div className="poster poster--rays" />} margin="0px">
          <HeroRays />
        </Scene>
      </div>

      <ul className="hero__channels">
        {CHANNELS.map((c) => (
          <li key={c} data-channel>
            {c}
          </li>
        ))}
      </ul>

      <div className="container hero__grid">
        <span className="station station--node" data-station="node">
          <span className="station__label">{PRODUCTS[0].name}</span>
        </span>

        <div className="hero__main">
          <span className="station" data-station />
          <h1 className="hero__title display" ref={titleRef} aria-label={HERO.lines.join(' ')}>
            {HERO.lines.map((line, i) => (
              <span className={`line line--${i}`} key={line} aria-hidden="true">
                <span className="line__in" data-split>
                  {line}
                </span>
              </span>
            ))}
          </h1>

          <div className="hero__trusted">
            <span>{HERO.trusted}</span>
            <ul>
              {CLIENT_LOGOS.filter((c) => c.hero).map((c) => (
                <li key={c.name} className={c.tall ? 'is-tall' : undefined}>
                  <img src={c.heroSrc} alt={c.name} width={c.w} height={c.h} />
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="hero__aside">
          <p>{HERO.sub}</p>
          <div className="hero__actions">
            <a className="pill" href={CONTACT_HREF}>
              {HERO.primary}
              <Arrow />
            </a>
            <a className="link" href="#servicii">
              {HERO.ghost}
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------ manifesto */

function Manifesto() {
  const reduced = useReducedMotion()
  const sectionRef = useScrollVar<HTMLElement>('--p')
  const textRef = useRef<HTMLParagraphElement>(null)
  const words = useMemo(() => MANIFESTO.split(' '), [])

  // Words go from dim to lit as the thread passes — scrubbed, not timed.
  useEffect(() => {
    const el = textRef.current
    if (!el || reduced) return
    const spans = Array.from(el.querySelectorAll<HTMLElement>('.w'))
    el.classList.add('is-scrub')
    let lit = -1
    const st = ScrollTrigger.create({
      trigger: el,
      start: 'top 78%',
      end: 'bottom 52%',
      onUpdate: (self) => {
        const next = Math.round(self.progress * spans.length)
        if (next === lit) return
        spans.forEach((s, i) => s.classList.toggle('is-on', i < next))
        lit = next
      },
    })
    return () => {
      st.kill()
      el.classList.remove('is-scrub')
    }
  }, [reduced])

  return (
    <section className="manifesto" ref={sectionRef}>
      <div className="manifesto__stars">
        <Scene poster={<div className="poster poster--stars" />}>
          <FarStars />
        </Scene>
      </div>
      <div className="container manifesto__inner">
        <span className="station" data-station />
        <p className="manifesto__text display" ref={textRef}>
          {words.map((w, i) => (
            <span className="w" key={i}>
              {w}{' '}
            </span>
          ))}
        </p>
      </div>
    </section>
  )
}

/* -------------------------------------------------------------- gallery */

/** Arc length of a quadratic quarter-corner, per unit radius. */
const Q = 1.6232
const CORNER = 28
/** Stations of the three products along the horizontal run (fraction of it). */
const STOPS = [0.1, 0.5, 0.9]

function Gallery() {
  const reduced = useReducedMotion()
  const trackRef = useRef<HTMLElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const railRef = useRef<HTMLDivElement>(null)
  const pathRef = useRef<SVGPathElement>(null)
  const glowRef = useRef<SVGPathElement>(null)
  const restRef = useRef<SVGPathElement>(null)
  const headRef = useRef<SVGGElement>(null)
  const [horizontal, setHorizontal] = useState(false)

  // Horizontal only where it is an enhancement: wide screens, motion allowed.
  useEffect(() => {
    const mq = matchMedia('(min-width: 900px) and (min-height: 560px) and (prefers-reduced-motion: no-preference)')
    const sync = () => setHorizontal(mq.matches)
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [reduced])

  useEffect(() => {
    const track = trackRef.current
    const stage = stageRef.current
    const rail = railRef.current
    const path = pathRef.current
    if (!horizontal || !track || !stage || !rail || !path) return

    const panels = Array.from(rail.querySelectorAll<HTMLElement>('.panel'))
    const tabs = Array.from(stage.querySelectorAll<HTMLElement>('.gallery__tab'))
    const span = panels.length - 1
    let la = 0
    let lb = 0
    let total = 0
    let h = 0
    let yh = 0
    let enter = 0
    let p = 0
    let leave = 0

    const layout = () => {
      const w = stage.clientWidth
      h = stage.clientHeight
      const edge = (w - Math.min(w * 0.92, 1500)) / 2
      const xin = edge
      const xout = w - edge
      yh = Math.round(h * 0.9)
      const r = CORNER
      const d = `M ${xin} 0 L ${xin} ${yh - r} Q ${xin} ${yh} ${xin + r} ${yh} L ${xout - r} ${yh} Q ${xout} ${yh} ${xout} ${yh + r} L ${xout} ${h}`
      for (const el of [path, glowRef.current, restRef.current]) el?.setAttribute('d', d)
      la = yh - r + Q * r
      lb = xout - xin - 2 * r
      total = path.getTotalLength()
      for (const el of [path, glowRef.current]) {
        if (!el) continue
        el.style.strokeDasharray = `${total}`
      }
      tabs.forEach((tab, i) => {
        tab.style.left = `${xin + r + lb * STOPS[i]}px`
        tab.style.top = `${yh}px`
      })
      draw()
    }

    // Piecewise map from scroll to arc length along the stage path, so each
    // product's station lights exactly while its panel is the one in view.
    const draw = () => {
      if (!total) return
      const line = TIP_LINE * h
      const afterCorner = la + lb + Q * CORNER
      let s: number
      if (enter < 1) s = enter * line
      else if (leave > 0) s = afterCorner + Math.max(0, line + leave - (yh + CORNER))
      else {
        const knots: [number, number][] = [
          [0, line],
          [0.06, la + STOPS[0] * lb],
          [0.5, la + STOPS[1] * lb],
          [0.94, la + STOPS[2] * lb],
          [1, afterCorner],
        ]
        s = knots[knots.length - 1][1]
        for (let i = 1; i < knots.length; i++) {
          if (p <= knots[i][0]) {
            const [p0, s0] = knots[i - 1]
            const [p1, s1] = knots[i]
            s = s0 + ((p - p0) / (p1 - p0)) * (s1 - s0)
            break
          }
        }
      }
      s = Math.min(total, Math.max(0, s))
      const offset = `${total - s}`
      path.style.strokeDashoffset = offset
      if (glowRef.current) glowRef.current.style.strokeDashoffset = offset
      const pt = path.getPointAtLength(s)
      headRef.current?.setAttribute('transform', `translate(${pt.x.toFixed(1)} ${pt.y.toFixed(1)})`)
      tabs.forEach((tab, i) => tab.classList.toggle('is-lit', s >= la + STOPS[i] * lb - 1))
      const current = Math.round(p * span)
      tabs.forEach((tab, i) => tab.setAttribute('aria-current', i === current ? 'true' : 'false'))
    }

    const setX = gsap.quickSetter(rail, 'x', 'px')
    const slide = () => {
      const w = stage.clientWidth
      setX(-p * span * w)
      panels.forEach((panel, i) => panel.style.setProperty('--d', (i - p * span).toFixed(4)))
    }

    const triggers = [
      ScrollTrigger.create({
        trigger: track,
        start: `top ${TIP}`,
        end: 'top top',
        onUpdate: (self) => {
          enter = self.progress
          draw()
        },
        onRefresh: (self) => {
          enter = self.progress
          draw()
        },
      }),
      ScrollTrigger.create({
        trigger: track,
        start: 'top top',
        end: 'bottom bottom',
        onUpdate: (self) => {
          p = self.progress
          slide()
          draw()
        },
        onRefresh: (self) => {
          p = self.progress
          slide()
          draw()
        },
      }),
      ScrollTrigger.create({
        trigger: track,
        start: 'bottom bottom',
        end: 'bottom top',
        onUpdate: (self) => {
          leave = self.progress * window.innerHeight
          draw()
        },
        onRefresh: (self) => {
          leave = self.progress * window.innerHeight
          draw()
        },
      }),
    ]

    const ro = new ResizeObserver(layout)
    ro.observe(stage)
    layout()

    return () => {
      ro.disconnect()
      triggers.forEach((t) => t.kill())
      gsap.set(rail, { clearProps: 'transform' })
      panels.forEach((panel) => panel.style.removeProperty('--d'))
    }
  }, [horizontal])

  const goTo = (i: number) => {
    const track = trackRef.current
    if (!track) return
    const top = track.getBoundingClientRect().top + window.scrollY
    const range = track.offsetHeight - window.innerHeight
    window.scrollTo({ top: top + (range * i) / (PRODUCTS.length - 1) + 1, behavior: 'smooth' })
  }

  return (
    <section className={`gallery${horizontal ? ' gallery--h' : ''}`} id="produse" ref={trackRef}>
      <span className="station station--pass gallery__in" data-station="pass" />
      <div className="gallery__stage" ref={stageRef}>
        <h2 className="sr-only">{PRODUCTS_LABEL}</h2>
        <div className="gallery__rail" ref={railRef}>
          {PRODUCTS.map((product) => {
            const SceneBit = PRODUCT_SCENE[product.key]
            return (
              <article className={`panel panel--${product.key}`} key={product.key}>
                <div className="panel__scene">
                  <Scene poster={<div className={`poster poster--${product.key}`} />} margin="0px">
                    <SceneBit />
                  </Scene>
                </div>
                <div className="panel__shade" />
                <div className="container panel__body">
                  <span className="station panel__station" data-station />
                  <p className="panel__label">{product.label}</p>
                  <h3 className="panel__name display">{product.name}</h3>
                  <div className="panel__side">
                    <ul className="panel__facts">
                      {product.facts.map((fact) => (
                        <li key={fact}>{fact}</li>
                      ))}
                    </ul>
                    <a className="link link--arrow" href={product.href}>
                      {PRODUCT_CTA}
                      <span className="sr-only"> — {product.name}</span>
                      <Arrow />
                    </a>
                  </div>
                </div>
              </article>
            )
          })}
        </div>

        <svg className="gallery__thread" aria-hidden="true" focusable="false">
          <path ref={restRef} className="thread__track" />
          <path ref={glowRef} className="thread__glow" />
          <path ref={pathRef} className="thread__core" />
          <g ref={headRef} className="thread__head">
            <circle r="16" className="thread__head-halo" />
            <circle r="7" className="thread__head-mid" />
            <circle r="2.4" className="thread__head-dot" />
          </g>
        </svg>
        <ol className="gallery__tabs">
          {PRODUCTS.map((product, i) => (
            <li key={product.key}>
              <button type="button" className="gallery__tab" onClick={() => goTo(i)}>
                <span className="gallery__tab-ring" />
                {product.name}
              </button>
            </li>
          ))}
        </ol>
      </div>
      <span className="station station--pass gallery__out" data-station="pass" />
    </section>
  )
}

/* ------------------------------------------------------------- services */

function Services() {
  const reduced = useReducedMotion()
  const listRef = useRef<HTMLOListElement>(null)

  // The row the thread's tip is inside is the one in focus.
  useEffect(() => {
    const list = listRef.current
    if (!list || reduced) return
    list.classList.add('is-scrub')
    const rows = Array.from(list.children) as HTMLElement[]
    const triggers = rows.map((row, i) =>
      ScrollTrigger.create({
        trigger: row,
        start: i === 0 ? 'top bottom' : `top ${TIP}`,
        end: i === rows.length - 1 ? 'bottom top' : `bottom ${TIP}`,
        toggleClass: 'is-focus',
      }),
    )
    return () => {
      triggers.forEach((t) => t.kill())
      list.classList.remove('is-scrub')
      rows.forEach((row) => row.classList.remove('is-focus'))
    }
  }, [reduced])

  return (
    <section className="services" id="servicii">
      <div className="container services__grid">
        <h2 className="services__title display">{SERVICES_TITLE}</h2>
        <ol className="services__list" ref={listRef}>
          {SERVICES.map((s) => (
            <li className="service" key={s.key}>
              <span className="station" data-station />
              <h3 className="display">{s.title}</h3>
              <p>{s.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------ portfolio */

function Portfolio() {
  const sectionRef = useScrollVar<HTMLElement>('--p')
  return (
    <section className="portfolio" id="portofoliu" ref={sectionRef}>
      <div className="container portfolio__head">
        <span className="station" data-station />
        <h2 className="section-title display">{PORTFOLIO.title}</h2>
      </div>

      <div className="logos">
        <p className="sr-only">{PORTFOLIO.clients}</p>
        <ul className="logos__row">
          {CLIENT_LOGOS.map((c) => (
            <li key={c.name} className={`plate plate--${c.plate}${c.tall ? ' is-tall' : ''}`}>
              <img src={c.src} alt={c.name} width={c.srcW} height={c.srcH} loading="lazy" decoding="async" />
            </li>
          ))}
        </ul>
      </div>

      <div className="container">
        <ul className="cases">
          {CASE_STUDIES.map((c) => (
            <li key={c.key}>
              <span className="station" data-station />
              <a className="case" href={c.href}>
                <span className="case__plate">
                  {c.logo ? (
                    <img src={c.logo} alt="" width={c.logoSize?.[0]} height={c.logoSize?.[1]} loading="lazy" />
                  ) : (
                    c.initials
                  )}
                </span>
                <span className="case__meta">
                  <span className="case__client">{c.client}</span>
                  <span className="case__sector">
                    {c.sector} · {c.year}
                  </span>
                </span>
                <span className="case__title display">{c.title}</span>
                <span className="case__summary">{c.summary}</span>
                <span className="case__cta">
                  {PORTFOLIO.caseCta}
                  <Arrow />
                </span>
              </a>
            </li>
          ))}
        </ul>
        <a className="link link--arrow portfolio__all" href="https://applexium.com/projects">
          {PORTFOLIO.all}
          <Arrow />
        </a>
      </div>
    </section>
  )
}

/* ---------------------------------------------------------------- stats */

function Stats() {
  const reduced = useReducedMotion()
  const sectionRef = useScrollVar<HTMLElement>('--p')

  // Count up once, the first time the figures come into view.
  useEffect(() => {
    const el = sectionRef.current
    if (!el || reduced) return
    const nums = Array.from(el.querySelectorAll<HTMLElement>('[data-count]'))
    const tweens: gsap.core.Tween[] = []
    const triggers = nums.map((num) => {
      const end = Number(num.dataset.count)
      return ScrollTrigger.create({
        trigger: num,
        start: 'top 88%',
        once: true,
        onEnter: () => {
          const state = { v: 0 }
          tweens.push(
            gsap.to(state, {
              v: end,
              duration: 1.6,
              ease: easeOut,
              onUpdate: () => (num.textContent = String(Math.round(state.v))),
            }),
          )
        },
      })
    })
    return () => {
      triggers.forEach((t) => t.kill())
      tweens.forEach((t) => t.kill())
      nums.forEach((num) => (num.textContent = num.dataset.count ?? ''))
    }
  }, [sectionRef, reduced])

  return (
    <section className="stats" ref={sectionRef}>
      <div className="container">
        <h2 className="section-title display stats__title">{STATS_TITLE}</h2>
        <dl className="stats__field">
          {STATS.map((s, i) => (
            <div className={`stat stat--${i}`} key={s.label}>
              <span className="station" data-station />
              <div className="stat__in">
                <dt>{s.label}</dt>
                <dd className="display">
                  <span data-count={s.value}>{s.value}</span>
                  {s.suffix}
                </dd>
              </div>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ faq */

function Faq() {
  const [open, setOpen] = useState<number | null>(0)
  const base = useId()
  return (
    <section className="faq" id="intrebari">
      <div className="container faq__grid">
        <div className="faq__head">
          <span className="station" data-station />
          <h2 className="section-title display">{FAQ_TITLE}</h2>
        </div>
        <div className="faq__list">
          {FAQ.map((item, i) => {
            const isOpen = open === i
            return (
              <div className={`qa${isOpen ? ' is-open' : ''}`} key={item.q}>
                <h3>
                  <button
                    type="button"
                    id={`${base}-q${i}`}
                    aria-expanded={isOpen}
                    aria-controls={`${base}-a${i}`}
                    onClick={() => setOpen(isOpen ? null : i)}
                  >
                    <span>{item.q}</span>
                    <span className="qa__icon" aria-hidden="true" />
                  </button>
                </h3>
                <div className="qa__panel" id={`${base}-a${i}`} role="region" aria-labelledby={`${base}-q${i}`}>
                  <div>
                    <p>{item.a}</p>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}

/* ---------------------------------------------------------------- final */

function Final() {
  const reduced = useReducedMotion()
  const sectionRef = useRef<HTMLElement>(null)

  // The light returns and grows as the thread approaches its end.
  useEffect(() => {
    const el = sectionRef.current
    if (!el) return
    if (reduced) {
      el.style.setProperty('--p', '1')
      return
    }
    const st = ScrollTrigger.create({
      trigger: el,
      start: 'top bottom',
      end: 'bottom bottom',
      onUpdate: (self) => {
        finalRaysIntensity.current = 0.2 + self.progress * 1.15
        el.style.setProperty('--p', self.progress.toFixed(4))
      },
    })
    return () => st.kill()
  }, [reduced])

  return (
    <section className="final" id="contact" ref={sectionRef}>
      <div className="final__light">
        <Scene poster={<div className="poster poster--final" />}>
          <FinalRays />
        </Scene>
      </div>
      <span className="station station--pass final__in" data-station="pass" />
      <div className="container final__grid">
        <div className="final__copy">
          <h2 className="final__title display">{FINAL.title}</h2>
          <p className="final__text">{FINAL.text}</p>
        </div>
        <div className="final__cta">
          <span className="station station--end" data-station="end" />
          <a className="pill pill--node" href={CONTACT_HREF}>
            {FINAL.button}
            <Arrow />
          </a>
        </div>
      </div>
    </section>
  )
}

/* --------------------------------------------------------------- footer */

const LEGAL_SLUGS = [
  'incredere',
  'terms-and-conditions',
  'privacy-policy',
  'cookie-policy',
  'ai-ethics',
  'accessibility',
  'esg',
]

function Footer() {
  const e = FOOTER.entity
  return (
    <footer className="footer">
      <div className="container footer__grid">
        <div className="footer__brand">
          <img src="/brand/applexium-horizontal.png" alt="Applexium" width="145" height="36" loading="lazy" />
          <p>
            {FOOTER.operatedBy} {e.name} · IDNO {e.idno}
          </p>
          <p>{e.address}</p>
        </div>
        <ul className="footer__contact">
          <li>
            <a href={`mailto:${e.email}`}>{e.email}</a>
          </li>
          <li>
            <a href={`tel:${e.phone.replace(/\s+/g, '')}`}>{e.phone}</a>
          </li>
        </ul>
        <nav aria-label={FOOTER.legalHeading}>
          <ul className="footer__legal">
            {FOOTER.legal.map((label, i) => (
              <li key={label}>
                <a href={`https://applexium.com/${LEGAL_SLUGS[i]}`}>{label}</a>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <p className="container footer__rights">© 2026 Applexium. {FOOTER.rights}</p>
    </footer>
  )
}

/* ----------------------------------------------------------------- page */

export function Page() {
  useSmoothScroll()
  const mainRef = useRef<HTMLElement>(null)

  // The channel pulses are the page's only looping animation; they run only
  // while the hero is on screen.
  useEffect(() => {
    const hero = mainRef.current?.querySelector('.hero')
    if (!hero) return
    const io = new IntersectionObserver(([entry]) =>
      document.documentElement.classList.toggle('is-hero-live', entry.isIntersecting),
    )
    io.observe(hero)
    return () => io.disconnect()
  }, [])

  return (
    <>
      <a className="skip" href="#continut">
        {ro.nav.skip}
      </a>
      <Nav />
      <main id="continut" ref={mainRef}>
        <Thread rootRef={mainRef} />
        <Hero />
        <Manifesto />
        <Gallery />
        <Services />
        <Portfolio />
        <Stats />
        <Faq />
        <Final />
      </main>
      <Footer />
    </>
  )
}
