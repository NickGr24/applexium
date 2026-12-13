/**
 * React Bits · ImageTrail (Animations, variant 1), ported.
 *
 * Kept: the mechanism — a pool of plates, a pointer position eased toward the
 * real one (`cache`), and every `threshold` px of travel the next plate is
 * dropped at the eased point, glides to the pointer and lets go.
 *
 * Changed for Galerie: the pool shows whichever logo the hovered row owns
 * (plates are client marks, so they only translate and scale uniformly, never
 * bend); one lead plate stays with the cursor while a row is hovered so the
 * mark is readable at rest; the loop runs on the GSAP ticker only while the
 * pointer is inside the list instead of a permanent rAF; one easing curve.
 */
import { useEffect, useRef } from 'react'
import { easeOut, gsap, useReducedMotion } from '../../shared/motion'

export type TrailLogo = { src: string; w: number; h: number; plate: 'light' | 'dark'; tall: boolean }

const POOL = 6
const THRESHOLD = 72

function dress(el: HTMLElement, logo: TrailLogo) {
  const img = el.firstElementChild as HTMLImageElement
  if (img.getAttribute('src') !== logo.src) {
    img.width = logo.w
    img.height = logo.h
    img.src = logo.src
  }
  el.classList.toggle('is-dark', logo.plate === 'dark')
  el.classList.toggle('is-tall', logo.tall)
}

/**
 * `host` is the list the pointer moves over; `logoAt` resolves the row under
 * the pointer to its mark (or null where there is none).
 */
export default function LogoTrail({
  host,
  logoAt,
  seed,
}: {
  host: React.RefObject<HTMLElement | null>
  logoAt: (target: Element) => TrailLogo | null
  /** What the pool holds before the first hover (the plates are transparent
   * until then; this only keeps every <img> a real image). */
  seed: TrailLogo
}) {
  const box = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()

  useEffect(() => {
    const list = host.current
    const el = box.current
    if (!list || !el || reduced) return
    if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return

    const lead = el.querySelector<HTMLElement>('.trail__lead')!
    const plates = Array.from(el.querySelectorAll<HTMLElement>('.trail__ghost'))
    const mouse = { x: 0, y: 0 }
    const cache = { x: 0, y: 0 }
    const dropped = { x: 0, y: 0 }
    let index = 0
    let z = 1
    let current: TrailLogo | null = null
    let running = false
    const leadX = gsap.quickTo(lead, 'x', { duration: 0.55, ease: easeOut })
    const leadY = gsap.quickTo(lead, 'y', { duration: 0.55, ease: easeOut })

    const local = (e: PointerEvent) => {
      const rect = list.getBoundingClientRect()
      mouse.x = e.clientX - rect.left
      mouse.y = e.clientY - rect.top
    }

    const drop = () => {
      if (!current) return
      index = (index + 1) % POOL
      const plate = plates[index]
      dress(plate, current)
      gsap.killTweensOf(plate)
      gsap
        .timeline()
        .fromTo(
          plate,
          { opacity: 0.9, scale: 1, zIndex: ++z, x: cache.x, y: cache.y },
          { duration: 0.5, ease: easeOut, x: mouse.x, y: mouse.y },
          0,
        )
        .to(plate, { duration: 0.6, ease: easeOut, opacity: 0, scale: 0.72 }, 0.42)
    }

    const tick = () => {
      cache.x += (mouse.x - cache.x) * 0.1
      cache.y += (mouse.y - cache.y) * 0.1
      if (Math.hypot(mouse.x - dropped.x, mouse.y - dropped.y) > THRESHOLD) {
        drop()
        dropped.x = mouse.x
        dropped.y = mouse.y
      }
    }

    const show = (logo: TrailLogo | null) => {
      if (logo === current) return
      current = logo
      if (logo) {
        dress(lead, logo)
        gsap.to(lead, { opacity: 1, scale: 1, duration: 0.5, ease: easeOut, overwrite: 'auto' })
      } else {
        gsap.to(lead, { opacity: 0, scale: 0.8, duration: 0.4, ease: easeOut, overwrite: 'auto' })
      }
    }

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      local(e)
      if (!running) {
        running = true
        cache.x = dropped.x = mouse.x
        cache.y = dropped.y = mouse.y
        gsap.set(lead, { x: mouse.x, y: mouse.y })
        gsap.ticker.add(tick)
      }
      leadX(mouse.x)
      leadY(mouse.y)
      show(logoAt(e.target as Element))
    }
    const onLeave = () => {
      show(null)
      if (running) {
        running = false
        gsap.ticker.remove(tick)
      }
    }

    gsap.set(lead, { opacity: 0, scale: 0.8 })
    list.addEventListener('pointermove', onMove)
    list.addEventListener('pointerleave', onLeave)
    return () => {
      list.removeEventListener('pointermove', onMove)
      list.removeEventListener('pointerleave', onLeave)
      gsap.ticker.remove(tick)
      gsap.killTweensOf([lead, ...plates])
    }
  }, [host, logoAt, reduced])

  return (
    <div className="trail" ref={box} aria-hidden="true">
      {Array.from({ length: POOL }, (_, i) => (
        <div className="trail__plate trail__ghost" key={i}>
          <img src={seed.src} width={seed.w} height={seed.h} alt="" decoding="async" loading="lazy" />
        </div>
      ))}
      <div className="trail__plate trail__lead">
        <img src={seed.src} width={seed.w} height={seed.h} alt="" decoding="async" loading="lazy" />
      </div>
    </div>
  )
}
