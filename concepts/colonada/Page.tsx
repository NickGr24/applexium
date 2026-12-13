import {
  Fragment,
  type ReactNode,
  Suspense,
  lazy,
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
  LEGALIA_MEDIA,
  MANIFESTO,
  NAV,
  NAV_LABELS,
  PILLARS,
  PILLARS_TITLE,
  PORTFOLIO,
  PROCESS,
  PROCESS_TITLE,
  PRODUCT_CTA,
  PRODUCTS,
  PRODUCTS_TITLE,
  type ProductKey,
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
  useNearViewport,
  usePointerVars,
  useReducedMotion,
  useScrollVar,
  useSmoothScroll,
} from '../shared/motion'
import { PALETTE_ALL, PaletteSwitch, usePalette } from '../shared/palettes'
import type { GalleryApi } from './bits/CircularGallery'
import { Corridor } from './Corridor'
import { drawPlates, type PlateSource } from './plates'
import { createAmbience, type Ambience } from './sound'
import { ArrowSwap, Cursor, Duo, Lettering, PalContext, Pill, type Vars, useLean, usePal } from './ui'

const Iridescence = lazy(() => import('./bits/Iridescence'))
const Threads = lazy(() => import('./bits/Threads'))
const Galaxy = lazy(() => import('./bits/Galaxy'))
const CircularGallery = lazy(() => import('./bits/CircularGallery'))

/* Module constants on purpose: the OGL effects compare props by identity. */
const THREAD = [1, 1, 1] as const
const HERO_END_FADE: [number, number] = [2.5, 1.7]

const HEADLINE = HERO_VARIANTS.included
const HERO_LOGOS = CLIENT_LOGOS.filter((c) => c.hero && c.heroSrc)

/** The italic serif takes the words after the first `sans` of a line. */
function Mix({ text, sans }: { text: string; sans: number }) {
  const all = text.split(' ')
  const head = all.slice(0, sans).join(' ')
  const tail = all.slice(sans).join(' ')
  return (
    <>
      {head}
      {head && tail ? ' ' : null}
      {tail ? <em className="serif">{tail}</em> : null}
    </>
  )
}

/* ------------------------------------------------------------------ sound */

/**
 * The sound switch, bottom right. Off until pressed; the audio graph is not
 * even created before that. While on, scroll speed opens the ambience's
 * filter and controls answer with a tick. "Sunet" is a UI label added for
 * this prototype, not part of the content draft.
 */
function SoundToggle() {
  const [on, setOn] = useState(false)
  const amb = useRef<Ambience | null>(null)

  useEffect(() => () => amb.current?.dispose(), [])

  useEffect(() => {
    if (!on) return
    const a = amb.current
    if (!a) return
    let lastY = window.scrollY
    let lastT = performance.now()
    let energy = 0
    let raf = 0
    const loop = () => {
      const now = performance.now()
      const dt = Math.max(16, now - lastT)
      const speed = Math.abs(window.scrollY - lastY) / dt // px per ms
      lastY = window.scrollY
      lastT = now
      energy += (Math.min(1, speed / 2.2) - energy) * 0.08
      a.setEnergy(energy)
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)

    let hovered: Element | null = null
    const onOver = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      const el = (e.target as Element | null)?.closest?.('a, button') ?? null
      if (el && el !== hovered) a.tick('hover')
      hovered = el
    }
    const onDown = (e: PointerEvent) => {
      if ((e.target as Element | null)?.closest?.('a, button')) a.tick('press')
    }
    document.addEventListener('pointerover', onOver, { passive: true })
    document.addEventListener('pointerdown', onDown, { passive: true })
    return () => {
      cancelAnimationFrame(raf)
      document.removeEventListener('pointerover', onOver)
      document.removeEventListener('pointerdown', onDown)
    }
  }, [on])

  const toggle = () => {
    if (!amb.current) amb.current = createAmbience()
    if (on) amb.current.stop()
    else void amb.current.start()
    setOn(!on)
  }

  return (
    <button type="button" className={`sound${on ? ' is-on' : ''}`} aria-pressed={on} onClick={toggle}>
      <span className="sound__bars" aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
      </span>
      Sunet
    </button>
  )
}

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
            <ArrowSwap />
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
        <Pill href={CONTACT_HREF}>{HERO.primary}</Pill>
      </div>
    </>
  )
}

/* ------------------------------------------------- hero → manifesto walk */

function ManifestoText() {
  const lead = MANIFESTO.lead.split(' ')
  const tail = MANIFESTO.tail.split(' ')
  return (
    <p className="manifesto__text" style={{ '--n': lead.length + tail.length } as Vars}>
      {lead.map((w, i) => (
        <span key={i} className="w" style={{ '--i': i } as Vars}>
          {w}{' '}
        </span>
      ))}
      <em className="serif">
        {tail.map((w, i) => (
          <span key={i} className="w" style={{ '--i': lead.length + i } as Vars}>
            {w}{' '}
          </span>
        ))}
      </em>
    </p>
  )
}

function Hero() {
  const pal = usePal()
  const reduced = useReducedMotion()

  // The arrival, 1.6s in all: while the camera settles onto its mark (the
  // corridor's own tween), the headline rises line by line through its masks
  // and the rest follows. Nothing here hides content before script runs.
  useLayoutEffect(() => {
    if (reduced || window.scrollY > 8) return
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: easeOut } })
      tl.from('.hero .line__in', { yPercent: 118, duration: 1.15, stagger: 0.09 }, 0.1)
        .from('.hero .kicker--city', { opacity: 0, y: 10, duration: 0.9 }, 0.1)
        .from('.hero__sub, .hero__cta', { opacity: 0, y: 16, duration: 1, stagger: 0.08 }, 0.5)
        .from('.hero__trust', { opacity: 0, y: 12, duration: 0.95 }, 0.62)
        .from('.nav', { opacity: 0, duration: 0.9 }, 0.3)
    })
    return () => ctx.revert()
  }, [reduced])

  return (
    <Corridor
      id="top"
      className="hero"
      count={7}
      countMobile={5}
      near="frame"
      gap={0.4}
      intro
      endFade={HERO_END_FADE}
      sky={
        <Scene className="cor__sky" poster={<div className="sky sky--air" />}>
          <Iridescence color={pal.air.color} base={pal.air.base} blend={0.5} chroma={0.3} speed={0.24} amplitude={0} />
        </Scene>
      }
      front={
        <div className="hero__body">
          <div className="hero__top">
            <p className="kicker kicker--city">{HERO.kicker}</p>
            <h1 className="hero__title">
              {HEADLINE.lines.map((line, i) => (
                <span className="line" key={line}>
                  <span className="line__in">
                    <Mix text={line} sans={HEADLINE.sans[i]} />
                  </span>{' '}
                </span>
              ))}
            </h1>
          </div>
          <div className="hero__low">
            <p className="hero__sub">{HERO.sub}</p>
            <div className="hero__cta">
              <Pill href={CONTACT_HREF}>{HERO.primary}</Pill>
              <a className="textlink" href={HERO.ghostHref}>
                {HERO.ghost}
              </a>
            </div>
          </div>
        </div>
      }
      end={
        <div className="manifesto">
          <ManifestoText />
        </div>
      }
      overlay={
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
      }
    />
  )
}

/* ---------------------------------------------------------------- pillars */

/* What each threshold opens onto, and the word the cursor carries there. */
const DOORS: Record<string, { sky: string; word: string }> = {
  products: { sky: 'legalia', word: NAV[0].label },
  custom: { sky: 'emmi', word: NAV[1].label },
  legal: { sky: 'sun', word: NAV[1].label },
}

function Pillars() {
  const row = useScrollVar<HTMLUListElement>('--p', { start: 'top bottom', end: 'center center', rest: 1 })
  return (
    <section className="pil">
      <div className="wrap">
        <Lettering lead={PILLARS_TITLE.lead} tail={PILLARS_TITLE.tail} mode="chars" />
        <ul className="pil__row" ref={row}>
          {PILLARS.map((p, i) => (
            <li key={p.key} className={`door door--${i}`}>
              <a href={p.href} data-cursor={DOORS[p.key].word}>
                <span className="door__arch" aria-hidden="true">
                  <span className={`door__sky sky--${DOORS[p.key].sky}`} />
                </span>
                <span className="door__body">
                  <span className="door__title">
                    {p.title}
                    {'\u00A0'}
                    <ArrowSwap />
                  </span>
                  <span className="door__text">{p.text}</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

/* --------------------------------------------------------------- products */

function ProductSky({ product }: { product: ProductKey }) {
  const sky = usePal().skies[product]
  if (product === 'legalia') {
    return <Iridescence color={sky.color} base={sky.base} blend={0.6} speed={0.3} amplitude={0} timeOffset={37} />
  }
  if (product === 'precedentia') {
    return (
      <Galaxy density={1.1} glowIntensity={0.3} saturation={0} speed={0.45} twinkleIntensity={0.45} rotationSpeed={0.015} />
    )
  }
  return <Threads color={THREAD} amplitude={1.5} distance={0.35} />
}

/**
 * Legalia's own screens, standing at different depths inside its window: a
 * real perspective scene, so they close in as the arch opens and answer the
 * pointer by depth. The demo video plays only while the window is open and on
 * screen; otherwise (and under reduced motion) its poster stands in.
 */
function LegaliaMedia() {
  const video = useRef<HTMLVideoElement>(null)
  const reduced = useReducedMotion()
  useEffect(() => {
    const v = video.current
    const portal = v?.closest('.portal')
    if (!v || !portal || reduced) return
    let playing = false
    const st = ScrollTrigger.create({
      trigger: portal,
      start: 'top top',
      end: 'bottom top',
      onUpdate: (self) => {
        const want = self.progress > 0.14 && self.progress < 0.96
        if (want === playing) return
        playing = want
        if (want) v.play().catch(() => undefined)
        else v.pause()
      },
      onLeave: () => {
        playing = false
        v.pause()
      },
      onLeaveBack: () => {
        playing = false
        v.pause()
      },
    })
    return () => {
      st.kill()
      v.pause()
    }
  }, [reduced])

  const [a, b, , c] = LEGALIA_MEDIA.screens
  return (
    <div className="lg" aria-hidden="true">
      <figure className="lg__phone lg__phone--a">
        <img src={a} width="588" height="1040" alt="" loading="lazy" decoding="async" />
      </figure>
      <figure className="lg__phone lg__phone--b">
        <img src={b} width="588" height="1272" alt="" loading="lazy" decoding="async" />
      </figure>
      <figure className="lg__phone lg__phone--v">
        <video
          ref={video}
          src={LEGALIA_MEDIA.video}
          poster={LEGALIA_MEDIA.poster}
          width="440"
          height="778"
          muted
          loop
          playsInline
          preload="none"
        />
      </figure>
      <figure className="lg__phone lg__phone--c">
        <img src={c} width="588" height="1040" alt="" loading="lazy" decoding="async" />
      </figure>
    </div>
  )
}

function ProductCopy({
  product,
  tone,
  decorative,
  media,
}: {
  product: (typeof PRODUCTS)[number]
  tone: 'wall' | 'ink' | 'light'
  /** The wall copy is a visual double of the one inside the portal. */
  decorative?: boolean
  media?: ReactNode
}) {
  return (
    <div className={`pc pc--${tone}`} aria-hidden={decorative || undefined}>
      <p className="kicker pc__label">{product.label}</p>
      {decorative ? (
        <p className="pc__name serif">{product.name}</p>
      ) : (
        <h3 className="pc__name serif">
          <a href={product.href} data-cursor={PRODUCT_CTA}>
            {product.name}
          </a>
        </h3>
      )}
      {media !== undefined ? <div className="pc__media">{media}</div> : null}
      <p className="pc__line">{product.line}</p>
      <ul className="pc__facts">
        {product.facts.map((fact) => (
          <li key={fact}>{fact}</li>
        ))}
      </ul>
      <Pill href={product.href} tone={tone === 'light' ? 'light' : 'ink'} tabIndex={decorative ? -1 : undefined}>
        {PRODUCT_CTA}
      </Pill>
    </div>
  )
}

function Portal({ product }: { product: (typeof PRODUCTS)[number] }) {
  // --p runs 0..1 across the sticky stage; the stylesheet turns it into --o,
  // how far the arch has opened. Reduced motion rests fully open.
  const track = useScrollVar<HTMLElement>('--p', { start: 'top top', end: 'bottom bottom', rest: 1 })
  const pointer = usePointerVars<HTMLDivElement>()
  const tone = usePal().skies[product.key].tone
  const legalia = product.key === 'legalia'
  return (
    <article className={`portal portal--${product.key}`} ref={track}>
      <div className="portal__stage" ref={legalia ? pointer : undefined}>
        <ProductCopy product={product} tone="wall" decorative media={legalia ? null : undefined} />
        <div className="portal__open">
          <Scene className="portal__sky" margin="5% 0px" poster={<div className={`sky sky--${product.key}`} />}>
            <ProductSky product={product.key} />
          </Scene>
          <ProductCopy product={product} tone={tone} media={legalia ? <LegaliaMedia /> : undefined} />
        </div>
      </div>
    </article>
  )
}

function Products() {
  return (
    <section className="products" id="produse" aria-labelledby="produse-title">
      <div className="products__head wrap">
        <Lettering id="produse-title" lead={PRODUCTS_TITLE.lead} tail={PRODUCTS_TITLE.tail} mode="depth" />
      </div>
      {PRODUCTS.map((product) => (
        <Fragment key={product.key}>
          <Portal product={product} />
          <div className="sill" aria-hidden="true" />
        </Fragment>
      ))}
    </section>
  )
}

/* --------------------------------------------------------------- services */

/**
 * One row holds the ink band at a time: the row the pointer is on, otherwise
 * the row the scroll has reached, so the list is alive on touch too. `dir` is
 * the way focus is travelling: the band enters through the edge it comes from
 * and leaves through the one it is heading for (React Bits' FlowingMenu move,
 * in GSAP).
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
      style={{ '--i': index } as Vars}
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
    <section className="svc" id="servicii" ref={section}>
      <div className="svc__arches" aria-hidden="true">
        <span className="arch arch--v1" />
      </div>
      <div className="wrap">
        <Lettering lead={SERVICES_TITLE.lead} tail={SERVICES_TITLE.tail} mode="rise" />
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

function Process() {
  // Each step lights as the row crosses the viewport; the order is the point.
  const row = useScrollVar<HTMLOListElement>('--p', { start: 'top 80%', end: 'top 18%', rest: 1 })
  return (
    <section className="proc wrap">
      <Lettering lead={PROCESS_TITLE.lead} tail={PROCESS_TITLE.tail} mode="slide" />
      <ol className="proc__row" ref={row}>
        {PROCESS.map((step, i) => (
          <li className="step" key={step.title} style={{ '--i': i } as Vars}>
            <span className="step__arch" aria-hidden="true">
              <span className="step__num serif">{String(i + 1).padStart(2, '0')}</span>
            </span>
            <div className="step__body">
              <h3 className="step__title">{step.title}</h3>
              <p className="step__text">{step.text}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}

/* -------------------------------------------------------------- portfolio */

const PLATES: PlateSource[] = PROJECTS.map((p) => ({ name: p.name, tag: p.tag, logo: p.logo }))

function hasWebGL(): boolean {
  try {
    return document.createElement('canvas').getContext('webgl2') !== null
  } catch {
    return false
  }
}

function Chip({ logo }: { logo: (typeof CLIENT_LOGOS)[number] }) {
  return (
    <li className={`chip${logo.tall ? ' is-tall' : ''}${logo.plate === 'dark' ? ' is-dark' : ''}`}>
      <img src={logo.src} width={logo.srcW} height={logo.srcH} alt={logo.name} loading="lazy" decoding="async" />
    </li>
  )
}

function Portfolio() {
  const pal = usePal()
  const reduced = useReducedMotion()
  const clients = useScrollVar<HTMLDivElement>('--p')
  const [band, near] = useNearViewport<HTMLDivElement>('60% 0px')
  const [webgl] = useState(hasWebGL)
  const [armed, setArmed] = useState(false)
  const [plates, setPlates] = useState<HTMLCanvasElement[] | null>(null)
  const [active, setActive] = useState(-1)
  const api = useRef<GalleryApi | null>(null)
  const live = webgl && !reduced

  useEffect(() => {
    if (near) setArmed(true)
  }, [near])

  // The plates are drawn once the band is close, and again when the palette
  // changes; the gallery remounts on the new canvases.
  useEffect(() => {
    if (!live || !armed) return
    let alive = true
    drawPlates(PLATES, pal).then((next) => alive && setPlates(next))
    return () => {
      alive = false
    }
  }, [live, armed, pal])

  // The page's own scroll pushes the band, so it travels as you pass it.
  useEffect(() => {
    if (!live) return
    let last = window.scrollY
    const onScroll = () => {
      const y = window.scrollY
      api.current?.nudge(y - last)
      last = y
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [live])

  const reversed = [...CLIENT_LOGOS].reverse()

  return (
    <section className="pf" id="portofoliu">
      <div className="wrap">
        <Lettering lead={PORTFOLIO.title.lead} tail={PORTFOLIO.title.tail} mode="fall" />
      </div>

      {live ? (
        <div className="pf__band" ref={band} data-cursor-drag aria-hidden="true">
          {plates && near ? (
            <Suspense fallback={null}>
              <CircularGallery plates={plates} api={api} onActive={setActive} />
            </Suspense>
          ) : null}
        </div>
      ) : null}

      <ol className={`pl wrap${live ? '' : ' pl--alone'}`}>
        {PROJECTS.map((p, i) => (
          <li key={p.key}>
            <a
              className={`pl__row${active === i ? ' is-active' : ''}`}
              href={PORTFOLIO.allHref}
              data-cursor={PORTFOLIO.all}
              onPointerEnter={(e) => e.pointerType === 'mouse' && api.current?.goTo(i)}
              onFocus={() => api.current?.goTo(i)}
            >
              <span className={`pl__logo${p.logo?.tall ? ' is-tall' : ''}${p.logo?.plate === 'dark' ? ' is-dark' : ''}`}>
                {p.logo ? (
                  <img src={p.logo.src} width={p.logo.w} height={p.logo.h} alt="" loading="lazy" decoding="async" />
                ) : null}
              </span>
              <h3 className="pl__name serif">{p.name}</h3>
              <p className="pl__text">{p.text}</p>
              <p className="pl__tag">{p.tag}</p>
              <ArrowSwap />
            </a>
          </li>
        ))}
      </ol>

      <div className="pf__more wrap">
        <Pill href={PORTFOLIO.allHref} tone="line">
          {PORTFOLIO.all}
        </Pill>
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
  const scroll = useScrollVar<HTMLElement>('--p')
  const pointer = usePointerVars<HTMLDListElement>()
  const lean = useLean<HTMLDivElement>(4)
  return (
    <section className="stats" ref={scroll}>
      <div className="stats__arches" aria-hidden="true">
        <span className="arch arch--s1" />
        <span className="arch arch--s2" />
      </div>
      <div className="wrap" ref={lean}>
        <Lettering lead={STATS_TITLE.lead} tail={STATS_TITLE.tail} mode="depth" />
        {/* The four figures stand at four distances in one perspective scene. */}
        <dl className="stats__grid" ref={pointer}>
          {STATS.map((s, i) => (
            <div className={`stat stat--${i}`} key={s.label}>
              <dt>{s.label}</dt>
              <dd className="serif">
                <span className="lean">
                  <Count value={s.value} suffix={s.suffix} display={s.display} />
                </span>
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
  const list = useRef<HTMLUListElement>(null)
  const reduced = useReducedMotion()
  useLayoutEffect(() => {
    const el = list.current
    if (!el || reduced) return
    const ctx = gsap.context(() => {
      gsap.from('.trust__item', {
        opacity: 0,
        y: 28,
        duration: 1.2,
        ease: easeOut,
        stagger: 0.1,
        scrollTrigger: { trigger: el, start: 'top 84%', once: true },
      })
    }, el)
    return () => ctx.revert()
  }, [reduced])

  return (
    <section className="trust">
      <div className="trust__in">
        <Lettering lead={TRUST.title.lead} tail={TRUST.title.tail} mode="rise" />
        <ul className="trust__list" ref={list}>
          {TRUST.items.map((item) => (
            <li className="trust__item" key={item.key}>
              <h3>{item.title}</h3>
              <p>{item.text}</p>
            </li>
          ))}
        </ul>
        <Pill href={TRUST.href} tone="line">
          {TRUST.link}
        </Pill>
      </div>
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
    <section className="faq wrap">
      <Lettering className="h2 faq__title" lead={FAQ_TITLE.lead} tail={FAQ_TITLE.tail} mode="chars" />
      <ul className="faq__list">
        {FAQ.map((item, i) => (
          <FaqItem key={item.q} q={item.q} a={item.a} initiallyOpen={i === 1} />
        ))}
      </ul>
    </section>
  )
}

/* ------------------------------------------------------------------ final */

/** The last room: seen small through an arch ahead, entered by the same walk. */
function Final() {
  const pal = usePal()
  return (
    <Corridor
      id="contact"
      className="final"
      count={4}
      countMobile={3}
      near={1.28}
      gap={0.42}
      labelledBy="final-title"
      sky={
        <Scene className="cor__sky" poster={<div className="sky sky--sun" />}>
          <Iridescence color={pal.sun.color} base={pal.sun.base} blend={0.38} chroma={0.4} speed={0.28} amplitude={0} timeOffset={91} />
        </Scene>
      }
      end={
        <div className="final__body">
          <h2 className="final__title" id="final-title">
            <Duo lead={FINAL.title.lead} tail={FINAL.title.tail} />
          </h2>
          <p className="final__text">{FINAL.text}</p>
          <Pill href={FINAL.href}>{FINAL.button}</Pill>
        </div>
      }
    />
  )
}

/* ----------------------------------------------------------------- footer */

function Footer() {
  const e = FOOTER.entity
  const [, , portfolio, team, contact] = NAV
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
              <li>
                <a href={team.href}>{team.label}</a>
              </li>
              <li>
                <a href={PORTFOLIO.allHref}>{portfolio.label}</a>
              </li>
              <li>
                <a href={CONTACT_HREF}>{contact.label}</a>
              </li>
            </ul>
          </div>
          <div>
            <p className="kicker">{FOOTER.legalHeading}</p>
            <ul>
              {FOOTER.legal.map((item) => (
                <li key={item.href}>
                  <a href={item.href}>{item.label}</a>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="kicker">{contact.label}</p>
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
  const [pal, setPal] = usePalette('noapte')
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
    <PalContext.Provider value={pal}>
      <a className="skip" href="#main">
        {NAV_LABELS.skip}
      </a>
      <Nav />
      <main id="main">
        <Hero />
        <div className="sill sill--tall" aria-hidden="true" />
        <Pillars />
        <Products />
        <Services />
        <Process />
        <Portfolio />
        <Stats />
        <Trust />
        <div className="sill" aria-hidden="true" />
        <Faq />
        <Final />
      </main>
      <Footer />
      <div className="grain" aria-hidden="true" />
      <Cursor />
      <SoundToggle />
      <PaletteSwitch value={pal.key} onChange={setPal} keys={PALETTE_ALL} />
    </PalContext.Provider>
  )
}
