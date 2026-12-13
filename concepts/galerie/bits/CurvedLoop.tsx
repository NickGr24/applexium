/**
 * React Bits · CurvedLoop (TextAnimations), ported.
 *
 * Kept: the technique — one SVG <textPath>, the phrase measured once and
 * repeated until it overruns the path, the loop made by wrapping startOffset
 * at one phrase length.
 *
 * Changed for Galerie: the path is not a fixed quadratic but whatever arch the
 * caller hands in (it follows a window while it opens), and nothing runs on a
 * timer: the offset is set from scroll through the imperative handle, so the
 * lettering only moves when the visitor does and costs nothing at rest or off
 * screen. The drag interaction is dropped — the wall itself is what is dragged.
 */
import { forwardRef, useEffect, useId, useImperativeHandle, useMemo, useRef, useState } from 'react'

export type CurvedLoopHandle = {
  /** `d` in the SVG's own pixel space; `offset` in px along the path. */
  set: (d: string, offset: number) => void
}

/** The outline of an arch standing on the floor: up the left jamb, over the
 * top, down the right one. `pad` moves the line outward from the opening. */
export function archPath(left: number, right: number, top: number, floor: number, pad = 0) {
  const l = left - pad
  const r = right + pad
  const t = top - pad
  const radius = (r - l) / 2
  const spring = Math.min(floor, t + radius)
  return `M ${l.toFixed(1)} ${floor.toFixed(1)} L ${l.toFixed(1)} ${spring.toFixed(1)} A ${radius.toFixed(1)} ${radius.toFixed(1)} 0 0 1 ${r.toFixed(1)} ${spring.toFixed(1)} L ${r.toFixed(1)} ${floor.toFixed(1)}`
}

const CurvedLoop = forwardRef<CurvedLoopHandle, { text: string; className?: string; span?: number }>(
  function CurvedLoop({ text: raw, className = '', span = 3600 }, handle) {
    const text = useMemo(() => `${raw.replace(/\s+$/, '')}  ·  `, [raw])
    const measureRef = useRef<SVGTextElement>(null)
    const textPathRef = useRef<SVGTextPathElement>(null)
    const pathRef = useRef<SVGPathElement>(null)
    const [spacing, setSpacing] = useState(0)
    const spacingRef = useRef(0)
    const last = useRef({ d: '', offset: 0 })
    const pathId = `rim-${useId().replace(/:/g, '')}`

    // The phrase is measured again once the display faces are in: a fallback
    // font gives a different length and the loop would visibly jump at the wrap.
    useEffect(() => {
      let alive = true
      const measure = () => {
        if (!alive || !measureRef.current) return
        const length = measureRef.current.getComputedTextLength()
        if (length > 0) {
          spacingRef.current = length
          setSpacing(length)
        }
      }
      measure()
      document.fonts?.ready.then(measure)
      return () => {
        alive = false
      }
    }, [text, className])

    const apply = () => {
      const s = spacingRef.current
      const { d, offset } = last.current
      if (d) pathRef.current?.setAttribute('d', d)
      if (!s || !textPathRef.current) return
      // Always start one phrase before the path so there is no gap at its foot.
      const wrapped = (((offset % s) + s) % s) - s
      textPathRef.current.setAttribute('startOffset', `${wrapped.toFixed(1)}px`)
    }

    useImperativeHandle(handle, () => ({
      set(d, offset) {
        last.current = { d, offset }
        apply()
      },
    }))

    useEffect(apply, [spacing])

    const repeats = spacing ? Math.min(40, Math.ceil(span / spacing) + 2) : 1
    const total = Array(repeats).fill(text).join('')

    return (
      <svg className={`rim ${className}`} aria-hidden="true" focusable="false">
        <text ref={measureRef} xmlSpace="preserve" className="rim__text" style={{ visibility: 'hidden' }}>
          {text}
        </text>
        <defs>
          <path ref={pathRef} id={pathId} fill="none" />
        </defs>
        {spacing > 0 && (
          <text xmlSpace="preserve" className="rim__text">
            <textPath ref={textPathRef} href={`#${pathId}`} xmlSpace="preserve">
              {total}
            </textPath>
          </text>
        )}
      </svg>
    )
  },
)

export default CurvedLoop
