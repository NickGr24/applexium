import { lazy, type RefObject, Suspense, useEffect, useRef, useState } from 'react'
import { useNearViewport } from '../motion/useNearViewport'
import type { GalleryApi } from './CircularGalleryCanvas'
import { graphicsTier } from './graphicsTier'

export type { GalleryApi }

// Dynamic import only: keeps `ogl` out of whatever chunk imports this.
const CircularGalleryCanvas = lazy(() =>
  import('./CircularGalleryCanvas').then((m) => ({ default: m.CircularGalleryCanvas })),
)

/**
 * Whether the bending gallery may run here: WebGL2, no reduced motion, and a
 * fine pointer (the band is a drag surface; on touch the linked list beside
 * it is the whole experience). False on the server and until mounted, so the
 * server HTML is always the list alone.
 */
export function useGalleryLive(): boolean {
  const [live, setLive] = useState(false)
  useEffect(() => {
    setLive(graphicsTier() !== 'static' && matchMedia('(hover: hover) and (pointer: fine)').matches)
  }, [])
  return live
}

/**
 * The bending band of plates (React Bits CircularGallery, OGL): drag it, and
 * the page's own scroll pushes it too. Render it only when `useGalleryLive()`
 * is true, next to a real, linked list of the same items — the band is
 * `aria-hidden` decoration, and that list IS its poster / fallback.
 *
 * Props
 *  - `draw`      returns one <canvas> per plate; called once, when the band
 *                first nears the viewport. Pass a stable function.
 *  - `api`       ref that receives `{ goTo(index), nudge(delta) }` while the
 *                canvas is mounted (drive it from the list's hover / focus)
 *  - `onActive`  called with the index of the plate at the centre
 *  - `className` sizes the band (give it a height)
 *
 * Like every scene: nothing loads before `window.load`, the canvas mounts
 * only near the viewport and is unmounted (context released) away from it.
 */
export function CircularGalleryBand({
  draw,
  api,
  onActive,
  className = '',
}: {
  draw: () => Promise<HTMLCanvasElement[]>
  api: RefObject<GalleryApi | null>
  onActive?: (index: number) => void
  className?: string
}) {
  const [band, near] = useNearViewport<HTMLDivElement>('60% 0px')
  const [loaded, setLoaded] = useState(false)
  const [plates, setPlates] = useState<HTMLCanvasElement[] | null>(null)
  const asked = useRef(false)

  useEffect(() => {
    if (document.readyState === 'complete') {
      setLoaded(true)
      return
    }
    const onLoad = () => setLoaded(true)
    window.addEventListener('load', onLoad, { once: true })
    return () => window.removeEventListener('load', onLoad)
  }, [])

  // The plates are drawn once, the first time the band is close. The
  // promise outlives a `near` flip, so only unmount may drop its result.
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])
  useEffect(() => {
    if (!near || !loaded || asked.current) return
    asked.current = true
    draw().then((next) => mounted.current && setPlates(next))
  }, [near, loaded, draw])

  // The page's own scroll pushes the band, so it travels as you pass it.
  useEffect(() => {
    let last = window.scrollY
    const onScroll = () => {
      const y = window.scrollY
      api.current?.nudge(y - last)
      last = y
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [api])

  return (
    <div className={`gallery-band ${className}`} ref={band} data-cursor-drag aria-hidden="true">
      {plates && near ? (
        <Suspense fallback={null}>
          <CircularGalleryCanvas plates={plates} api={api} onActive={onActive} />
        </Suspense>
      ) : null}
    </div>
  )
}
