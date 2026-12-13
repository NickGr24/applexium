import { useRef } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { CookieNotice } from '../components/CookieNotice'
import { Cursor } from '../components/Cursor'
import { EmmiWidget } from '../components/EmmiWidget'
import { Footer } from '../components/Footer'
import { Nav } from '../components/Nav'
import { SoundToggle } from '../components/SoundToggle'
import { t, useLang } from '../i18n'
import { endFirstLoad } from '../motion/firstLoad'
import { LenisProvider } from '../motion/LenisProvider'
import { PageTransition } from '../motion/PageTransition'
import '../styles/layout.css'

/**
 * The shell every page renders inside: skip link, nav, the page transition
 * around <main>, footer, and the site-wide floating pieces — custom cursor,
 * sound switch (bottom left), cookie notice and the Emmi widget's FAB
 * (bottom right). It persists across route changes.
 *
 * A page's own stylesheet is imported by its route module, and its last
 * section decides how the footer meets it: `main` keeps `--footer-rise` of
 * padding for the footer's curve to rise over, except when the page ends in
 * an armed <Corridor> (see layout.css).
 */
export default function SiteLayout() {
  const lang = useLang()
  // The first client-side route change ends the "server-painted" phase, so
  // pages mounted from now on play their entrances (motion/firstLoad.ts).
  // Done during render, before the new page's components mount.
  const { key } = useLocation()
  const firstKey = useRef(key)
  if (key !== firstKey.current) endFirstLoad()

  return (
    <LenisProvider>
      {/* Keyboard users' first Tab stop: jumps past the nav straight to the
          page content. Off-screen until focused (layout.css). */}
      <a className="skip-link" href="#main">
        {t(lang, 'nav.skip')}
      </a>
      <Nav />
      <PageTransition>
        <main id="main">
          <Outlet />
        </main>
      </PageTransition>
      <Footer />
      <Cursor />
      <SoundToggle />
      {/* The live Emmi agent on every page, injected after `load` — see the
          component for the timing and teardown rules. */}
      <EmmiWidget />
      <CookieNotice />
    </LenisProvider>
  )
}
