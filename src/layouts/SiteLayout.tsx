import { Outlet } from 'react-router-dom'
import { CookieNotice } from '../components/CookieNotice'
import { Cursor } from '../components/Cursor'
import { EmmiWidget } from '../components/EmmiWidget'
import { Footer } from '../components/Footer'
import { Nav } from '../components/Nav'
import { t, useLang } from '../i18n'
import { LenisProvider } from '../motion/LenisProvider'
import { PageTransition } from '../motion/PageTransition'
import '../styles/layout.css'

export default function SiteLayout() {
  const lang = useLang()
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
      {/* The live Emmi agent on every page, injected after `load` — see the
          component for the timing and teardown rules. */}
      <EmmiWidget />
      <CookieNotice />
    </LenisProvider>
  )
}
