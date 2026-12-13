import { useLayoutEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import type Lenis from 'lenis'
import { CURTAIN_SECONDS } from './firstLoad'
import { easeOut, gsap } from './gsap'
import { useLenis } from './LenisProvider'
import { useReducedMotion } from './useReducedMotion'

type Phase = 'idle' | 'cover' | 'reveal'

/**
 * Cancellation handle for one `scrollToRouteTarget` retry chain — created
 * fresh per effect run (one per navigation) in `PageTransition` below, and
 * torn down in that effect's own cleanup. Without this, a chain still
 * mid-retry when a *second* navigation starts before the first target ever
 * appears (e.g. two hash links clicked in quick succession, faster than the
 * ~1s retry budget) would keep polling with the *first* navigation's stale
 * hash and could scroll the second page out from under the visitor once its
 * own target finally mounts.
 */
type ScrollToken = { cancelled: boolean; timeoutId: ReturnType<typeof setTimeout> | null }

/**
 * Scrolls to the new location's #hash target once the curtain's midpoint
 * hides the viewport, or snaps to the top when there is no hash. A plain
 * full page load already lands on a #hash target for free (the browser's
 * own fragment navigation, against the SSR-rendered markup — every section
 * id is real, server-rendered HTML, never conditionally mounted), but a
 * client-side route change is React Router navigating in place: nothing
 * scrolls anywhere on its own, which is why e.g. a "#servicii" link in
 * Nav.tsx clicked from another page used to land at the top of the home
 * page instead of the services section. Retries briefly rather than once,
 * since the target section can still be behind a Suspense boundary for a
 * lazy route chunk that hasn't resolved yet the instant the curtain's
 * midpoint fires.
 */
function scrollToRouteTarget(hash: string, token: ScrollToken, lenis: Lenis | null, attempt = 0) {
  if (token.cancelled) return
  // Through Lenis when it runs, so an eased scroll still in flight is dropped
  // instead of carrying the new page back toward the old position.
  if (!hash) {
    if (lenis) lenis.scrollTo(0, { immediate: true, force: true })
    else window.scrollTo(0, 0)
    return
  }
  const id = decodeURIComponent(hash.slice(1))
  const target = document.getElementById(id)
  if (target) {
    if (lenis) lenis.scrollTo(target, { immediate: true, force: true })
    else target.scrollIntoView({ behavior: 'auto', block: 'start' })
    return
  }
  // ~1s of retries (20 x 50ms) before giving up quietly — a stale/typo'd
  // hash just leaves scroll wherever the curtain left it, rather than
  // polling forever. The scheduled id is stashed on the token so the owning
  // effect's cleanup can clear it outright, not just rely on the
  // `cancelled` check above (which still stops it from *doing* anything,
  // but leaves a dead timer ticking otherwise).
  if (attempt < 20) {
    token.timeoutId = setTimeout(() => scrollToRouteTarget(hash, token, lenis, attempt + 1), 50)
  }
}

/**
 * The curtain between two pages: on every route change a wall with an arched
 * leading edge rises over the viewport, the scroll snaps to 0 (or to the new
 * URL's #hash target, see `scrollToRouteTarget` above) behind it, and it
 * leaves upward. Styles: `.curtain` in layout.css.
 *
 * Contract (unchanged by the restyle): children always render — the SSG
 * output never depends on the curtain's runtime state, and at rest it sits
 * below the viewport hiding nothing; it never plays on first paint; under
 * reduced motion there is no curtain, only the scroll reset; `data-phase`
 * is `idle` | `cover` | `reveal`.
 */
export function PageTransition({ children }: { children: React.ReactNode }) {
  const { key, hash } = useLocation()
  const overlayRef = useRef<HTMLDivElement>(null)
  const reducedMotion = useReducedMotion()
  const lenis = useLenis()
  const lenisRef = useRef(lenis)
  lenisRef.current = lenis
  const isFirstRender = useRef(true)
  const [phase, setPhase] = useState<Phase>('idle')

  useLayoutEffect(() => {
    // The curtain only plays between navigations, never on first paint.
    if (isFirstRender.current) {
      isFirstRender.current = false
      return
    }

    // Fresh per navigation (per effect run) — see ScrollToken's own doc
    // comment for why a still-pending retry chain from a *previous*
    // navigation needs to be cancellable rather than left to run to
    // completion against a now-stale hash.
    const scrollToken: ScrollToken = { cancelled: false, timeoutId: null }
    const cancelScroll = () => {
      scrollToken.cancelled = true
      if (scrollToken.timeoutId !== null) clearTimeout(scrollToken.timeoutId)
    }

    if (reducedMotion) {
      scrollToRouteTarget(hash, scrollToken, lenisRef.current)
      return cancelScroll
    }

    const overlay = overlayRef.current
    if (!overlay) return

    // The wall is taller than the viewport by its two curved ends: it rises
    // from just below (yPercent 100) to cover (0), then leaves above (-100).
    const tl = gsap.timeline({
      onStart: () => setPhase('cover'),
      onComplete: () => setPhase('idle'),
    })
    tl.set(overlay, { y: 0, yPercent: 100 })
      .to(overlay, { yPercent: 0, duration: CURTAIN_SECONDS, ease: easeOut })
      .call(() => {
        scrollToRouteTarget(hash, scrollToken, lenisRef.current)
        setPhase('reveal')
      })
      .to(overlay, { yPercent: -100, duration: 0.7, ease: easeOut }, '+=0.05')
      .set(overlay, { y: 0, yPercent: 100 })

    return () => {
      tl.kill()
      gsap.set(overlay, { y: 0, yPercent: 100 })
      cancelScroll()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  return (
    <>
      <div ref={overlayRef} className="curtain" data-phase={phase} aria-hidden="true">
        <img src="/brand/applexium-symbol.png" alt="" width={381} height={351} className="curtain__symbol" />
      </div>
      {children}
    </>
  )
}
