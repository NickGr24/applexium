import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { type Lang, localePath, t, useLang } from '../i18n'
import { easeOut, gsap } from '../motion/gsap'
import { useLenis } from '../motion/LenisProvider'
import { useReducedMotion } from '../motion/useReducedMotion'
import { ArrowSwap, Pill } from './Pill'

// Viewport width minus the html element's own content width, i.e. the
// scrollbar's footprint — cached at module scope since it can't change
// during a session and every open of the mobile menu would otherwise force
// the same layout read again.
let cachedScrollbarWidth: number | null = null
function scrollbarWidth(): number {
  if (cachedScrollbarWidth === null) {
    cachedScrollbarWidth = window.innerWidth - document.documentElement.clientWidth
  }
  return cachedScrollbarWidth
}

type NavLink =
  | { kind: 'anchor'; hash: string; label: string }
  | { kind: 'page'; slug: string; label: string }

function navLinks(lang: Lang): NavLink[] {
  return [
    { kind: 'anchor', hash: 'produse', label: t(lang, 'nav.products') },
    { kind: 'anchor', hash: 'servicii', label: t(lang, 'nav.services') },
    { kind: 'page', slug: 'projects', label: t(lang, 'nav.portfolio') },
    { kind: 'page', slug: 'team', label: t(lang, 'nav.team') },
    { kind: 'page', slug: 'contacts', label: t(lang, 'nav.contact') },
  ]
}

// Derives the slug of the page currently being viewed from the pathname, so
// the RO/EN switcher can point at the mirror of *this* page rather than
// always going back home.
function currentSlug(lang: Lang, pathname: string): string {
  const stripped = lang === 'en' ? pathname.replace(/^\/en(?=\/|$)/, '') : pathname
  return stripped.replace(/^\//, '').replace(/\/$/, '')
}

/**
 * The site's navigation, fixed over every page. At the top of a page it is
 * nearly invisible — a mark and plain words on the wall; once the page has
 * moved, the mark and the links carry their own piece of wall (pills) and the
 * primary action appears; it leaves on the way down and returns on the way
 * up. Under 860px the links move into a full-screen menu.
 *
 * Links are real routes (`localePath`). The two section links point at the
 * home page's anchors: on the home page they are in-page anchors (eased by
 * Lenis), elsewhere a navigation to `/#id`. The language switcher is a real
 * navigation to the mirror of the current page.
 *
 * Menu a11y: the toggle carries `aria-expanded`/`aria-controls`; the closed
 * menu is `inert`; Escape closes it and returns focus to the toggle; it
 * closes on every route change; while open the page behind is locked
 * (`html.nav-menu-open` + Lenis stopped).
 */
export function Nav() {
  const lang = useLang()
  const location = useLocation()
  const reduced = useReducedMotion()
  const lenis = useLenis()
  const [scrolled, setScrolled] = useState(false)
  const [hidden, setHidden] = useState(false)
  const [open, setOpen] = useState(false)
  const menu = useRef<HTMLDivElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    let last = window.scrollY
    const onScroll = () => {
      const y = window.scrollY
      setScrolled(y > 40)
      setHidden(y > last && y > 320)
      last = y
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Close the menu whenever the route changes.
  useEffect(() => {
    setOpen(false)
  }, [location.pathname])

  // Locks the page behind the open menu: `overflow: hidden` (layout.css)
  // plus a right-padding compensation for the scrollbar's width, and Lenis
  // paused — it intercepts wheel events itself and would keep moving the
  // page under the menu otherwise.
  useEffect(() => {
    const html = document.documentElement
    html.classList.toggle('nav-menu-open', open)
    if (open) {
      html.style.setProperty('--scrollbar-comp', `${scrollbarWidth()}px`)
      lenis?.stop()
    } else {
      lenis?.start()
    }
  }, [open, lenis])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setOpen(false)
      toggle.current?.focus()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  // The menu's lines rise one after another as it opens.
  useEffect(() => {
    const el = menu.current
    if (!open || reduced || !el) return
    const items = el.querySelectorAll('.menu__nav a, .menu__foot > *')
    const tween = gsap.from(items, { y: 36, opacity: 0, duration: 0.8, stagger: 0.05, delay: 0.15, ease: easeOut })
    return () => {
      tween.kill()
      gsap.set(items, { clearProps: 'transform,opacity' })
    }
  }, [open, reduced])

  const links = navLinks(lang)
  const slug = currentSlug(lang, location.pathname)
  const home = localePath(lang, '')
  const onHome = slug === ''

  const item = (link: NavLink, onClick?: () => void) =>
    link.kind === 'anchor' && onHome ? (
      <a key={link.label} href={`#${link.hash}`} onClick={onClick}>
        {link.label}
      </a>
    ) : (
      <Link
        key={link.label}
        to={link.kind === 'anchor' ? `${home}#${link.hash}` : localePath(lang, link.slug)}
        onClick={onClick}
      >
        {link.label}
      </Link>
    )

  const langSwitch = (
    <div className="lang" role="group" aria-label="RO / EN">
      {(['ro', 'en'] as const).map((l) => (
        <Link key={l} to={localePath(l, slug)} hrefLang={l} lang={l} aria-current={l === lang ? 'true' : undefined}>
          {l.toUpperCase()}
        </Link>
      ))}
    </div>
  )

  return (
    <>
      <header className={`nav${hidden && !open ? ' is-hidden' : ''}${scrolled ? ' is-scrolled' : ''}`}>
        <Link to={home} className="nav__brand" aria-label="Applexium">
          {/* In the fixed nav from the very first frame: fetchPriority asks
              for it ahead of same-priority resources discovered later. */}
          <img src="/brand/applexium-horizontal.png" alt="" width={726} height={180} fetchPriority="high" />
        </Link>

        <nav className="nav__links" aria-label={t(lang, 'nav.primary')}>
          {links.map((link) => item(link))}
          {langSwitch}
          <Link className="nav__cta" to={localePath(lang, 'contacts')}>
            {t(lang, 'cta.consult')}
            <ArrowSwap />
          </Link>
        </nav>

        <button
          ref={toggle}
          type="button"
          className="nav__toggle"
          aria-label={t(lang, open ? 'nav.menuClose' : 'nav.menuOpen')}
          aria-expanded={open}
          aria-controls="menu"
          onClick={() => setOpen((v) => !v)}
        >
          <span />
          <span />
        </button>
      </header>

      <div id="menu" ref={menu} className={`menu${open ? ' is-open' : ''}`} inert={!open}>
        <nav className="menu__nav" aria-label={t(lang, 'nav.primary')}>
          {links.map((link) => item(link, () => setOpen(false)))}
        </nav>
        <div className="menu__foot">
          <Pill href={localePath(lang, 'contacts')} onClick={() => setOpen(false)}>
            {t(lang, 'cta.consult')}
          </Pill>
          {langSwitch}
        </div>
      </div>
    </>
  )
}
