/**
 * Cursor-proximity weight on the hero headline — the React Bits
 * `VariableProximity` idea, rebuilt on the GSAP ticker because the stock
 * component depends on `motion`. Letters near the pointer gain weight, as if
 * the filament were passing over them.
 *
 * Each character is an inline-block with its width frozen in `em`, so a
 * heavier glyph grows in place instead of pushing its neighbours and
 * re-wrapping the line every frame. Nothing runs on touch, under reduced
 * motion, while the headline is off screen, or while the pointer is still.
 */
import gsap from 'gsap'
import { SplitText } from 'gsap/SplitText'

gsap.registerPlugin(SplitText)

const REST = 300
const PEAK = 640
const RADIUS = 230

export function attachProximity(
  root: HTMLElement,
  /** Current scroll-parallax offset of the headline in px (it is translated
   * by CSS, which the cached glyph centres do not know about). */
  shift: () => number,
): () => void {
  const fine = matchMedia('(pointer: fine)').matches
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  if (!fine || reduced) return () => {}

  const targets = Array.from(root.querySelectorAll<HTMLElement>('[data-split]'))
  const split = new SplitText(targets, { type: 'words,chars', aria: 'none' })
  const chars = split.chars as HTMLElement[]

  let centres: { x: number; y: number }[] = []
  let weights = new Array<number>(chars.length).fill(REST)

  const freeze = () => {
    // Widths first (at rest weight), then centres in document coordinates.
    for (const el of chars) {
      el.style.width = ''
      el.style.fontVariationSettings = ''
    }
    weights = weights.fill(REST)
    const size = parseFloat(getComputedStyle(root).fontSize) || 16
    const widths = chars.map((el) => el.getBoundingClientRect().width)
    chars.forEach((el, i) => {
      el.style.width = `${(widths[i] / size).toFixed(4)}em`
      el.style.textAlign = 'center'
    })
    const offset = shift()
    centres = chars.map((el) => {
      const r = el.getBoundingClientRect()
      return { x: r.left + r.width / 2 + scrollX, y: r.top + r.height / 2 + scrollY - offset }
    })
  }

  let px = -9999
  let py = -9999
  let dirty = false
  let visible = true
  let settled = true

  const onMove = (e: PointerEvent) => {
    px = e.clientX + scrollX
    py = e.clientY + scrollY
    dirty = true
  }

  const tick = () => {
    if (!visible || (!dirty && settled)) return
    dirty = false
    settled = true
    const offset = shift()
    for (let i = 0; i < chars.length; i++) {
      const c = centres[i]
      if (!c) continue
      const d = Math.hypot(px - c.x, py - (c.y + offset))
      const f = d >= RADIUS ? 0 : (1 - d / RADIUS) ** 2
      const target = REST + (PEAK - REST) * f
      const next = weights[i] + (target - weights[i]) * 0.18
      if (Math.abs(target - next) > 0.5) settled = false
      const rounded = Math.round(next)
      if (rounded !== Math.round(weights[i])) {
        chars[i].style.fontVariationSettings = rounded === REST ? '' : `"wght" ${rounded}`
      }
      weights[i] = next
    }
  }

  const io = new IntersectionObserver(([entry]) => (visible = entry.isIntersecting))
  io.observe(root)
  const ro = new ResizeObserver(() => freeze())
  ro.observe(root)
  // Once the load choreography (lines rising) has finished.
  const late = window.setTimeout(freeze, 2600)
  document.fonts?.ready.then(freeze)

  window.addEventListener('pointermove', onMove, { passive: true })
  gsap.ticker.add(tick)

  return () => {
    window.clearTimeout(late)
    window.removeEventListener('pointermove', onMove)
    gsap.ticker.remove(tick)
    io.disconnect()
    ro.disconnect()
    split.revert()
  }
}
