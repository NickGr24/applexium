/**
 * React Bits — Components/GlassSurface. The technique is the original: an SVG
 * filter (feImage displacement map → three feDisplacementMap passes, one per
 * colour channel with slightly different scales → screen-blended) applied as
 * `backdrop-filter: url(#…)`, so whatever is behind the surface is refracted
 * with a faint chromatic edge; where SVG backdrop filters are unsupported
 * (Safari, Firefox) it falls back to a plain frosted blur, as the original does.
 *
 * Changes: typed; the duplicated ResizeObserver effect is one; the surface
 * fills its positioned parent instead of taking a width/height; a `shape`
 * option draws the displacement map as a true arch (radius = half the width)
 * as well as a pill; colours live in lumina.css on the palette's variables.
 */
import { type ReactNode, useEffect, useId, useRef, useState } from 'react'

type Channel = 'R' | 'G' | 'B'

export default function GlassSurface({
  children,
  shape = 'pill',
  borderWidth = 0.07,
  brightness = 50,
  opacity = 0.93,
  blur = 11,
  displace = 0.5,
  distortionScale = -180,
  redOffset = 0,
  greenOffset = 10,
  blueOffset = 20,
  xChannel = 'R',
  yChannel = 'G',
  mixBlendMode = 'difference',
  className = '',
}: {
  children?: ReactNode
  shape?: 'pill' | 'arch'
  borderWidth?: number
  brightness?: number
  opacity?: number
  blur?: number
  displace?: number
  distortionScale?: number
  redOffset?: number
  greenOffset?: number
  blueOffset?: number
  xChannel?: Channel
  yChannel?: Channel
  mixBlendMode?: string
  className?: string
}) {
  const uid = useId().replace(/:/g, '-')
  const filterId = `glass-filter-${uid}`
  const redGradId = `red-grad-${uid}`
  const blueGradId = `blue-grad-${uid}`

  const containerRef = useRef<HTMLDivElement | null>(null)
  const feImageRef = useRef<SVGFEImageElement | null>(null)
  const [svgBackdrop, setSvgBackdrop] = useState(false)

  useEffect(() => {
    const ua = navigator.userAgent
    const isWebkit = /Safari/.test(ua) && !/Chrome/.test(ua)
    const isFirefox = /Firefox/.test(ua)
    if (isWebkit || isFirefox) return
    const div = document.createElement('div')
    div.style.backdropFilter = `url(#${filterId})`
    setSvgBackdrop(div.style.backdropFilter !== '')
  }, [filterId])

  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const update = () => {
      // offsetWidth, not getBoundingClientRect: the surface may be scaled.
      const w = el.offsetWidth || 200
      const h = el.offsetHeight || 80
      const edge = Math.min(w, h) * (borderWidth * 0.5)
      const outline = (x: number, y: number, ww: number, hh: number) => {
        if (shape === 'arch') {
          const rr = ww / 2
          return `<path d="M${x},${y + hh} V${y + rr} A${rr},${rr} 0 0 1 ${x + ww},${y + rr} V${y + hh} Z"`
        }
        return `<rect x="${x}" y="${y}" width="${ww}" height="${hh}" rx="${Math.min(ww, hh) / 2}"`
      }
      const svg = `
        <svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="${redGradId}" x1="100%" y1="0%" x2="0%" y2="0%">
              <stop offset="0%" stop-color="#0000"/>
              <stop offset="100%" stop-color="red"/>
            </linearGradient>
            <linearGradient id="${blueGradId}" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stop-color="#0000"/>
              <stop offset="100%" stop-color="blue"/>
            </linearGradient>
          </defs>
          <rect x="0" y="0" width="${w}" height="${h}" fill="black"></rect>
          ${outline(0, 0, w, h)} fill="url(#${redGradId})" />
          ${outline(0, 0, w, h)} fill="url(#${blueGradId})" style="mix-blend-mode: ${mixBlendMode}" />
          ${outline(edge, edge, w - edge * 2, h - edge * 2)} fill="hsl(0 0% ${brightness}% / ${opacity})" style="filter:blur(${blur}px)" />
        </svg>`
      feImageRef.current?.setAttribute('href', `data:image/svg+xml,${encodeURIComponent(svg)}`)
    }
    update()
    const ro = new ResizeObserver(() => window.setTimeout(update, 0))
    ro.observe(el)
    return () => ro.disconnect()
  }, [shape, borderWidth, brightness, opacity, blur, mixBlendMode, redGradId, blueGradId])

  return (
    <div
      ref={containerRef}
      className={`glass glass--${shape} ${svgBackdrop ? 'glass--svg' : 'glass--fallback'} ${className}`}
      style={{ '--glass-filter': `url(#${filterId})` } as React.CSSProperties}
    >
      <svg className="glass__filter" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs>
          <filter id={filterId} colorInterpolationFilters="sRGB" x="0%" y="0%" width="100%" height="100%">
            <feImage ref={feImageRef} x="0" y="0" width="100%" height="100%" preserveAspectRatio="none" result="map" />
            <feDisplacementMap
              in="SourceGraphic"
              in2="map"
              scale={distortionScale + redOffset}
              xChannelSelector={xChannel}
              yChannelSelector={yChannel}
              result="dispRed"
            />
            <feColorMatrix in="dispRed" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="red" />
            <feDisplacementMap
              in="SourceGraphic"
              in2="map"
              scale={distortionScale + greenOffset}
              xChannelSelector={xChannel}
              yChannelSelector={yChannel}
              result="dispGreen"
            />
            <feColorMatrix in="dispGreen" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="green" />
            <feDisplacementMap
              in="SourceGraphic"
              in2="map"
              scale={distortionScale + blueOffset}
              xChannelSelector={xChannel}
              yChannelSelector={yChannel}
              result="dispBlue"
            />
            <feColorMatrix in="dispBlue" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="blue" />
            <feBlend in="red" in2="green" mode="screen" result="rg" />
            <feBlend in="rg" in2="blue" mode="screen" result="output" />
            <feGaussianBlur in="output" stdDeviation={displace} />
          </filter>
        </defs>
      </svg>
      {children ? <div className="glass__content">{children}</div> : null}
    </div>
  )
}
