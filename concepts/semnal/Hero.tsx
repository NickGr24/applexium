import { lazy, useEffect, useRef, useState } from 'react'
import { CLIENT_LOGOS, CONTACT_HREF, HERO, NAV } from '../shared/content'
import { Scene, useNearViewport, usePointerVars, useScrollVar } from '../shared/motion'
import { UI } from './extra'

const DotGrid = lazy(() => import('./bits/DotGrid'))

export function Arrow() {
  return (
    <svg className="arrow" viewBox="0 0 12 12" aria-hidden="true">
      <path d="M2 10 10 2M3.5 2H10v6.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  )
}

/* ------------------------------------------------------------------ nav */

export function Nav() {
  const ref = useRef<HTMLElement | null>(null)
  const [open, setOpen] = useState(false)

  // Solid ink bar once the hero is behind; out of the way while reading down,
  // back on the first scroll up.
  useEffect(() => {
    const el = ref.current
    if (!el) return
    let last = scrollY
    const onScroll = () => {
      const y = scrollY
      el.dataset.solid = String(y > innerHeight * 0.55)
      el.dataset.hidden = String(y > last && y > innerHeight * 0.9)
      last = y
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <header ref={ref} className="nav" data-open={open}>
      <a className="nav__brand" href="#top" aria-label="Applexium">
        <img src="/brand/applexium-horizontal.png" alt="" width={726} height={180} />
      </a>
      <nav className="nav__links" aria-label={UI.navLabel}>
        {NAV.map((item) => (
          <a key={item.label} href={item.href}>
            {item.label}
          </a>
        ))}
      </nav>
      <button
        type="button"
        className="nav__toggle"
        aria-expanded={open}
        aria-controls="meniu"
        aria-label={open ? UI.menuClose : UI.menuOpen}
        onClick={() => setOpen((v) => !v)}
      >
        <span />
        <span />
      </button>
      <div id="meniu" className="menu" inert={!open}>
        <nav aria-label={UI.navLabel}>
          {NAV.map((item) => (
            <a key={item.label} className="d" href={item.href} onClick={() => setOpen(false)}>
              {item.label}
            </a>
          ))}
        </nav>
        <a className="pill" href={CONTACT_HREF}>
          {HERO.primary}
          <Arrow />
        </a>
      </div>
    </header>
  )
}

/* ----------------------------------------------------------------- hero */

/** Rendered twice: once as the page, once as the paper-and-cobalt negative
 * that only shows through the disc (`ghost`: no heading, nothing focusable). */
function HeroContent({ ghost = false }: { ghost?: boolean }) {
  const Title = ghost ? 'p' : 'h1'
  return (
    <>
      <div className="hero__arc" />
      <div className="hero__content">
        <Title className="hero__title d">
          {HERO.lines[0]} {HERO.lines[1]} <span className="hero__turn">{HERO.lines[2]}</span>
        </Title>
        <div className="hero__band">
          <p className="hero__sub">{HERO.sub}</p>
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
    </>
  )
}

function Ticker() {
  const [ref, near] = useNearViewport<HTMLDivElement>('0px')
  const set = (hidden: boolean) => (
    <ul className="ticker__set" aria-hidden={hidden || undefined}>
      {CLIENT_LOGOS.map((c) => (
        <li key={c.name} className={c.plate === 'dark' ? 'is-dark' : undefined} data-tall={c.tall}>
          <img
            src={c.heroSrc ?? c.src}
            width={c.w ?? c.srcW}
            height={c.h ?? c.srcH}
            alt={hidden ? '' : c.name}
            decoding="async"
          />
        </li>
      ))}
    </ul>
  )
  return (
    <div ref={ref} className="ticker" data-live={near}>
      <p className="ticker__label">{HERO.trusted}</p>
      <div className="ticker__track">
        {set(false)}
        {set(true)}
      </div>
    </div>
  )
}

export function Hero() {
  const heroRef = usePointerVars<HTMLElement>()
  const stageRef = useScrollVar<HTMLDivElement>('--p', { start: 'top top', end: 'bottom top', rest: 0 })

  return (
    <section ref={heroRef} className="hero" id="top">
      <div ref={stageRef} className="hero__stage">
        <Scene className="hero__dots" poster={<div className="hero__dots-poster" />} margin="0px">
          <DotGrid />
        </Scene>
        <div className="hero__layer">
          <HeroContent />
        </div>
        <div className="hero__layer hero__layer--inv" aria-hidden="true" inert>
          <HeroContent ghost />
        </div>
      </div>
      <Ticker />
    </section>
  )
}
