import {
  type CSSProperties,
  Fragment,
  type ReactNode,
  type RefObject,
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
  usePointerVars,
  useReducedMotion,
  useScrollVar,
  useSmoothScroll,
} from '../shared/motion'
import { type Palette, type PaletteKey, PALETTE_ORDER, PALETTES, PaletteSwitch, type Rgb, usePalette } from '../shared/palettes'
import GlassSurface from './bits/GlassSurface'
import { useVariableProximity } from './bits/VariableProximity'
import { Arch, Arrow, Cursor, Hold, Pill, Shaft, Split, Title } from './kit'
import { sunIntro, useSundial } from './sundial'

const Iridescence = lazy(() => import('./bits/Iridescence'))
const Threads = lazy(() => import('./bits/Threads'))
const Galaxy = lazy(() => import('./bits/Galaxy'))
const SplashLight = lazy(() => import('./bits/SplashLight'))

/* Shader inputs are module constants: the OGL/WebGL effects compare them by
   identity, and an inline array would rebuild the GL context every render. */
const THREAD: Rgb = [1, 1, 1]

const hexToRgb = (hex: string): Rgb => {
  const n = parseInt(hex.slice(1), 16)
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}

/** The light the cursor pours, per palette: the palette's own light tones. */
const LIGHT_TINTS = Object.fromEntries(
  PALETTE_ORDER.map((key) => {
    const p = PALETTES[key]
    const light = hexToRgb(p.css['--light'])
    return [key, [light, p.sun.color, light, p.air.color] as readonly Rgb[]]
  }),
) as Record<PaletteKey, readonly Rgb[]>

const SUN_TINTS = Object.fromEntries(
  PALETTE_ORDER.map((key) => {
    const p = PALETTES[key]
    return [key, [hexToRgb(p.css['--paper']), hexToRgb(p.css['--light']), p.sun.color] as readonly Rgb[]]
  }),
) as Record<PaletteKey, readonly Rgb[]>

/** null until known, so nothing pointer-specific mounts on the first render. */
function useFinePointer(): boolean | null {
  const [fine, setFine] = useState<boolean | null>(null)
  useEffect(() => {
    const mql = matchMedia('(pointer: fine)')
    const sync = () => setFine(mql.matches)
    sync()
    mql.addEventListener('change', sync)
    return () => mql.removeEventListener('change', sync)
  }, [])
  return fine
}

/**
 * Progress of a room's own rise (0 as its arch top enters the screen, 1 when
 * it has come to rest), written as a CSS variable on the room. Measured on the
 * room's wrapper, which is in normal flow — the room itself is sticky.
 */
function useRiseVar<T extends HTMLElement>(name = '--p', extra = 0): RefObject<T | null> {
  const ref = useRef<T | null>(null)
  const reduced = useReducedMotion()
  useEffect(() => {
    const el = ref.current
    const wrap = el?.parentElement
    if (!el || !wrap) return
    if (reduced) {
      el.style.setProperty(name, '1')
      return
    }
    const st = ScrollTrigger.create({
      trigger: wrap,
      start: 'top bottom',
      end: () => `+=${el.offsetHeight + innerHeight * extra}`,
      onUpdate: (self) => el.style.setProperty(name, self.progress.toFixed(4)),
      onRefresh: (self) => el.style.setProperty(name, self.progress.toFixed(4)),
    })
    return () => st.kill()
  }, [name, extra, reduced])
  return ref
}

/** One real sentence in two registers; `sans` = leading words kept grotesk. */
function Mix({ text, sans }: { text: string; sans: number }) {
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
          {/* The scrolled chrome is a piece of glass: it bends whatever room is behind it. */}
          <GlassSurface className="nav__glass" distortionScale={-90} blur={10} displace={0.6} />
          <img src="/brand/applexium-horizontal.png" width="726" height="180" alt="" />
        </a>
        <nav className="nav__links" aria-label={NAV_LABELS.primary}>
          <GlassSurface className="nav__glass" distortionScale={-90} blur={10} displace={0.6} />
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
        <Pill href={CONTACT_HREF}>{HERO.primary}</Pill>
      </div>
    </>
  )
}

/* ------------------------------------------------------------------- hero */

const HEADLINE = HERO_VARIANTS.dayOne
const HERO_LOGOS = CLIENT_LOGOS.filter((c) => c.hero && c.heroSrc)

function Hero({ pal, covered }: { pal: Palette; covered: boolean }) {
  const pointerRef = usePointerVars<HTMLElement>()
  const root = useRef<HTMLElement | null>(null)
  const reduced = useReducedMotion()
  const fine = useFinePointer()
  const setRef = useCallback(
    (el: HTMLElement | null) => {
      root.current = el
      pointerRef.current = el
    },
    [pointerRef],
  )

  // The arrival, 1.6s: the sun swings up to its morning angle (every shadow on
  // the wall turns into place with it), the arches rise, the light comes on,
  // the headline climbs out of its masks. Everything is visible without it.
  useLayoutEffect(() => {
    if (!root.current || reduced) return
    const ctx = gsap.context(() => {
      sunIntro.value = -0.5
      const tl = gsap.timeline({ defaults: { ease: easeOut } })
      tl.to(sunIntro, { value: 0, duration: 1.6 }, 0)
        .from('.hero .arch', { yPercent: 12, opacity: 0, duration: 1.25, stagger: 0.09, clearProps: 'opacity' }, 0)
        .from('.hero__rays', { opacity: 0, duration: 1.4, clearProps: 'opacity' }, 0.1)
        .from('.nav__brand, .nav__links, .nav__toggle', { opacity: 0, y: -14, duration: 0.9, clearProps: 'all' }, 0.25)
        .from('.hero .kicker--top', { opacity: 0, y: 10, duration: 0.9 }, 0.15)
        .from('.hero .line__in', { yPercent: 120, duration: 1.15, stagger: 0.09 }, 0.18)
        .from('.hero__sub, .hero__cta', { opacity: 0, y: 16, duration: 0.95, stagger: 0.08 }, 0.55)
        .from('.hero__trust, .hero__cue', { opacity: 0, duration: 0.9 }, 0.7)
    })
    return () => {
      ctx.revert()
      sunIntro.value = 0
    }
  }, [reduced])

  return (
    <section className="room hero" id="top" ref={setRef} data-sun>
      <Scene className="hero__air" poster={<div className="sky sky--air" />}>
        {covered ? null : <Iridescence color={pal.air.color} base={pal.air.base} blend={0.3} chroma={0.3} speed={0.22} amplitude={0} />}
      </Scene>

      <div className="hero__wall" aria-hidden="true">
        <div className="hero__rays">
          <Shaft className="shaft--a" />
          <Shaft className="shaft--b" />
          <i className="hero__pool" />
        </div>
        <Arch className="arch--back" />
        <Arch className="arch--left" />
        <Arch className="arch--right" />
      </div>

      {/* Liquid light: the pointer pours it across the wall. Under the type,
          over the air and the arches. */}
      {fine !== null ? (
        <Scene className="hero__light" poster={<div className="lightpool" />}>
          {covered ? null : fine ? (
            <SplashLight tints={LIGHT_TINTS[pal.key]} ambient />
          ) : (
            <SplashLight
              tints={LIGHT_TINTS[pal.key]}
              ambient
              simResolution={64}
              dyeResolution={256}
              pressureIterations={10}
              scale={0.4}
              strength={0.5}
            />
          )}
        </Scene>
      ) : null}

      <div className="hero__body">
        <p className="kicker kicker--top">{HERO.kicker}</p>
        <h1 className="hero__title">
          {HEADLINE.lines.map((line, i) => (
            <span className="line" key={line}>
              <span className="line__in">
                <Mix text={line} sans={HEADLINE.sans[i]} />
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
      <p className="hero__cue kicker" aria-hidden="true">
        {HERO.scroll}
        <i />
      </p>
    </section>
  )
}

/* -------------------------------------------------------------- manifesto */

function Manifesto() {
  const section = useRiseVar<HTMLElement>('--p')
  const text = useRef<HTMLParagraphElement>(null)
  const reduced = useReducedMotion()

  const leadWords = MANIFESTO.lead.split(' ')
  const tailWords = MANIFESTO.tail.split(' ')
  const total = leadWords.length + tailWords.length

  // Words go from faint to ink while the room rises and comes to rest. The CSS
  // default (no --w) is fully inked, so nothing depends on this running.
  useEffect(() => {
    const el = text.current
    const room = section.current
    const wrap = room?.parentElement
    if (!el || !room || !wrap || reduced) return
    const set = (p: number) => el.style.setProperty('--w', (p * (total + 4)).toFixed(3))
    const st = ScrollTrigger.create({
      trigger: wrap,
      start: 'top 62%',
      end: () => `+=${Math.max(200, room.offsetHeight - innerHeight * 0.26)}`,
      onUpdate: (self) => set(self.progress),
      onRefresh: (self) => set(self.progress),
    })
    return () => {
      st.kill()
      el.style.removeProperty('--w')
    }
  }, [reduced, total, section])

  return (
    <section className="room dome manifesto" ref={section} data-sun>
      <div className="manifesto__wall" aria-hidden="true">
        <Shaft className="shaft--m" />
        <Arch className="arch--m1" />
        <Arch className="arch--m2" />
      </div>
      <p className="manifesto__text" ref={text}>
        {leadWords.map((w, i) => (
          <span key={i} className="w" style={{ '--i': i } as CSSProperties}>
            {w}{' '}
          </span>
        ))}
        <em className="serif">
          {tailWords.map((w, i) => (
            <span key={i} className="w" style={{ '--i': leadWords.length + i } as CSSProperties}>
              {w}{' '}
            </span>
          ))}
        </em>
      </p>
    </section>
  )
}

/* ---------------------------------------------------------------- pillars */

/* The cursor's word over a threshold is where it leads: the nav's own label. */
const NAV_WORD: Record<string, string> = Object.fromEntries(NAV.map((n) => [n.href, n.label]))

function Pillars() {
  const section = useRiseVar<HTMLElement>('--p')
  return (
    <section className="room dome pillars" ref={section} data-sun>
      <div className="pillars__wall" aria-hidden="true">
        <Shaft className="shaft--pl" />
      </div>
      <Title lead={PILLARS_TITLE.lead} tail={PILLARS_TITLE.tail} fx="tilt" className="h2 pillars__title" brk />
      <ul className="doors">
        {PILLARS.map((p, i) => (
          <li key={p.key} className={`door door--${i}`}>
            <a href={p.href} data-cursor={NAV_WORD[p.href]}>
              <Arch className="door__arch" />
              <span className="door__body">
                <span className="door__title serif">{p.title}</span>
                <span className="door__text">{p.text}</span>
                <span className="door__go" aria-hidden="true">
                  <Arrow />
                </span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}

/* --------------------------------------------------------------- products */

function LegaliaMedia() {
  const video = useRef<HTMLVideoElement>(null)
  const reduced = useReducedMotion()

  // The demo plays only while its window is on screen; otherwise the poster.
  useEffect(() => {
    const el = video.current
    if (!el || reduced) return
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) el.play().catch(() => {})
        else el.pause()
      },
      { threshold: 0.2 },
    )
    io.observe(el)
    return () => {
      io.disconnect()
      el.pause()
    }
  }, [reduced])

  const [a, b, , c] = LEGALIA_MEDIA.screens
  return (
    <div className="lm" aria-hidden="true">
      <figure className="lm__phone lm__phone--a">
        <img src={a} width="588" height="1040" alt="" loading="lazy" decoding="async" />
      </figure>
      <figure className="lm__phone lm__phone--b">
        <img src={b} width="588" height="1040" alt="" loading="lazy" decoding="async" />
      </figure>
      <figure className="lm__phone lm__phone--v">
        <video
          ref={video}
          src={LEGALIA_MEDIA.video}
          poster={LEGALIA_MEDIA.poster}
          width="440"
          height="778"
          muted
          playsInline
          loop
          preload="none"
          tabIndex={-1}
        />
      </figure>
      <figure className="lm__phone lm__phone--c">
        <img src={c} width="588" height="1040" alt="" loading="lazy" decoding="async" />
      </figure>
    </div>
  )
}

type Product = (typeof PRODUCTS)[number]

function productScene(key: ProductKey, pal: Palette): ReactNode {
  if (key === 'legalia') {
    const sky = pal.skies.legalia
    return <Iridescence color={sky.color} base={sky.base} blend={0.62} speed={0.3} amplitude={0} timeOffset={37} />
  }
  if (key === 'precedentia') {
    return (
      <Galaxy density={1.1} glowIntensity={0.3} saturation={0} speed={0.45} twinkleIntensity={0.45} rotationSpeed={0.015} />
    )
  }
  return <Threads color={THREAD} amplitude={1.5} distance={0.35} />
}

function ProductCopy({
  product,
  tone,
  decorative,
}: {
  product: Product
  tone: 'wall' | 'ink' | 'light'
  /** The wall copy is a visual double of the one inside the portal. */
  decorative?: boolean
}) {
  const Name = decorative ? 'p' : 'h3'
  return (
    <div className={`pc pc--${tone}`} aria-hidden={decorative || undefined}>
      <p className="kicker pc__label">{product.label}</p>
      <Name className="pc__name serif">
        {decorative ? null : <span className="sr-only">{product.name}</span>}
        <span className="pc__glyphs" aria-hidden="true">
          <Split text={product.name} />
        </span>
      </Name>
      <p className="pc__line">{product.line}</p>
      <ul className="pc__facts">
        {product.facts.map((fact) => (
          <li key={fact}>{fact}</li>
        ))}
      </ul>
      <Pill tone={tone === 'light' ? 'light' : 'ink'} href={product.href} tabIndex={decorative ? -1 : undefined}>
        {PRODUCT_CTA}
      </Pill>
    </div>
  )
}

/* Both copies of the name answer the pointer as one. */
const NAMES = (el: HTMLElement) => Array.from(el.querySelectorAll<HTMLElement>('.pc__name'))

function Portal({ product, pal }: { product: Product; pal: Palette }) {
  // --p runs 0..1 across the sticky stage; lumina.css turns it into --o, how
  // far the arch has opened. Reduced motion rests fully open.
  const track = useScrollVar<HTMLElement>('--p', { start: 'top top', end: 'bottom bottom', rest: 1 })
  const pointer = usePointerVars<HTMLElement>()
  const setRef = useCallback(
    (el: HTMLElement | null) => {
      track.current = el
      pointer.current = el
    },
    [track, pointer],
  )
  const sky = pal.skies[product.key]
  useVariableProximity(track, NAMES, { serif: [200, 540], radius: 280 })

  return (
    <article className={`portal portal--${product.key}`} ref={setRef} data-sun>
      <div className="portal__stage">
        <Shaft className="shaft--p" />
        <i className="portal__cast" aria-hidden="true" />
        <ProductCopy product={product} tone="wall" decorative />
        <div className="portal__open" data-lens="" data-tone={sky.tone === 'light' ? 'light' : undefined}>
          <div className="portal__in">
            <Scene className="portal__sky" margin="5% 0px" poster={<div className={`sky sky--${product.key}`} />}>
              {productScene(product.key, pal)}
            </Scene>
            {product.key === 'legalia' ? <LegaliaMedia /> : null}
          </div>
          <ProductCopy product={product} tone={sky.tone} />
        </div>
      </div>
    </article>
  )
}

function Products({ pal }: { pal: Palette }) {
  return (
    <section className="products rise dome" id="produse" aria-labelledby="produse-title">
      <header className="products__head" data-sun>
        <div className="products__wall" aria-hidden="true">
          <Shaft className="shaft--ph" />
          <Arch className="arch--h1" />
          <Arch className="arch--h2" />
        </div>
        <Title
          id="produse-title"
          lead={PRODUCTS_TITLE.lead}
          tail={PRODUCTS_TITLE.tail}
          fx="spread"
          className="h2 h2--xl products__title"
          start="top 80%"
        />
      </header>
      {PRODUCTS.map((product) => (
        <Fragment key={product.key}>
          <Portal product={product} pal={pal} />
          <div className="sill" aria-hidden="true" />
        </Fragment>
      ))}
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
    <section className="svc" id="servicii" ref={section} data-sun>
      <div className="svc__wall" aria-hidden="true">
        <Shaft className="shaft--v" />
        <Arch className="arch--v1" />
      </div>
      <Title lead={SERVICES_TITLE.lead} tail={SERVICES_TITLE.tail} fx="wipe" className="h2 svc__h" />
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

/* The four steps stand on a dial; the fractions are where each one sits along
   its half-turn (and therefore when the light reaches it). */
const STEP_AT = [0.125, 0.375, 0.625, 0.875]

function Process() {
  const track = useScrollVar<HTMLElement>('--p', { start: 'top top', end: 'bottom bottom', rest: 1 })
  return (
    <section className="proc" ref={track} data-sun>
      <div className="proc__stage">
        <Title lead={PROCESS_TITLE.lead} tail={PROCESS_TITLE.tail} fx="drop" className="h2 proc__title" brk />
        <div className="proc__dial" aria-hidden="true">
          <i className="proc__sweep" />
          {STEP_AT.map((at, i) => (
            <i
              key={at}
              className="proc__tick"
              style={{ '--deg': `${at * 180}deg`, '--at': at } as CSSProperties}
              data-n={`0${i + 1}`}
            />
          ))}
        </div>
        <ol className="proc__steps">
          {PROCESS.map((step, i) => {
            const a = Math.PI * (1 - STEP_AT[i])
            return (
              <li
                key={step.title}
                className="step"
                style={{ '--at': STEP_AT[i], '--cx': Math.cos(a).toFixed(4), '--cy': Math.sin(a).toFixed(4) } as CSSProperties}
              >
                <span className="step__n serif" aria-hidden="true">
                  0{i + 1}
                </span>
                <h3 className="step__title">{step.title}</h3>
                <p className="step__text">{step.text}</p>
              </li>
            )
          })}
        </ol>
      </div>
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

function Plate({ project, index }: { project: (typeof PROJECTS)[number]; index: number }) {
  const card = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()

  // The plate leans a few degrees toward the pointer (CSS 3D) and lets go.
  useEffect(() => {
    const el = card.current
    const host = el?.parentElement
    if (!el || !host || reduced || !matchMedia('(pointer: fine)').matches) return
    gsap.set(el, { transformPerspective: 900 })
    const onMove = (e: PointerEvent) => {
      const r = host.getBoundingClientRect()
      const nx = (e.clientX - r.left) / r.width - 0.5
      const ny = (e.clientY - r.top) / r.height - 0.5
      gsap.to(el, { rotationY: nx * 11, rotationX: ny * -8, duration: 0.9, ease: easeOut, overwrite: 'auto' })
      el.style.setProperty('--gx', `${(nx * 100).toFixed(1)}%`)
      el.style.setProperty('--gy', `${(ny * 100).toFixed(1)}%`)
    }
    const onLeave = () => gsap.to(el, { rotationY: 0, rotationX: 0, duration: 1.3, ease: easeOut, overwrite: 'auto' })
    host.addEventListener('pointermove', onMove)
    host.addEventListener('pointerleave', onLeave)
    return () => {
      host.removeEventListener('pointermove', onMove)
      host.removeEventListener('pointerleave', onLeave)
      gsap.killTweensOf(el)
      gsap.set(el, { clearProps: 'transform' })
    }
  }, [reduced])

  const logo = project.logo
  return (
    <li className={`plate plate--${index}`}>
      <div className="plate__arch">
        <i className="plate__cast" aria-hidden="true" />
        <div className="plate__card" ref={card}>
          <i className="plate__sky" aria-hidden="true" />
          <i className="plate__sheen" aria-hidden="true" />
          {logo ? (
            <div className={`plate__logo${logo.plate === 'dark' ? ' is-dark' : ''}${logo.tall ? ' is-tall' : ''}`}>
              <img src={logo.src} width={logo.w} height={logo.h} alt="" loading="lazy" decoding="async" />
            </div>
          ) : null}
          <i className="arch__edge arch__edge--am" aria-hidden="true" />
          <i className="arch__edge arch__edge--pm" aria-hidden="true" />
        </div>
      </div>
      <div className="plate__body">
        <p className="plate__tag">{project.tag}</p>
        <h3 className="plate__name">{project.name}</h3>
        <p className="plate__text">{project.text}</p>
      </div>
    </li>
  )
}

function Portfolio() {
  const gallery = useScrollVar<HTMLOListElement>('--p')
  const clients = useScrollVar<HTMLDivElement>('--p')
  const reversed = [...CLIENT_LOGOS].reverse()
  return (
    <section className="pf" id="portofoliu" data-sun>
      <div className="pf__wall" aria-hidden="true">
        <Shaft className="shaft--pf" />
      </div>
      <div className="wrap pf__head">
        <Title lead={PORTFOLIO.title.lead} tail={PORTFOLIO.title.tail} fx="cascade" className="h2 h2--xl" />
      </div>

      <ol className="plates wrap" ref={gallery}>
        {PROJECTS.map((project, i) => (
          <Plate key={project.key} project={project} index={i} />
        ))}
      </ol>

      <div className="pf__more wrap">
        <Pill tone="line" href={PORTFOLIO.allHref}>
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
  const ref = useScrollVar<HTMLElement>('--p')
  return (
    <section className="stats" ref={ref} data-sun>
      <div className="stats__wall" aria-hidden="true">
        <Shaft className="shaft--s" />
        <Arch className="arch--s1" />
        <Arch className="arch--s2" />
      </div>
      <div className="wrap">
        <Title lead={STATS_TITLE.lead} tail={STATS_TITLE.tail} fx="rise" />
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
  const ref = useScrollVar<HTMLElement>('--p')
  const list = useRef<HTMLUListElement>(null)
  const reduced = useReducedMotion()

  // The four statements are drawn in: each hairline runs out, its text follows.
  useLayoutEffect(() => {
    const el = list.current
    if (!el || reduced) return
    const ctx = gsap.context(() => {
      gsap.from('.trust__item', {
        '--draw': 0,
        duration: 1.3,
        stagger: 0.12,
        ease: easeOut,
        scrollTrigger: { trigger: el, start: 'top 84%', once: true },
      })
      gsap.from('.trust__item > *', {
        opacity: 0,
        y: 18,
        duration: 1.1,
        stagger: 0.06,
        ease: easeOut,
        scrollTrigger: { trigger: el, start: 'top 84%', once: true },
      })
    }, el)
    return () => ctx.revert()
  }, [reduced])

  return (
    <section className="trust" ref={ref} data-sun>
      <div className="trust__wall" aria-hidden="true">
        <Shaft className="shaft--t" />
        <Arch className="arch--t1" />
      </div>
      <div className="wrap trust__grid">
        <div className="trust__head">
          <Title lead={TRUST.title.lead} tail={TRUST.title.tail} fx="reverse" brk />
          <Pill tone="line" href={TRUST.href}>
            {TRUST.link}
          </Pill>
        </div>
        <ul className="trust__list" ref={list}>
          {TRUST.items.map((item) => (
            <li className="trust__item" key={item.key}>
              <h3>{item.title}</h3>
              <p>{item.text}</p>
            </li>
          ))}
        </ul>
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
    <section className="room faq" data-sun>
      <div className="faq__wall" aria-hidden="true">
        <Shaft className="shaft--f" />
      </div>
      <div className="wrap faq__grid">
        <Title lead={FAQ_TITLE.lead} tail={FAQ_TITLE.tail} fx="rise" className="h2 faq__title" brk />
        <ul className="faq__list">
          {FAQ.map((item, i) => (
            <FaqItem key={item.q} q={item.q} a={item.a} initiallyOpen={i === 1} />
          ))}
        </ul>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ final */

function Final({ pal }: { pal: Palette }) {
  const track = useScrollVar<HTMLElement>('--p', { start: 'top bottom', end: 'bottom bottom', rest: 1 })
  const fine = useFinePointer()
  const reduced = useReducedMotion()

  // The last sentence is written as the arch comes up around it.
  useLayoutEffect(() => {
    const el = track.current
    if (!el || reduced) return
    const ctx = gsap.context(() => {
      const scrollTrigger = { trigger: el, start: 'center bottom', once: true }
      gsap.from('.final__title .ch', { yPercent: 150, duration: 1.2, stagger: 0.02, ease: easeOut, scrollTrigger })
      gsap.from('.final__text, .final .pill', {
        opacity: 0,
        y: 18,
        duration: 1.1,
        stagger: 0.1,
        delay: 0.45,
        ease: easeOut,
        scrollTrigger,
      })
    }, el)
    return () => ctx.revert()
  }, [reduced, track])

  return (
    <section className="final rise" ref={track} data-sun>
      {/* Where "Contact" lands: far enough down the track for the arch to stand open. */}
      <span className="final__anchor" id="contact" />
      <div className="final__stage">
        <div className="final__arch">
          <Scene className="final__sky" poster={<div className="sky sky--sun" />}>
            <Iridescence color={pal.sun.color} base={pal.sun.base} blend={0.42} chroma={0.4} speed={0.28} amplitude={0} timeOffset={91} />
          </Scene>
          {fine ? (
            <Scene className="final__light" poster={<div className="lightpool lightpool--final" />}>
              <SplashLight tints={SUN_TINTS[pal.key]} ambient strength={0.7} white={0.75} />
            </Scene>
          ) : (
            <div className="lightpool lightpool--final" aria-hidden="true" />
          )}
          <div className="final__body">
            <Title lead={FINAL.title.lead} tail={FINAL.title.tail} fx="none" className="final__title" brk />
            <p className="final__text">{FINAL.text}</p>
            <Pill href={FINAL.href}>{FINAL.button}</Pill>
          </div>
        </div>
      </div>
    </section>
  )
}

/* ----------------------------------------------------------------- footer */

function Footer() {
  const e = FOOTER.entity
  const [, , portfolio, team, contact] = NAV
  return (
    <footer className="footer" data-tone="light">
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
  const [pal, setPal] = usePalette('salvie')
  const reduced = useReducedMotion()
  const [heroCovered, setHeroCovered] = useState(false)
  useSmoothScroll()
  useSundial(reduced)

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
      <Nav />
      <main id="main">
        {/* Stacked rooms: each waits while the next rises over it through an arch. */}
        <Hold onCovered={setHeroCovered}>
          <Hero pal={pal} covered={heroCovered} />
        </Hold>
        <Hold rise dwell={45}>
          <Manifesto />
        </Hold>
        <Hold rise dwell={20}>
          <Pillars />
        </Hold>
        <Products pal={pal} />
        <Services />
        <Process />
        <Portfolio />
        <Stats />
        <Trust />
        <Hold long>
          <Faq />
        </Hold>
        <Final pal={pal} />
      </main>
      <Footer />
      <div className="grain" aria-hidden="true" />
      <Cursor />
      <PaletteSwitch value={pal.key} onChange={setPal} />
    </>
  )
}
