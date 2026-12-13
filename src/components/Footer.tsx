import { Link } from 'react-router-dom'
import { localePath, t, useLang } from '../i18n'
import { LEGAL_ENTITY } from '../site/company'

// Locale-invariant facts (same in RO and EN), mirroring the constants already
// duplicated across src/site/jsonld.ts — not translation strings, so they
// live here rather than in the i18n dictionaries.
const CONTACT = {
  email: LEGAL_ENTITY.email,
  phone: LEGAL_ENTITY.phone,
  address: 'Mihai Viteazul 2a, Chișinău, Moldova',
}

const PRODUCTS = ['legalia', 'precedentia', 'emmi'] as const

const LEGAL = [
  ['incredere', 'footer.legal.trust'],
  ['terms-and-conditions', 'footer.legal.terms'],
  ['privacy-policy', 'footer.legal.privacy'],
  ['cookie-policy', 'footer.legal.cookies'],
  ['ai-ethics', 'footer.legal.aiEthics'],
  ['accessibility', 'footer.legal.accessibility'],
  ['esg', 'footer.legal.esg'],
] as const

/**
 * The site footer: the darkest room, rising as a curve over the end of every
 * page (`--footer-rise`, see layout.css). Products, company, every legal
 * page, contacts, and the legal entity line — verify-dist asserts
 * "IDNO <number>" on every page, so that line must stay.
 */
export function Footer() {
  const lang = useLang()
  const year = new Date().getFullYear()

  return (
    <footer className="footer">
      <div className="footer__top wrap">
        <Link to={localePath(lang, '')} className="footer__brand" aria-label="Applexium">
          <img src="/brand/applexium-horizontal.png" alt="" width={726} height={180} loading="lazy" />
        </Link>

        <div className="footer__cols">
          <nav aria-label={t(lang, 'nav.products')}>
            <p className="footer__head">{t(lang, 'nav.products')}</p>
            <ul className="footer__list">
              {PRODUCTS.map((id) => (
                <li key={id}>
                  <Link to={localePath(lang, id)}>{id[0].toUpperCase() + id.slice(1)}</Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label={t(lang, 'footer.company')}>
            <p className="footer__head">{t(lang, 'footer.company')}</p>
            <ul className="footer__list">
              <li>
                <Link to={localePath(lang, 'team')}>{t(lang, 'nav.team')}</Link>
              </li>
              <li>
                <Link to={localePath(lang, 'projects')}>{t(lang, 'nav.portfolio')}</Link>
              </li>
              <li>
                <Link to={localePath(lang, 'contacts')}>{t(lang, 'nav.contact')}</Link>
              </li>
            </ul>
          </nav>

          <nav aria-label={t(lang, 'footer.legal.heading')}>
            <p className="footer__head">{t(lang, 'footer.legal.heading')}</p>
            <ul className="footer__list">
              {LEGAL.map(([slug, key]) => (
                <li key={slug}>
                  <Link to={localePath(lang, slug)}>{t(lang, key)}</Link>
                </li>
              ))}
            </ul>
          </nav>

          <div>
            <p className="footer__head">{t(lang, 'nav.contact')}</p>
            <ul className="footer__list">
              <li>
                <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>
              </li>
              <li>
                <a href={`tel:${CONTACT.phone.replace(/\s+/g, '')}`}>{CONTACT.phone}</a>
              </li>
              <li>{CONTACT.address}</li>
            </ul>
          </div>
        </div>
      </div>

      <p className="footer__legal wrap">
        © {year} Applexium. {t(lang, 'footer.rights')}{' '}
        {`${t(lang, 'footer.operatedBy')} ${LEGAL_ENTITY.name} · IDNO ${LEGAL_ENTITY.idno}`}
      </p>
    </footer>
  )
}
