/**
 * Plates for the bending gallery, drawn to <canvas> at runtime: a strip of
 * wall, an arch-shaped cover in one of the palette's skies, the client's own
 * logo on a light plate inside it, and the project name and tag underneath in
 * the page's two faces. Everything is read from the live palette, so the band
 * follows the colour switch.
 */
import type { Palette, Sky } from '../shared/palettes'

export type PlateSource = {
  name: string
  tag: string
  logo: { src: string; w: number; h: number; plate: 'light' | 'dark'; tall: boolean } | null
}

const W = 778
const H = 1000

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = src
  })
}

/** The colour stops of a `linear-gradient(180deg, #a 0%, #b 55%, …)` poster. */
function stops(poster: string): [number, string][] {
  const out: [number, string][] = []
  const re = /(#[0-9a-f]{6})\s+(\d+)%/gi
  let m: RegExpExecArray | null
  while ((m = re.exec(poster))) out.push([Number(m[2]) / 100, m[1]])
  return out
}

function archPath(ctx: CanvasRenderingContext2D, x: number, top: number, w: number, bottom: number) {
  const r = w / 2
  ctx.beginPath()
  ctx.moveTo(x, bottom)
  ctx.lineTo(x, top + r)
  ctx.arc(x + r, top + r, r, Math.PI, 0)
  ctx.lineTo(x + w, bottom)
  ctx.closePath()
}

function fit(ctx: CanvasRenderingContext2D, text: string, font: (px: number) => string, px: number, max: number) {
  let size = px
  ctx.font = font(size)
  while (ctx.measureText(text).width > max && size > 12) {
    size -= 2
    ctx.font = font(size)
  }
}

function drawPlate(src: PlateSource, sky: Sky, css: Palette['css'], logo: HTMLImageElement | null): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')!
  const ink = css['--ink']

  // The wall.
  ctx.fillStyle = css['--card']
  ctx.fillRect(0, 0, W, H)

  // The arch cover: a true arch, radius = half its width.
  const ax = 64
  const aw = W - ax * 2
  const top = 64
  const bottom = 716
  archPath(ctx, ax, top, aw, bottom)
  ctx.save()
  ctx.clip()
  const cover = ctx.createLinearGradient(0, top, 0, bottom)
  const st = stops(sky.poster)
  if (st.length) for (const [at, colour] of st) cover.addColorStop(at, colour)
  else {
    cover.addColorStop(0, css['--haze'])
    cover.addColorStop(1, css['--light'])
  }
  ctx.fillStyle = cover
  ctx.fillRect(ax, top, aw, bottom - top)
  // The wall's thickness on the shaded side, a rim of light on the other.
  ctx.globalAlpha = 0.5
  archPath(ctx, ax - aw + 22, top + 10, aw, bottom + 40)
  ctx.fillStyle = css['--haze']
  ctx.fill()
  ctx.globalAlpha = 1
  ctx.restore()

  // The logo on its plate, at the height where the arch is widest.
  if (src.logo && logo) {
    const maxW = aw - 150
    const maxH = src.logo.tall ? 190 : 104
    const k = Math.min(maxW / logo.naturalWidth, maxH / logo.naturalHeight)
    const lw = logo.naturalWidth * k
    const lh = logo.naturalHeight * k
    const pw = lw + 110
    const ph = lh + 84
    const cx = W / 2
    const cy = 452
    ctx.fillStyle = src.logo.plate === 'dark' ? css['--plate-dark'] : 'rgba(255, 255, 255, 0.96)'
    ctx.beginPath()
    ctx.roundRect(cx - pw / 2, cy - ph / 2, pw, ph, ph / 2)
    ctx.fill()
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(logo, cx - lw / 2, cy - lh / 2, lw, lh)
  }

  // Name in the italic serif, tag in the grotesk.
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = ink
  fit(ctx, src.name, (px) => `italic 300 ${px}px Boska, 'Iowan Old Style', serif`, 74, aw)
  ctx.fillText(src.name, ax, 822)
  ctx.fillStyle = css['--ink-2']
  fit(ctx, src.tag, (px) => `500 ${px}px Switzer, system-ui, sans-serif`, 27, aw)
  ctx.fillText(src.tag, ax, 876)
  // A hairline floor under the arch.
  ctx.fillStyle = css['--line']
  ctx.fillRect(ax, bottom, aw, 2)
  return canvas
}

/** One canvas per project, in the given order. Waits for both faces so the
 * names are never drawn in a fallback font. */
export async function drawPlates(sources: PlateSource[], pal: Palette): Promise<HTMLCanvasElement[]> {
  const order: Sky[] = [pal.skies.legalia, pal.skies.emmi, pal.sun, pal.skies.precedentia]
  const [logos] = await Promise.all([
    Promise.all(sources.map((s) => (s.logo ? loadImage(s.logo.src) : Promise.resolve(null)))),
    document.fonts.load("italic 300 74px 'Boska'").catch(() => undefined),
    document.fonts.load("500 27px 'Switzer'").catch(() => undefined),
  ])
  return sources.map((s, i) => drawPlate(s, order[i % order.length], pal.css, logos[i]))
}
