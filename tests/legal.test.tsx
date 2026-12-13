// @vitest-environment jsdom
import type { ComponentType, ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { t } from '../src/i18n'
import { LegalLayout } from '../src/layouts/LegalLayout'

// The six legal documents, both languages. Their text is ported verbatim
// from docs/*.docx and must reach the page untouched; the shell
// (LegalLayout) reads each module's element tree to build the contents list
// and to give the section headings their anchors, so this suite pins that
// reading the tree changes nothing but those `id`s — and that the contents
// list is part of the server-rendered HTML, not something an effect adds.

const modules = import.meta.glob<{ default: ComponentType }>('../src/pages/legal/content/*.tsx', { eager: true })
const IDS = ['accessibility', 'ai-ethics', 'cookie-policy', 'esg', 'privacy-policy', 'terms-and-conditions']
const LANGS = ['ro', 'en'] as const

function content(id: string, lang: string): ComponentType {
  const mod = modules[`../src/pages/legal/content/${id}.${lang}.tsx`]
  if (!mod) throw new Error(`no content module for ${id}.${lang}`)
  return mod.default
}

function page(id: string, lang: (typeof LANGS)[number]): Document {
  const Content = content(id, lang)
  const html = renderToStaticMarkup(
    <MemoryRouter initialEntries={[lang === 'en' ? `/en/${id}` : `/${id}`]}>
      <LegalLayout
        title={t(lang, `legal.pages.${id}.title`)}
        subtitle={t(lang, `legal.pages.${id}.subtitle`)}
        version={t(lang, 'legal.version.v1')}
        Content={Content as () => ReactNode}
      />
    </MemoryRouter>,
  )
  return new DOMParser().parseFromString(html, 'text/html')
}

describe('legal pages', () => {
  it('has a content module and shell copy for all six documents in both languages', () => {
    expect(Object.keys(modules)).toHaveLength(IDS.length * LANGS.length)
    for (const id of IDS) {
      for (const lang of LANGS) {
        expect(() => content(id, lang)).not.toThrow()
        expect(t(lang, `legal.pages.${id}.title`).length).toBeGreaterThan(5)
        expect(t(lang, `legal.pages.${id}.subtitle`).length).toBeGreaterThan(5)
      }
    }
  })

  it('renders the legal text exactly as its module wrote it, adding only heading ids', () => {
    for (const id of IDS) {
      for (const lang of LANGS) {
        const Content = content(id, lang)
        const raw = renderToStaticMarkup(<Content />)
        const shown = page(id, lang).querySelector('.legal__text')!.innerHTML
        const again = new DOMParser().parseFromString(raw, 'text/html').body.innerHTML
        expect(shown.replace(/<(h[23]) id="[^"]*">/g, '<$1>'), `${id}.${lang}`).toBe(again)
      }
    }
  })

  it('server-renders a contents list whose every link has a heading to land on', () => {
    for (const id of IDS) {
      for (const lang of LANGS) {
        const doc = page(id, lang)
        const text = doc.querySelector('.legal__text')!
        // The outline is the document's h2s; ESG has none and is outlined by its h3s.
        const tag = text.querySelector('h2') ? 'h2' : 'h3'
        const headings = [...text.querySelectorAll(tag)]
        expect(headings.length, `${id}.${lang} headings`).toBeGreaterThan(0)

        for (const list of ['.legal__toc', '.legal__fold']) {
          const links = [...doc.querySelectorAll<HTMLAnchorElement>(`${list} a`)]
          expect(links.map((a) => a.textContent), `${id}.${lang} ${list}`).toEqual(headings.map((h) => h.textContent!.trim()))
          expect(links.map((a) => a.getAttribute('href'))).toEqual(headings.map((h) => `#${h.id}`))
        }
        const ids = headings.map((h) => h.id)
        expect(ids.every(Boolean)).toBe(true)
        expect(new Set(ids).size, `${id}.${lang} unique anchors`).toBe(ids.length)
      }
    }
  })

  it("numbers sections only where the document's own sections are numbered", () => {
    for (const lang of LANGS) {
      expect(page('esg', lang).querySelector('.legal__body--unnumbered')).not.toBeNull()
      const privacy = page('privacy-policy', lang)
      expect(privacy.querySelector('.legal__body--unnumbered')).toBeNull()
      // The CSS counter that draws the numbers walks `.legal-section`: one per h2.
      expect(privacy.querySelectorAll('.legal__text .legal-section').length).toBe(
        privacy.querySelectorAll('.legal__text h2').length,
      )
    }
  })
})
