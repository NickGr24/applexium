import { type Lang, t } from '../i18n'

/** Pages that carry a visible FAQ, mapped to the number of entries under
 * `<page>.faq.items` in both dictionaries. The product pages got theirs in
 * the 2026-11 GEO pass (the audit's `aeo-faq-only-home`). */
const FAQ_COUNT = {
  home: 6,
  emmi: 7,
  legalia: 6,
  precedentia: 6,
} as const

export type FaqPage = keyof typeof FAQ_COUNT

/**
 * A page's questions and answers, read from the translation dictionaries.
 *
 * Both the visible accordion and the FAQPage structured data are built from this
 * one function, so the markup always restates text that is actually on the page —
 * which is what schema.org requires — and a copy edit cannot leave the two out of
 * step. `t` throws on a missing key, so a partial translation fails the build
 * rather than shipping an empty answer.
 */
export function faqItems(lang: Lang, page: FaqPage = 'home'): { q: string; a: string }[] {
  return Array.from({ length: FAQ_COUNT[page] }, (_, i) => ({
    q: t(lang, `${page}.faq.items.${i}.q`),
    a: t(lang, `${page}.faq.items.${i}.a`),
  }))
}
