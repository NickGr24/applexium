import {
  type CSSProperties,
  Fragment,
  type ReactNode,
  lazy,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import ro from '../../src/i18n/ro.json'
import {
  CASE_STUDIES,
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
  type ProductKey,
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

const Iridescence = lazy(() => import('./bits/Iridescence'))
const Threads = lazy(() => import('./bits/Threads'))
const Galaxy = lazy(() => import('./bits/Galaxy'))

/* Shader palettes. Module constants on purpose: the OGL effects compare these
   by identity, and an inline array would rebuild the GL context every render. */
type Rgb = readonly [number, number, number]
const AIR: Rgb = [1.0, 0.84, 0.95]
const AIR_BASE: Rgb = [0.945, 0.886, 0.894]
const NOON: Rgb = [0.76, 0.82, 1.0]
const NOON_BASE: Rgb = [0.8, 0.8, 0.97]
const SUN: Rgb = [1.0, 0.77, 0.76]
const SUN_BASE: Rgb = [1.0, 0.824, 0.722]
const THREAD: Rgb = [1, 1, 1]

const SITE = 'https://applexium.com'

/* ------------------------------------------------------------------ atoms */

function Arrow() {
  return (
    <svg className="arrow" viewBox="0 0 12 12" width="11" height="11" aria-hidden="true">
      <path d="M2 2 L10 10 M10 3.5 V10 H3.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  )
}

/**
 * One real sentence in two registers: the opening in Switzer, the rest in
 * Boska italic. `sans` is how many leading words stay grotesk; `by` splits
 * after the last occurrence of a separator instead. The words themselves are
 * never changed.
 */
function Mix({ text, sans, by }: { text: string; sans?: number; by?: string }) {
  let head = text
  let tail = ''
  if (by) {
    const at = text.lastIndexOf(by)
    if (at > 0) {
      head = text.slice(0, at + by.trimEnd().length)
      tail = text.slice(at + by.length)
    }
  } else if (sans !== undefined) {
    const words = text.split(' ')
    head = words.slice(0, sans).join(' ')
    tail = words.slice(sans).join(' ')
  }
  return (
    <>
      {head}
      {head && tail ? ' ' : null}
      {tail ? <em className="serif">{tail}</em> : null}
    </>
  )
}

/** Section titles rise out of a clip once, the first time they come into view. */
function Rise({
  as: Tag = 'h2',
  className,
  children,
}: {
  as?: 'h2' | 'p'
  className?: string
  children: ReactNode
}) {
  const ref = useRef<HTMLHeadingElement & HTMLParagraphElement>(null)
  const reduced = useReducedMotion()
  useLayoutEffect(() => {
    const el = ref.current
    if (!el || reduced) return
    const tween = gsap.from(el, {
      clipPath: 'inset(-5% -5% 105% -5%)',
      yPercent: 16,
      duration: 1.3,
      ease: easeOut,
      scrollTrigger: { trigger: el, start: 'top 90%', once: true },
    })
    return () => {
      tween.scrollTrigger?.kill()
      tween.kill()
    }
  }, [reduced])
  return (
    <Tag ref={ref} className={className} style={{ clipPath: 'inset(-5% -5% -12% -5%)' }}>
      {children}
    </Tag>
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
        <nav className="nav__links" aria-label={ro.nav.primary}>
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
          aria-label={open ? ro.nav.menuClose : ro.nav.menuOpen}
          onClick={() => setOpen((v) => !v)}
        >
          <span />
          <span />
        </button>
      </header>
      <div id="menu" className={`menu${open ? ' is-open' : ''}`} inert={!open}>
        <nav aria-label={ro.nav.primary}>
          {NAV.map((item) => (
            <a key={item.label} href={item.href} onClick={() => setOpen(false)}>
              {item.label}
            </a>
          ))}
        </nav>
        <a className="pill pill--ink" href={CONTACT_HREF}>
          {HERO.primary}
          <Arrow />
        </a>
      </div>
    </>
  )
}

/* ------------------------------------------------------------------- hero */

/* How many leading words of each hero line stay in Switzer; the rest of the
   line is set in Boska italic. Line 1 turns on "lucrează deja", line 3 — the
   lawyers — is italic throughout. */
const HERO_SANS = [3, 99, 0]

const HERO_LOGOS = CLIENT_LOGOS.filter((c) => c.hero && c.heroSrc)

function Hero() {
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

  // One orchestrated arrival: the wall's arches settle, the headline rises
  // line by line, the rest follows. Everything is visible without it.
  useLayoutEffect(() => {
    const el = root.current
    if (!el || reduced) return
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: easeOut } })
      tl.from('.hero__arches .arch', { y: 90, opacity: 0, duration: 1.8, stagger: 0.12 }, 0)
        .from('.kicker', { opacity: 0, y: 12, duration: 1 }, 0.15)
        .from('.line__in', { yPercent: 115, duration: 1.3, stagger: 0.1 }, 0.2)
        .from('.hero__sub, .hero__cta', { opacity: 0, y: 18, duration: 1.1, stagger: 0.1 }, 0.75)
        .from('.hero__trust', { opacity: 0, duration: 1.2 }, 1.05)
    }, el)
    return () => ctx.revert()
  }, [reduced])

  const city = FOOTER.entity.address.split(', ').slice(1).join(', ')

  return (
    <section className="hero" id="top" ref={setRef}>
      <Scene className="hero__air" poster={<div className="sky sky--air" />}>
        <Iridescence color={AIR} base={AIR_BASE} blend={0.36} speed={0.24} amplitude={0} />
      </Scene>

      <div className="hero__arches" aria-hidden="true">
        <span className="arch arch--back" />
        <span className="arch arch--left" />
        <span className="arch arch--right" />
      </div>

      <div className="hero__body">
        <p className="kicker">Applexium · {city}</p>
        <h1 className="hero__title">
          {HERO.lines.map((line, i) => (
            <span className="line" key={line}>
              <span className="line__in">
                <Mix text={line} sans={HERO_SANS[i]} />
              </span>{' '}
            </span>
          ))}
        </h1>
        <p className="hero__sub">{HERO.sub}</p>
        <div className="hero__cta">
          <a className="pill pill--ink" href={CONTACT_HREF}>
            {HERO.primary}
            <Arrow />
          </a>
          <a className="textlink" href="#servicii">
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

/* -------------------------------------------------------------- manifesto */

function Manifesto() {
  const section = useScrollVar<HTMLElement>('--p')
  const text = useRef<HTMLParagraphElement>(null)
  const reduced = useReducedMotion()

  const [lead, tail = ''] = MANIFESTO.split(' — ')
  const leadWords = lead.split(' ')
  const tailWords = tail ? ['—', ...tail.split(' ')] : []
  const total = leadWords.length + tailWords.length

  // Words go from faint to ink as the statement crosses the viewport. The CSS
  // default (no --w) is fully inked, so nothing depends on this running.
  useEffect(() => {
    const el = text.current
    if (!el || reduced) return
    const st = ScrollTrigger.create({
      trigger: el,
      start: 'top 78%',
      end: 'bottom 42%',
      onUpdate: (self) => el.style.setProperty('--w', (self.progress * (total + 3)).toFixed(3)),
      onRefresh: (self) => el.style.setProperty('--w', (self.progress * (total + 3)).toFixed(3)),
    })
    return () => {
      st.kill()
      el.style.removeProperty('--w')
    }
  }, [reduced, total])

  return (
    <section className="manifesto" ref={section}>
      <div className="manifesto__arches" aria-hidden="true">
        <span className="arch arch--m1" />
        <span className="arch arch--m2" />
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

/* --------------------------------------------------------------- products */

const SKIES: Record<ProductKey, { tone: 'ink' | 'light'; scene: ReactNode }> = {
  emmi: { tone: 'ink', scene: <Threads color={THREAD} amplitude={1.5} distance={0.35} /> },
  legalia: {
    tone: 'ink',
    scene: <Iridescence color={NOON} base={NOON_BASE} blend={0.62} speed={0.3} amplitude={0} timeOffset={37} />,
  },
  precedentia: {
    tone: 'light',
    scene: (
      <Galaxy density={1.1} glowIntensity={0.3} saturation={0} speed={0.45} twinkleIntensity={0.45} rotationSpeed={0.015} />
    ),
  },
}

function ProductCopy({
  product,
  tone,
  decorative,
}: {
  product: (typeof PRODUCTS)[number]
  tone: 'wall' | 'ink' | 'light'
  /** The wall copy is a visual double of the one inside the portal. */
  decorative?: boolean
}) {
  return (
    <div className={`pc pc--${tone}`} aria-hidden={decorative || undefined}>
      <p className="kicker pc__label">{product.label}</p>
      {decorative ? (
        <p className="pc__name serif">{product.name}</p>
      ) : (
        <h3 className="pc__name serif">{product.name}</h3>
      )}
      <ul className="pc__facts">
        {product.facts.map((fact) => (
          <li key={fact}>{fact}</li>
        ))}
      </ul>
      <a
        className={`pill ${tone === 'light' ? 'pill--light' : 'pill--ink'}`}
        href={product.href}
        tabIndex={decorative ? -1 : undefined}
      >
        {PRODUCT_CTA}
        <Arrow />
      </a>
    </div>
  )
}

function Portal({ product }: { product: (typeof PRODUCTS)[number] }) {
  // --p runs 0..1 across the sticky stage; atrium.css turns it into --o, how
  // far the arch has opened. Reduced motion rests fully open.
  const track = useScrollVar<HTMLElement>('--p', { start: 'top top', end: 'bottom bottom', rest: 1 })
  const sky = SKIES[product.key]
  return (
    <article className={`portal portal--${product.key}`} ref={track}>
      <div className="portal__stage">
        <ProductCopy product={product} tone="wall" decorative />
        <div className="portal__open">
          <Scene className="portal__sky" margin="5% 0px" poster={<div className={`sky sky--${product.key}`} />}>
            {sky.scene}
          </Scene>
          <ProductCopy product={product} tone={sky.tone} />
        </div>
      </div>
    </article>
  )
}

function Products() {
  return (
    <section className="products" id="produse" aria-labelledby="produse-title">
      <h2 className="sr-only" id="produse-title">
        {PRODUCTS_LABEL}
      </h2>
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
    <section className="svc wrap" id="servicii" ref={section}>
      <div className="svc__arches" aria-hidden="true">
        <span className="arch arch--v1" />
      </div>
      <Rise className="h2">
        <Mix text={SERVICES_TITLE} sans={1} />
      </Rise>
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

/* -------------------------------------------------------------- portfolio */

function Chip({ logo }: { logo: (typeof CLIENT_LOGOS)[number] }) {
  return (
    <li className={`chip${logo.tall ? ' is-tall' : ''}${logo.plate === 'dark' ? ' is-dark' : ''}`}>
      <img src={logo.src} width={logo.srcW} height={logo.srcH} alt={logo.name} loading="lazy" decoding="async" />
    </li>
  )
}

function CaseRow({ item }: { item: (typeof CASE_STUDIES)[number] }) {
  const ref = useScrollVar<HTMLLIElement>('--p')
  return (
    <li className={`case case--${item.key}`} ref={ref}>
      {/* The live route is /proiecte/<key> (src/site/cases.ts → caseSlug). */}
      <a className="case__link" href={`${SITE}/proiecte/${item.key}`}>
        <div className="case__arch" aria-hidden="true">
          <div className="case__sky" />
          <div className="case__plate">
            {item.logo ? (
              <img src={item.logo} width={item.logoSize?.[0]} height={item.logoSize?.[1]} alt="" loading="lazy" decoding="async" />
            ) : (
              <span>{item.initials}</span>
            )}
          </div>
        </div>
        <div className="case__body">
          <p className="kicker">{item.sector}</p>
          <h3 className="case__title">
            <Mix text={item.title} by=", " />
          </h3>
          <p className="case__summary">{item.summary}</p>
          <span className="textlink">
            {PORTFOLIO.caseCta}
            <Arrow />
          </span>
        </div>
      </a>
    </li>
  )
}

function Portfolio() {
  const clients = useScrollVar<HTMLDivElement>('--p')
  const reversed = [...CLIENT_LOGOS].reverse()
  return (
    <section className="pf" id="portofoliu">
      <div className="wrap">
        <Rise className="h2">
          <Mix text={PORTFOLIO.title} sans={1} />
        </Rise>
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

      <ol className="cases wrap">
        {CASE_STUDIES.map((item) => (
          <CaseRow key={item.key} item={item} />
        ))}
      </ol>

      <div className="pf__more wrap">
        <a className="pill pill--line" href={`${SITE}/projects`}>
          {PORTFOLIO.all}
          <Arrow />
        </a>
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
    <section className="stats" ref={ref}>
      <div className="stats__arches" aria-hidden="true">
        <span className="arch arch--s1" />
        <span className="arch arch--s2" />
      </div>
      <div className="wrap">
        <Rise className="h2">
          <Mix text={STATS_TITLE} by=", " />
        </Rise>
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
      <Rise className="h2 faq__title">
        <Mix text={FAQ_TITLE} sans={2} />
      </Rise>
      <ul className="faq__list">
        {FAQ.map((item, i) => (
          <FaqItem key={item.q} q={item.q} a={item.a} initiallyOpen={i === 1} />
        ))}
      </ul>
    </section>
  )
}

/* ------------------------------------------------------------------ final */

function Final() {
  const track = useScrollVar<HTMLElement>('--p', { start: 'top bottom', end: 'bottom bottom', rest: 1 })
  return (
    <section className="final" id="contact" ref={track}>
      <div className="final__stage">
        <div className="final__arch">
          <Scene className="final__sky" poster={<div className="sky sky--sun" />}>
            <Iridescence color={SUN} base={SUN_BASE} blend={0.36} speed={0.28} amplitude={0} timeOffset={91} />
          </Scene>
        </div>
        <div className="final__body">
          <h2 className="final__title">
            <Mix text={FINAL.title} sans={2} />
          </h2>
          <p className="final__text">{FINAL.text}</p>
          <a className="pill pill--ink" href={CONTACT_HREF}>
            {FINAL.button}
            <Arrow />
          </a>
        </div>
      </div>
    </section>
  )
}

/* ----------------------------------------------------------------- footer */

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
      <div className="footer__top wrap">
        <img className="footer__mark" src="/brand/applexium-horizontal.png" width="726" height="180" alt="Applexium" loading="lazy" />
        <nav className="footer__cols" aria-label="Footer">
          <div>
            <p className="kicker">{PRODUCTS_LABEL}</p>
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
                <a href={`${SITE}/team`}>{ro.nav.team}</a>
              </li>
              <li>
                <a href={`${SITE}/projects`}>{ro.nav.portfolio}</a>
              </li>
              <li>
                <a href={CONTACT_HREF}>{ro.nav.contact}</a>
              </li>
            </ul>
          </div>
          <div>
            <p className="kicker">{FOOTER.legalHeading}</p>
            <ul>
              {FOOTER.legal.map((label, i) => (
                <li key={label}>
                  <a href={`${SITE}/${LEGAL_SLUGS[i]}`}>{label}</a>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="kicker">{ro.nav.contact}</p>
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
        {ro.nav.skip}
      </a>
      <Nav />
      <main id="main">
        <Hero />
        <Manifesto />
        <Products />
        <Services />
        <Portfolio />
        <Stats />
        <Faq />
        <Final />
      </main>
      <Footer />
      <div className="grain" aria-hidden="true" />
    </>
  )
}
