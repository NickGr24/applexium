import {
  type CSSProperties,
  lazy,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import {
  CLIENT_LOGOS,
  CONTACT_HREF,
  FAQ,
  FAQ_TITLE,
  FINAL,
  FOOTER,
  HERO,
  HERO_VARIANTS,
  NAV,
  NAV_LABELS,
  PORTFOLIO,
  PROCESS,
  PROCESS_TITLE,
  PRODUCTS,
  PROJECTS,
  SERVICES,
  SERVICES_TITLE,
  STATS,
  STATS_TITLE,
  TRUST,
} from '../shared/content-v2'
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
import { type Palette, PaletteSwitch, usePalette } from '../shared/palettes'
import CurvedLoop, { archPath, type CurvedLoopHandle } from './bits/CurvedLoop'
import LogoTrail, { type TrailLogo } from './bits/LogoTrail'
import Daylight from './Daylight'
import { Arrow, clamp, Cursor, lerp, Pill, smooth, Title } from './ui'
import Walk from './Walk'

const Iridescence = lazy(() => import('./bits/Iridescence'))
const Galaxy = lazy(() => import('./bits/Galaxy'))

const HEADLINE = HERO_VARIANTS.included
const navLabel = (href: string) => NAV.find((item) => item.href === href)?.label ?? ''

/* -------------------------------------------------------------------- nav */

function Nav() {
  const [open, setOpen] = useState(false)
  const [hidden, setHidden] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    let last = window.scrollY
    const onScroll = () => {
      const y = window.scrollY
      setScrolled(y > 40)
      setHidden(y > last && y > 320)
      last = y
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <>
      <header className={`nav${hidden && !open ? ' is-hidden' : ''}${scrolled ? ' is-scrolled' : ''}`}>
        <a className="nav__brand" href="#top" aria-label="Applexium">
          <img src="/brand/applexium-horizontal.png" width="726" height="180" alt="" />
        </a>
        <nav className="nav__links" aria-label={NAV_LABELS.primary}>
          {NAV.map((item) => (
            <a key={item.label} href={item.href}>
              {item.label}
            </a>
          ))}
          <a className="nav__cta" href={CONTACT_HREF}>
            {HERO.primary}
            <Arrow />
          </a>
        </nav>
        <button
          className="nav__toggle"
          type="button"
          aria-expanded={open}
          aria-controls="menu"
          aria-label={open ? NAV_LABELS.menuClose : NAV_LABELS.menuOpen}
          onClick={() => setOpen((v) => !v)}
        >
          <span />
          <span />
        </button>
      </header>
      <div id="menu" className={`menu${open ? ' is-open' : ''}`} inert={!open}>
        <nav aria-label={NAV_LABELS.primary}>
          {NAV.map((item) => (
            <a key={item.label} href={item.href} onClick={() => setOpen(false)}>
              {item.label}
            </a>
          ))}
        </nav>
        <a className="pill pill--ink" href={CONTACT_HREF}>
          <span className="pill__in">
            {HERO.primary}
            <Arrow />
          </span>
        </a>
      </div>
    </>
  )
}

/* ------------------------------------------------------------------- hero */

const HERO_LOGOS = CLIENT_LOGOS.filter((c) => c.hero && c.heroSrc)

function HeroLine({ text, sans }: { text: string; sans: number }) {
  const words = text.split(' ')
  const head = words.slice(0, sans).join(' ')
  const tail = words.slice(sans).join(' ')
  return (
    <>
      {head}
      {head && tail ? ' ' : null}
      {tail ? <em className="serif">{tail}</em> : null}
    </>
  )
}

function Hero({ pal }: { pal: Palette }) {
  const scrollRef = useScrollVar<HTMLElement>('--p', { start: 'top top', end: 'bottom top', rest: 0 })
  const pointerRef = usePointerVars<HTMLElement>()
  const root = useRef<HTMLElement | null>(null)
  const reduced = useReducedMotion()
  const setRef = useCallback(
    (el: HTMLElement | null) => {
      root.current = el
      scrollRef.current = el
      pointerRef.current = el
    },
    [scrollRef, pointerRef],
  )

  // The arrival, under 1.6s and without a click: the morning shaft sweeps
  // across the wall, the arches stand up out of the floor, the headline rises
  // line by line through its masks, the rest settles. Everything is in place
  // without it.
  useLayoutEffect(() => {
    const el = root.current
    if (!el || reduced) return
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: easeOut } })
      tl.from('.hero__shaft', { xPercent: -38, opacity: 0, duration: 1.5 }, 0)
        .from('.hero__arches .arch', { yPercent: 34, opacity: 0, duration: 1.25, stagger: 0.09 }, 0)
        .from('.hero__pool', { scaleX: 0.2, opacity: 0, duration: 1.3 }, 0.2)
        .from('.hero .kicker--top', { opacity: 0, y: 12, duration: 0.8 }, 0.12)
        .from('.line__in', { yPercent: 118, duration: 1.05, stagger: 0.09 }, 0.14)
        .from('.hero__sub, .hero__cta', { opacity: 0, y: 18, duration: 0.85, stagger: 0.09 }, 0.56)
        .from('.hero__trust', { opacity: 0, y: 10, duration: 0.7 }, 0.86)
    }, el)
    return () => ctx.revert()
  }, [reduced])

  return (
    <section className="hero" id="top" ref={setRef} data-day="0,0.1">
      <Scene className="hero__air" poster={<div className="sky sky--air" />}>
        <Iridescence color={pal.air.color} base={pal.air.base} blend={0.44} chroma={0.3} speed={0.24} amplitude={0} />
      </Scene>

      <div className="hero__arches" aria-hidden="true">
        <span className="hero__shaft" />
        <span className="arch arch--back" />
        <span className="arch arch--left" />
        <span className="arch arch--right" />
        <span className="hero__pool" />
      </div>

      <div className="hero__body">
        <p className="kicker kicker--top">{HERO.kicker}</p>
        <h1 className="hero__title">
          {HEADLINE.lines.map((line, i) => (
            <span className="line" key={line}>
              <span className="line__in">
                <HeroLine text={line} sans={HEADLINE.sans[i]} />
              </span>{' '}
            </span>
          ))}
        </h1>
        <p className="hero__sub">{HERO.sub}</p>
        <div className="hero__cta">
          <Pill href={CONTACT_HREF}>{HERO.primary}</Pill>
          <a className="textlink" href={HERO.ghostHref}>
            {HERO.ghost}
          </a>
        </div>
      </div>

      <div className="hero__trust">
        <p className="kicker kicker--quiet">{HERO.trusted}</p>
        <ul className="hero__logos">
          {HERO_LOGOS.map((c) => (
            <li key={c.name} className={c.tall ? 'is-tall' : (c.w ?? 0) / (c.h ?? 1) > 4.5 ? 'is-wide' : undefined}>
              <img src={c.heroSrc} width={c.w} height={c.h} alt={c.name} decoding="async" />
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

/* --------------------------------------------------------------- services */

/**
 * One row holds the ink band at a time. `active` comes from the parent: the
 * row the pointer is on, otherwise the row the scroll has reached, so the
 * list is alive on touch too. `dir` is the way focus is travelling (1 = down
 * the list): the band enters through the edge it is coming from and leaves
 * through the one it is heading for — React Bits' FlowingMenu move, in GSAP.
 */
function ServiceRow({
  title,
  text,
  index,
  active,
  dir,
  onEnter,
}: {
  title: string
  text: string
  index: number
  active: boolean
  dir: 1 | -1
  onEnter: (index: number) => void
}) {
  const band = useRef<HTMLDivElement>(null)
  const inner = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  const was = useRef(false)

  useEffect(() => {
    if (reduced || !band.current || !inner.current || was.current === active) return
    was.current = active
    gsap.killTweensOf([band.current, inner.current])
    if (active) {
      // `y: 0` clears the stylesheet's resting translateY, which GSAP would
      // otherwise carry along in pixels underneath yPercent.
      const from = dir === 1 ? -101 : 101
      gsap.set(band.current, { y: 0, yPercent: from })
      gsap.set(inner.current, { y: 0, yPercent: -from })
      gsap.to([band.current, inner.current], { yPercent: 0, duration: 0.8, ease: easeOut })
    } else {
      const to = dir === 1 ? 101 : -101
      gsap.to(band.current, { y: 0, yPercent: to, duration: 0.8, ease: easeOut })
      gsap.to(inner.current, { y: 0, yPercent: -to, duration: 0.8, ease: easeOut })
    }
  }, [active, dir, reduced])

  return (
    <li
      className="svc__row"
      style={{ '--i': index } as CSSProperties}
      onPointerEnter={(e) => e.pointerType === 'mouse' && onEnter(index)}
    >
      <div className="svc__cell">
        <h3 className="svc__title">{title}</h3>
        <p className="svc__text">{text}</p>
      </div>
      <div className="svc__band" ref={band} aria-hidden="true">
        <div className="svc__cell" ref={inner}>
          <p className="svc__title serif">{title}</p>
          <p className="svc__text">{text}</p>
        </div>
      </div>
    </li>
  )
}

function Services() {
  const section = useScrollVar<HTMLElement>('--p')
  const list = useRef<HTMLUListElement>(null)
  const reduced = useReducedMotion()
  // Which row the scroll has reached and which one the pointer is on; the
  // pointer wins while it is over the list.
  const [focus, setFocus] = useState<number | null>(null)
  const [hover, setHover] = useState<number | null>(null)
  const active = hover ?? focus
  const last = useRef<number | null>(null)
  const dir = useRef<1 | -1>(1)
  if (active !== last.current) {
    if (active !== null && last.current !== null) dir.current = active > last.current ? 1 : -1
    last.current = active
  }

  useEffect(() => {
    const el = list.current
    if (!el || reduced) return
    el.classList.add('is-armed')
    const draw = ScrollTrigger.create({
      trigger: el,
      start: 'top 82%',
      once: true,
      onEnter: () => el.classList.add('is-in'),
    })
    const n = SERVICES.length
    const follow = ScrollTrigger.create({
      trigger: el,
      start: 'top 62%',
      end: 'bottom 46%',
      onUpdate: (self) => {
        dir.current = self.direction === 1 ? 1 : -1
        setFocus(Math.min(n - 1, Math.floor(self.progress * n)))
      },
      onToggle: (self) => {
        if (!self.isActive) {
          dir.current = self.direction === 1 ? 1 : -1
          setFocus(null)
        }
      },
    })
    return () => {
      draw.kill()
      follow.kill()
      el.classList.remove('is-armed', 'is-in')
    }
  }, [reduced])

  return (
    <section className="svc" id="servicii" ref={section} data-day="1.5,2">
      <div className="deco" aria-hidden="true">
        <span className="arch arch--v1" />
        <span className="cast cast--v1" />
      </div>
      <div className="wrap">
        <Title {...SERVICES_TITLE} mode="rise" />
      </div>
      <ul className="svc__list" ref={list} onPointerLeave={() => setHover(null)}>
        {SERVICES.map((s, i) => (
          <ServiceRow
            key={s.key}
            title={s.title}
            text={s.text}
            index={i}
            active={active === i}
            dir={dir.current}
            onEnter={setHover}
          />
        ))}
      </ul>
    </section>
  )
}

/* ---------------------------------------------------------------- process */

/** Four arches, each taller than the last; the golden light reaches them one
 * after another as the section is read. */
function Process() {
  const ref = useScrollVar<HTMLElement>('--p', { start: 'top 72%', end: 'bottom 78%', rest: 1 })
  return (
    <section className="proc wrap" ref={ref} data-day="2,2">
      <Title {...PROCESS_TITLE} mode="slide" />
      <ol className="proc__steps">
        {PROCESS.map((step, i) => (
          <li className="proc__step" key={step.title} style={{ '--i': i } as CSSProperties}>
            <div className="proc__niche" aria-hidden="true">
              <div className="proc__arch">
                <span className="proc__fill" />
                <span className="proc__num serif">{String(i + 1).padStart(2, '0')}</span>
              </div>
            </div>
            <h3 className="proc__title">{step.title}</h3>
            <p className="proc__text">{step.text}</p>
          </li>
        ))}
      </ol>
    </section>
  )
}

/* -------------------------------------------------------------- portfolio */

function Chip({ logo }: { logo: (typeof CLIENT_LOGOS)[number] }) {
  return (
    <li className={`chip${logo.tall ? ' is-tall' : ''}${logo.plate === 'dark' ? ' is-dark' : ''}`}>
      <img src={logo.src} width={logo.srcW} height={logo.srcH} alt={logo.name} loading="lazy" decoding="async" />
    </li>
  )
}

const TRAIL_LOGOS = new Map<string, TrailLogo>(
  PROJECTS.flatMap((p) => (p.logo ? [[p.key, p.logo] as [string, TrailLogo]] : [])),
)
const TRAIL_SEED = [...TRAIL_LOGOS.values()][0]

function Portfolio() {
  const clients = useScrollVar<HTMLDivElement>('--p')
  const rows = useRef<HTMLOListElement>(null)
  const reversed = [...CLIENT_LOGOS].reverse()
  const logoAt = useCallback((target: Element) => {
    const key = target.closest<HTMLElement>('[data-project]')?.dataset.project
    return (key && TRAIL_LOGOS.get(key)) || null
  }, [])

  return (
    <section className="pf" id="portofoliu" data-day="2,2.2">
      <div className="deco" aria-hidden="true">
        <span className="arch arch--f1" />
        <span className="cast cast--f1" />
      </div>
      <div className="wrap">
        <Title {...PORTFOLIO.title} mode="flip" />
        <ol className="pf__rows" ref={rows}>
          {PROJECTS.map((p) => (
            <li className="pf__row" key={p.key} data-project={p.key}>
              <h3 className="pf__name">
                <span className="pf__client">{p.name}</span> <em className="serif pf__tag">{p.tag}</em>
              </h3>
              <div className="pf__side">
                <p className="pf__text">{p.text}</p>
                {p.logo && (
                  <span className={`plate${p.logo.plate === 'dark' ? ' is-dark' : ''}${p.logo.tall ? ' is-tall' : ''}`}>
                    <img src={p.logo.src} width={p.logo.w} height={p.logo.h} alt="" loading="lazy" decoding="async" />
                  </span>
                )}
              </div>
            </li>
          ))}
          {TRAIL_SEED && <LogoTrail host={rows} logoAt={logoAt} seed={TRAIL_SEED} />}
        </ol>
        <div className="pf__more">
          <Pill href={PORTFOLIO.allHref} tone="line">
            {PORTFOLIO.all}
          </Pill>
        </div>
      </div>

      <div className="pf__clients" ref={clients}>
        <p className="kicker wrap">{PORTFOLIO.clients}</p>
        <ul className="chips chips--a">
          {CLIENT_LOGOS.map((logo) => (
            <Chip key={logo.name} logo={logo} />
          ))}
        </ul>
        <ul className="chips chips--b" aria-hidden="true">
          {reversed.map((logo) => (
            <Chip key={logo.name} logo={logo} />
          ))}
        </ul>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ stats */

function Count({ value, suffix, display }: { value: number; suffix: string; display: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const reduced = useReducedMotion()
  useEffect(() => {
    const el = ref.current
    if (!el || reduced) return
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
  }, [reduced, value, suffix, display])
  return <span ref={ref}>{display}</span>
}

function Stats() {
  const ref = useScrollVar<HTMLElement>('--p')
  return (
    <section className="stats" ref={ref} data-day="2.3,2.5">
      <div className="deco" aria-hidden="true">
        <span className="arch arch--s1" />
        <span className="cast cast--s1" />
        <span className="arch arch--s2" />
      </div>
      <div className="wrap">
        <Title {...STATS_TITLE} mode="chars" />
        <dl className="stats__grid">
          {STATS.map((s, i) => (
            <div className={`stat stat--${i}`} key={s.label}>
              <dt>{s.label}</dt>
              <dd className="serif">
                <Count value={s.value} suffix={s.suffix} display={s.display} />
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ trust */

function Trust() {
  const list = useRef<HTMLDListElement>(null)
  const reduced = useReducedMotion()
  useEffect(() => {
    const el = list.current
    if (!el || reduced) return
    el.classList.add('is-armed')
    const st = ScrollTrigger.create({
      trigger: el,
      start: 'top 84%',
      once: true,
      onEnter: () => el.classList.add('is-in'),
    })
    return () => {
      st.kill()
      el.classList.remove('is-armed', 'is-in')
    }
  }, [reduced])
  return (
    <section className="trust wrap" data-day="2.55,2.65">
      <div className="trust__head">
        <Title {...TRUST.title} mode="drop" />
        <a className="textlink" href={TRUST.href}>
          {TRUST.link}
          <Arrow />
        </a>
      </div>
      <dl className="trust__list" ref={list}>
        {TRUST.items.map((item, i) => (
          <div className="trust__item" key={item.key} style={{ '--i': i } as CSSProperties}>
            <dt>{item.title}</dt>
            <dd>{item.text}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

/* -------------------------------------------------------------------- faq */

function FaqItem({ q, a, initiallyOpen }: { q: string; a: string; initiallyOpen: boolean }) {
  const [open, setOpen] = useState(initiallyOpen)
  const id = useId()
  return (
    <li className={`faq__item${open ? ' is-open' : ''}`}>
      <h3>
        <button type="button" id={`${id}-q`} aria-expanded={open} aria-controls={`${id}-a`} onClick={() => setOpen((v) => !v)}>
          <span>{q}</span>
          <i className="faq__mark" aria-hidden="true" />
        </button>
      </h3>
      <div
        className="faq__panel"
        id={`${id}-a`}
        role="region"
        aria-labelledby={`${id}-q`}
        inert={!open}
        onTransitionEnd={(e) => e.propertyName === 'grid-template-rows' && ScrollTrigger.refresh()}
      >
        <div>
          <p>{a}</p>
        </div>
      </div>
    </li>
  )
}

function Faq() {
  return (
    <section className="faq wrap" data-day="2.7,2.8">
      <ul className="faq__list">
        {FAQ.map((item, i) => (
          <FaqItem key={item.q} q={item.q} a={item.a} initiallyOpen={i === 1} />
        ))}
      </ul>
      <Title {...FAQ_TITLE} mode="wipe" className="h2 faq__title" />
    </section>
  )
}

/* ------------------------------------------------------------------ final */

function FinalCopy({ decorative }: { decorative?: boolean }) {
  return (
    <div className={`final__body${decorative ? ' final__body--wall' : ''}`} aria-hidden={decorative || undefined}>
      {decorative ? (
        <p className="final__title">
          {FINAL.title.lead} <em className="serif">{FINAL.title.tail}</em>
        </p>
      ) : (
        <h2 className="final__title">
          {FINAL.title.lead} <em className="serif">{FINAL.title.tail}</em>
        </h2>
      )}
      <p className="final__text">{FINAL.text}</p>
      {decorative ? (
        <span className="pill pill--ink">
          <span className="pill__in">
            {FINAL.button}
            <Arrow />
          </span>
        </span>
      ) : (
        <Pill href={FINAL.href} tone="glow" word={navLabel('#contact')}>
          {FINAL.button}
        </Pill>
      )}
    </div>
  )
}

/**
 * Night. The last arch rises out of the floor and opens onto a dark sky; the
 * sentence is set twice — ink on the wall, light inside the arch — so it
 * changes colour exactly at the rim as the arch climbs through it. The city
 * runs around the rim, moved by the scroll.
 */
function Final() {
  const track = useRef<HTMLElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const rim = useRef<CurvedLoopHandle>(null)
  const reduced = useReducedMotion()

  useEffect(() => {
    const el = track.current
    const box = stage.current
    if (!el || !box) return
    let p = reduced ? 1 : 0
    const place = () => {
      const W = box.clientWidth
      const H = box.clientHeight
      const narrow = W < 760
      const o = smooth(clamp((p - 0.28) * 1.75))
      const top = (lerp(narrow ? 70 : 66, narrow ? 11 : 8, o) / 100) * H
      const w = Math.min((lerp(narrow ? 48 : 28, narrow ? 94 : 84, o) / 100) * W, (H - top) * 2)
      const l = (W - w) / 2
      box.style.setProperty('--l', `${l.toFixed(1)}px`)
      box.style.setProperty('--t', `${top.toFixed(1)}px`)
      box.style.setProperty('--rad', `${(w / 2).toFixed(1)}px`)
      box.style.setProperty('--o', o.toFixed(4))
      rim.current?.set(archPath(l, W - l, top, H, 13), p * H * 0.9)
    }
    const ro = new ResizeObserver(place)
    ro.observe(box)
    let st: ScrollTrigger | null = null
    if (!reduced) {
      st = ScrollTrigger.create({
        trigger: el,
        start: 'top bottom',
        end: 'bottom bottom',
        onUpdate: (self) => {
          p = self.progress
          place()
        },
        onRefresh: (self) => {
          p = self.progress
          place()
        },
      })
    }
    place()
    document.fonts?.ready.then(place)
    return () => {
      ro.disconnect()
      st?.kill()
      for (const v of ['--l', '--t', '--rad', '--o']) box.style.removeProperty(v)
    }
  }, [reduced])

  return (
    <section className="final" id="contact" ref={track} data-day="2.85,3,3">
      <div className="final__stage" ref={stage}>
        <FinalCopy decorative />
        <div className="final__arch">
          <Scene className="final__sky" poster={<div className="sky sky--night" />}>
            <Galaxy density={1.25} glowIntensity={0.34} saturation={0} speed={0.4} twinkleIntensity={0.5} rotationSpeed={0.012} />
          </Scene>
          <FinalCopy />
        </div>
        <CurvedLoop ref={rim} text={HERO.kicker} className="final__rim" />
      </div>
    </section>
  )
}

/* ----------------------------------------------------------------- footer */

function Footer() {
  const e = FOOTER.entity
  return (
    <footer className="footer">
      <div className="footer__top wrap">
        <img className="footer__mark" src="/brand/applexium-horizontal.png" width="726" height="180" alt="Applexium" loading="lazy" />
        <nav className="footer__cols" aria-label="Footer">
          <div>
            <p className="kicker">{FOOTER.productsHeading}</p>
            <ul>
              {PRODUCTS.map((p) => (
                <li key={p.key}>
                  <a href={p.href}>{p.name}</a>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="kicker">{FOOTER.company}</p>
            <ul>
              {NAV.filter((item) => !item.href.startsWith('#') || item.href === '#portofoliu').map((item) => (
                <li key={item.label}>
                  <a href={item.href === '#portofoliu' ? PORTFOLIO.allHref : item.href}>{item.label}</a>
                </li>
              ))}
              <li>
                <a href={CONTACT_HREF}>{navLabel('#contact')}</a>
              </li>
            </ul>
          </div>
          <div>
            <p className="kicker">{FOOTER.legalHeading}</p>
            <ul>
              {FOOTER.legal.map((item) => (
                <li key={item.label}>
                  <a href={item.href}>{item.label}</a>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="kicker">{navLabel('#contact')}</p>
            <ul>
              <li>
                <a href={`mailto:${e.email}`}>{e.email}</a>
              </li>
              <li>
                <a href={`tel:${e.phone.replace(/\s/g, '')}`}>{e.phone}</a>
              </li>
              <li>{e.address}</li>
            </ul>
          </div>
        </nav>
      </div>
      <p className="footer__legal wrap">
        © {new Date().getFullYear()} Applexium. {FOOTER.rights} {FOOTER.operatedBy} {e.name} · IDNO {e.idno}
      </p>
    </footer>
  )
}

/* ------------------------------------------------------------------- page */

export default function Page() {
  const [pal, setPal] = usePalette('azur')
  useSmoothScroll()

  // Display faces arrive after first layout and change every line break, so
  // the scroll geometry is measured again once they are in.
  useEffect(() => {
    let alive = true
    document.fonts.ready.then(() => alive && ScrollTrigger.refresh())
    return () => {
      alive = false
    }
  }, [])

  return (
    <>
      <a className="skip" href="#main">
        {NAV_LABELS.skip}
      </a>
      <Daylight />
      <Nav />
      <main id="main">
        <Hero pal={pal} />
        <Walk pal={pal} />
        <Services />
        <Process />
        <Portfolio />
        <Stats />
        <Trust />
        <Faq />
        <Final />
      </main>
      <div className="sill sill--night" aria-hidden="true" />
      <Footer />
      <div className="grain" aria-hidden="true" />
      <Cursor />
      <PaletteSwitch value={pal.key} onChange={setPal} />
    </>
  )
}
