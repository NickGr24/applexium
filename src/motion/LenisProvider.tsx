import Lenis from 'lenis'
import { createContext, useContext, useEffect, useState } from 'react'
import { gsap, ScrollTrigger } from './gsap'

// Exposes the live Lenis instance (or null: SSR, prefers-reduced-motion, or
// not yet mounted) to anything that needs to stop/start smooth-scroll
// itself — e.g. Nav's mobile menu, which shouldn't let the page scroll
// underneath it while open. `null` is a legitimate, common value here, not
// just a loading state, so consumers must treat it as optional.
const LenisContext = createContext<Lenis | null>(null)

export function useLenis(): Lenis | null {
  return useContext(LenisContext)
}

/**
 * Smooth-scroll wiring for the whole site — the ONE Lenis instance, driven by
 * the GSAP ticker and feeding ScrollTrigger. Mounted once by SiteLayout.
 *
 * - Skipped entirely under prefers-reduced-motion: native scrolling stays
 *   untouched and `useLenis()` returns null throughout.
 * - In-page anchors (`<a href="#id">`) ease to their target through Lenis
 *   instead of jumping, and do not count as a navigation (no page
 *   transition). Links to another page's anchor are `<Link to="/path#id">`
 *   and are handled by PageTransition.
 * - Scroll geometry is measured again once the web fonts are in: the display
 *   faces arrive after first layout and change every line break.
 *
 * Reads window/matchMedia only inside effects, so it never runs during SSG.
 */
export function LenisProvider({ children }: { children: React.ReactNode }) {
  const [lenis, setLenis] = useState<Lenis | null>(null)

  useEffect(() => {
    let alive = true
    document.fonts?.ready.then(() => alive && ScrollTrigger.refresh())

    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return () => {
        alive = false
      }
    }

    const instance = new Lenis({ lerp: 0.12 })
    instance.on('scroll', ScrollTrigger.update)
    setLenis(instance)

    const raf = (time: number) => instance.raf(time * 1000)
    gsap.ticker.add(raf)
    gsap.ticker.lagSmoothing(0)

    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const a = (e.target as HTMLElement).closest?.<HTMLAnchorElement>('a[href^="#"]')
      const hash = a?.getAttribute('href')
      if (!hash || hash.length < 2) return
      const target = document.getElementById(decodeURIComponent(hash.slice(1)))
      if (!target) return
      e.preventDefault()
      // `force`: the mobile menu stops Lenis while open, and its links close
      // it in the same click.
      instance.scrollTo(target, { offset: 0, force: true })
      history.replaceState(history.state, '', hash)
    }
    document.addEventListener('click', onClick)

    return () => {
      alive = false
      document.removeEventListener('click', onClick)
      gsap.ticker.remove(raf)
      instance.destroy()
      setLenis(null)
    }
  }, [])

  return <LenisContext.Provider value={lenis}>{children}</LenisContext.Provider>
}
