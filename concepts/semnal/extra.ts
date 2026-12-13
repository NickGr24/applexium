/**
 * Strings and links this concept needs that concepts/shared/content.ts does
 * not export. Every string still comes from the live Romanian dictionary;
 * every link is a real applexium.com route (src/site/pages.json).
 */
import ro from '../../src/i18n/ro.json'

export const UI = {
  skip: ro.nav.skip,
  navLabel: ro.nav.primary,
  menuOpen: ro.nav.menuOpen,
  menuClose: ro.nav.menuClose,
}

const SITE = 'https://applexium.com'

/** Same order as FOOTER.legal in shared/content.ts. */
export const LEGAL_HREFS = [
  `${SITE}/incredere`,
  `${SITE}/terms-and-conditions`,
  `${SITE}/privacy-policy`,
  `${SITE}/cookie-policy`,
  `${SITE}/ai-ethics`,
  `${SITE}/accessibility`,
  `${SITE}/esg`,
]

export const PROJECTS_HREF = `${SITE}/projects`
