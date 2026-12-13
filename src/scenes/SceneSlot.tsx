import { type ReactNode, Suspense, useEffect, useRef, useState } from 'react'
import { whenStageFree } from '../motion/stage'
import { graphicsTier, type GraphicsTier } from './graphicsTier'

/** What a slot hands its canvas: `lite` on touch / low-end devices (cut
 * cost), and the device pixel ratio that tier should render at. */
export type SceneQuality = { lite: boolean; dpr: number }

/**
 * Poster-first WebGL slot — the one gate every scene mounts through. Each
 * `*Background` wrapper is this plus its own `React.lazy` canvas.
 *
 * - `poster` is always rendered, permanently, under the canvas: it is the
 *   whole visual on the server, under reduced motion, without WebGL2, and
 *   until the first frame. Every call site must supply one.
 * - The canvas (the function child) mounts only when ALL of these hold: the
 *   tier is not `'static'`; `window.load` plus an idle moment have passed (a
 *   scene never competes with the first paint) and no watched move is
 *   playing (`motion/stage.ts`); and the slot is within `margin` of the
 *   viewport.
 * - It UNMOUNTS again when the slot leaves that margin, releasing its GL
 *   context. So only the scenes actually on screen hold a context — on a
 *   page with several windows, the one being looked at (two during a
 *   hand-over). Pinned by tests/scenes.test.tsx and tests/windows.test.tsx.
 *
 * Props: `poster`, `children: (quality) => ReactNode`, `className?` (added
 * to `.scene`, which fills its positioned parent), `margin?`
 * (IntersectionObserver rootMargin, default `'25% 0px'`), `tier?` (force a
 * tier; tests), `lite?: 'lite' | 'static'` — what touch / low-end devices
 * get: a cheaper canvas (default) or the poster only.
 */
export function SceneSlot({
  poster,
  children,
  className = '',
  margin = '25% 0px',
  tier,
  lite = 'lite',
}: {
  poster: ReactNode
  children: (quality: SceneQuality) => ReactNode
  className?: string
  margin?: string
  tier?: GraphicsTier
  lite?: 'lite' | 'static'
}) {
  const [resolved] = useState<GraphicsTier>(() => {
    const found = tier ?? graphicsTier()
    return found === 'lite' && lite === 'static' ? 'static' : found
  })
  const [near, setNear] = useState(false)
  const [ready, setReady] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (resolved === 'static') return
    const node = ref.current
    if (!node) return
    if (typeof IntersectionObserver === 'undefined') {
      setNear(true)
      return
    }
    const io = new IntersectionObserver(([entry]) => setNear(entry.isIntersecting), { rootMargin: margin })
    io.observe(node)
    return () => io.disconnect()
  }, [resolved, margin])

  useEffect(() => {
    if (resolved === 'static') return

    // After the idle moment, also wait out a move the visitor is watching
    // (motion/stage.ts): creating the GL context stalls a few frames.
    function idle(timeout: number): () => void {
      let cancelWait: (() => void) | undefined
      const go = () => {
        cancelWait = whenStageFree(() => setReady(true))
      }
      if (typeof requestIdleCallback === 'function') {
        const id = requestIdleCallback(go, { timeout })
        return () => {
          cancelIdleCallback(id)
          cancelWait?.()
        }
      }
      const id = window.setTimeout(go, 200)
      return () => {
        window.clearTimeout(id)
        cancelWait?.()
      }
    }

    // Already past `load` (a client-side route change): only a short idle
    // wait is worth having.
    if (document.readyState === 'complete') return idle(300)

    let cancel: (() => void) | undefined
    const onLoad = () => {
      cancel = idle(2000)
    }
    window.addEventListener('load', onLoad, { once: true })
    return () => {
      window.removeEventListener('load', onLoad)
      cancel?.()
    }
  }, [resolved])

  const isLite = resolved === 'lite'
  const dpr = isLite || typeof window === 'undefined' ? 1 : Math.min(window.devicePixelRatio || 1, 2)

  return (
    <div ref={ref} className={`scene${className ? ` ${className}` : ''}`} aria-hidden="true">
      <div className="scene__poster">{poster}</div>
      {resolved !== 'static' && ready && near ? (
        <div className="scene__canvas">
          <Suspense fallback={null}>{children({ lite: isLite, dpr })}</Suspense>
        </div>
      ) : null}
    </div>
  )
}
