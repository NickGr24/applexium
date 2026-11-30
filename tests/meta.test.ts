import { describe, expect, it } from 'vitest'
import pages from '../src/site/pages.json'
import { pageMeta } from '../src/site/meta'

describe('page meta', () => {
  it('every page has ro+en title and description', () => {
    for (const p of pages) {
      for (const lang of ['ro', 'en'] as const) {
        const m = pageMeta[p.id]?.[lang]
        expect(m?.title, `${p.id}/${lang} title`).toBeTruthy()
        expect(m?.description, `${p.id}/${lang} description`).toBeTruthy()
        expect(m!.description.length).toBeGreaterThan(50)
      }
    }
  })

  // Google truncates the SERP snippet at ~920px (≈128 characters of mixed
  // text) and the title at ~580px (≈60 characters); the 2026-11 SEO audit
  // flagged both. Lower bounds keep snippets from being too thin to use.
  it('descriptions and titles fit in a search result without truncation', () => {
    for (const p of pages) {
      for (const lang of ['ro', 'en'] as const) {
        const { title, description } = pageMeta[p.id][lang]
        expect(description.length, `${p.id}/${lang} description: ${description}`).toBeLessThanOrEqual(128)
        expect(description.length, `${p.id}/${lang} description: ${description}`).toBeGreaterThanOrEqual(100)
        expect(title.length, `${p.id}/${lang} title: ${title}`).toBeLessThanOrEqual(60)
        expect(title.length, `${p.id}/${lang} title: ${title}`).toBeGreaterThanOrEqual(25)
      }
    }
  })
})
