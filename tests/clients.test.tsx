// @vitest-environment jsdom
import { existsSync, readFileSync, statSync } from 'node:fs'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ClientLogos } from '../src/pages/home/ClientLogos'
import { CLIENTS } from '../src/site/clients'

// 2x the chip's displayed size lands every logo well under this (the
// heaviest, INJ's line-art seal, is ~15 KB). The full-size originals the
// logo row used to decode ran up to 41 KB and 2425x737.
const BUDGET_BYTES = 20 * 1024

/** Pixel size from a WebP header: extended (VP8X), lossy (VP8) or lossless (VP8L). */
function webpSize(path: string): [number, number] {
  const b = readFileSync(path)
  const kind = b.toString('latin1', 12, 16)
  if (kind === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)]
  if (kind === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff]
  if (kind === 'VP8L') {
    const bits = b.readUInt32LE(21)
    return [(bits & 0x3fff) + 1, ((bits >> 14) & 0x3fff) + 1]
  }
  throw new Error(`${path}: not a WebP (${kind})`)
}

describe('client logos', () => {
  it('lists Enverde and no longer lists Jurista', () => {
    const names = CLIENTS.map((c) => c.name)
    expect(names).toContain('Enverde')
    expect(names).not.toContain('Jurista')
  })

  it('the logo rows ship right-sized variants whose width/height attributes are true', () => {
    for (const c of CLIENTS) {
      expect(c.src, c.name).toMatch(/^\/logos\/marquee\/.+\.webp$/)
      const file = `public${c.src}`
      expect(existsSync(file), file).toBe(true)
      const size = statSync(file).size
      expect(size, `${file} is ${Math.round(size / 1024)} KB`).toBeLessThanOrEqual(BUDGET_BYTES)
      expect(webpSize(file), file).toEqual([c.srcW, c.srcH])
      // 2x the 64px `tall` chip is the tallest anything here is ever drawn.
      expect(c.srcH, file).toBeLessThanOrEqual(128)
    }
  })

  it('every hero-strip variant exists', () => {
    for (const c of CLIENTS.filter((c) => c.hero)) {
      expect(c.heroSrc, c.name).toBeDefined()
      expect(existsSync(`public${c.heroSrc}`), c.heroSrc).toBe(true)
    }
  })
})

declare global {
  // eslint-disable-next-line no-var
  var IS_REACT_ACT_ENVIRONMENT: boolean
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true

describe('ClientLogos rows', () => {
  let host: HTMLDivElement
  let root: Root

  beforeEach(() => {
    host = document.createElement('div')
    document.body.append(host)
    root = createRoot(host)
  })

  afterEach(() => {
    act(() => root.unmount())
    host.remove()
    vi.unstubAllGlobals()
  })

  // The marquee is gone. It was an infinite CSS animation that had to be
  // paused off screen (ScrollTrigger keeps a rAF alive, so a running
  // animation is re-ticked every frame even 1500px away: 13.6% of a phone's
  // main thread, measured 2026-09-19). The rows that replaced it are drawn
  // past each other by the scroll itself, so the invariant is now stronger:
  // nothing here animates on its own at all.
  it('has no self-running animation: nothing in the home stylesheet loops', () => {
    const css = readFileSync('src/pages/home.css', 'utf8')
    expect(css, 'an infinite animation would need an off-screen pause again').not.toMatch(/\binfinite\b/)
    const chips = css.match(/\.chips?[^{]*\{[^}]*\}/g) ?? []
    expect(chips.length).toBeGreaterThan(0)
    for (const rule of chips) expect(rule, rule).not.toMatch(/animation/)
  })

  it('renders every mark in the first row, still and complete before any script arms it', () => {
    act(() => root.render(<ClientLogos lang="ro" />))
    const first = host.querySelector('.chips--a')!
    expect([...first.querySelectorAll('img')].map((i) => i.getAttribute('alt'))).toEqual(CLIENTS.map((c) => c.name))
  })

  it('gives every logo its intrinsic size and hides the duplicate row from assistive tech', () => {
    act(() => root.render(<ClientLogos lang="ro" />))
    const imgs = [...host.querySelectorAll('img')]
    expect(imgs).toHaveLength(CLIENTS.length * 2)
    for (const img of imgs) {
      expect(img.getAttribute('width')).toMatch(/^\d+$/)
      expect(img.getAttribute('height')).toMatch(/^\d+$/)
      expect(img.getAttribute('loading')).toBe('lazy')
    }
    expect(imgs.filter((i) => i.getAttribute('alt') !== '')).toHaveLength(CLIENTS.length)
    expect(host.querySelector('.chips--b')!.getAttribute('aria-hidden')).toBe('true')
  })
})
