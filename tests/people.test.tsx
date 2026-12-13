// @vitest-environment jsdom
import { existsSync, readFileSync, statSync } from 'node:fs'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { PEOPLE } from '../src/pages/profile/people'

// <Seo> writes to the document head through vite-react-ssg; these tests are
// about the page bodies.
vi.mock('../src/components/Seo', () => ({ Seo: () => null }))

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

async function render(path: string, load: () => Promise<{ default: () => React.ReactNode }>): Promise<Document> {
  const Page = (await load()).default
  const html = renderToStaticMarkup(
    <MemoryRouter initialEntries={[path]}>
      <Page />
    </MemoryRouter>,
  )
  return new DOMParser().parseFromString(`<main>${html}</main>`, 'text/html')
}

const hrefs = (doc: Document) => [...doc.querySelectorAll('a[href]')].map((a) => a.getAttribute('href'))

describe('portraits', () => {
  it('every photograph exists, is small, and its width/height attributes are true', () => {
    for (const p of PEOPLE) {
      const file = `public${p.photo}`
      expect(existsSync(file), file).toBe(true)
      expect(webpSize(file), file).toEqual([p.w, p.h])
      // The largest arch a portrait stands in is 384 CSS px wide; none of the
      // sources is much larger than that, so none needs a resized variant.
      expect(p.w, file).toBeLessThanOrEqual(800)
      expect(statSync(file).size, file).toBeLessThanOrEqual(60 * 1024)
    }
  })

  // An owner rule: a photograph of a person is never warped, displaced or
  // run through a shader. The whole treatment is in two files; pin what they
  // may not contain and how far a picture may ever be scaled.
  it('a photograph of a person gets a calm treatment only', () => {
    const css = readFileSync('src/pages/profile/portrait.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
    const js = readFileSync('src/pages/profile/useArrival.ts', 'utf8')
    const tsx = readFileSync('src/pages/profile/Portrait.tsx', 'utf8')
    expect(css).not.toMatch(/\b(filter|backdrop-filter|mask|mask-image)\s*:/)
    expect(css).not.toMatch(/\b(skew|rotate|perspective|matrix)\b/)
    expect(css).not.toMatch(/infinite/)
    expect(tsx).not.toMatch(/canvas|Canvas|feDisplacementMap|feTurbulence/)
    const factors = [...css.matchAll(/var\(--zoom\)\s*\*\s*([\d.]+)/g)].map((m) => Number(m[1]))
    expect(factors.length).toBeGreaterThan(0)
    for (const f of factors) expect(f).toBeLessThanOrEqual(1.06)
    const tweened = [...js.matchAll(/scale:\s*([\d.]+)/g)].map((m) => Number(m[1]))
    for (const f of tweened) expect(f).toBeLessThanOrEqual(1.06)
    expect(js).not.toMatch(/skew|rotation|filter/)
  })
})

describe('team page', () => {
  it('is three people, each one link to a profile, with one eager portrait', async () => {
    const doc = await render('/team', () => import('../src/pages/Team'))
    expect(doc.querySelectorAll('h1')).toHaveLength(1)
    const bays = [...doc.querySelectorAll('.bay__link')]
    expect(bays.map((a) => a.getAttribute('href'))).toEqual(PEOPLE.map((p) => `/${p.slug}`))
    for (const bay of bays) {
      expect(bay.querySelector('h2')?.textContent).toBeTruthy()
      const img = bay.querySelector('img')
      expect(img?.getAttribute('width')).toBeTruthy()
      expect(img?.getAttribute('height')).toBeTruthy()
    }
    const eager = [...doc.querySelectorAll('.portrait img')].filter((i) => i.getAttribute('loading') === 'eager')
    expect(eager).toHaveLength(1)
    expect(eager[0].getAttribute('fetchpriority')).toBe('high')
  })

  it('links to the English profiles from the English page', async () => {
    const doc = await render('/en/team', () => import('../src/pages/Team'))
    expect([...doc.querySelectorAll('.bay__link')].map((a) => a.getAttribute('href'))).toEqual(
      PEOPLE.map((p) => `/en/${p.slug}`),
    )
  })
})

describe('profile pages', () => {
  const pages = {
    'mircea-ursu': {
      load: () => import('../src/pages/profile/mircea-ursu'),
      links: [
        'https://www.linkedin.com/in/mirceaursu/',
        'https://t.me/observance_of_legality',
        'https://www.facebook.com/mircea.ursu.520',
        'tel:+37378768765',
        'mailto:mirceaursu@applexium.com',
      ],
    },
    'nichita-griu': {
      load: () => import('../src/pages/profile/nichita-griu'),
      links: ['mailto:nichitagriu@applexium.com', '/legalia', '/emmi'],
    },
    'diana-tatar': {
      load: () => import('../src/pages/profile/diana-tatar'),
      links: [
        'mailto:designerdianatatar30@gmail.com',
        'https://dianatatar.com',
        'https://dianatatar.com/proiect.html?slug=decoratii',
        'https://dianatatar.com/proiect.html?slug=oo-nutrition',
        'https://dianatatar.com/proiect.html?slug=centrul-sportiv',
        'https://dianatatar.com/proiect.html?slug=campanie-vizuala',
        'https://dianatatar.com/proiect.html?slug=vector-academy-ai',
      ],
    },
  } as const

  for (const p of PEOPLE) {
    it(`${p.slug}: the name is the one h1, every link is kept, the other two are one step away`, async () => {
      const doc = await render(`/${p.slug}`, pages[p.slug].load)
      const h1 = doc.querySelectorAll('h1')
      expect(h1).toHaveLength(1)
      expect(h1[0].getAttribute('aria-label')).toMatch(/^\S+ \S+$/)
      const all = hrefs(doc)
      for (const href of pages[p.slug].links) expect(all, href).toContain(href)
      expect(all).toContain('/team')
      for (const other of PEOPLE.filter((o) => o.slug !== p.slug)) expect(all).toContain(`/${other.slug}`)
      // The opening portrait is the page's largest paint; the rest wait.
      const eager = [...doc.querySelectorAll('img')].filter((i) => i.getAttribute('loading') === 'eager')
      expect(eager).toHaveLength(1)
      expect(eager[0].getAttribute('src')).toBe(p.photo)
      // External links never hand the opener over.
      for (const a of doc.querySelectorAll('a[target="_blank"]')) expect(a.getAttribute('rel')).toContain('noopener')
    })
  }

  it('Mircea’s page lists six roles and four degrees, and says so in its figures', async () => {
    const doc = await render('/mircea-ursu', pages['mircea-ursu'].load)
    expect(doc.querySelectorAll('.exp__row')).toHaveLength(6)
    expect(doc.querySelectorAll('.edu__item')).toHaveLength(4)
    expect([...doc.querySelectorAll('.pro__fact dd')].map((d) => d.textContent)).toEqual(['6', '4'])
  })
})
