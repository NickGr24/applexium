import { Link } from 'react-router-dom'
import { ArchWindow } from '../components/Arch'
import { Pill } from '../components/Pill'
import { Seo } from '../components/Seo'
import { Title } from '../components/Title'
import { localePath, t, useLang } from '../i18n'
import { IridescenceBackground } from '../scenes/IridescenceBackground'
import { webPageJsonLd } from '../site/jsonld'
import './not-found.css'

/**
 * Rendered to dist/404.html (RO) and dist/en/404.html (EN). GitHub Pages
 * and Cloudflare Pages both serve the root 404.html with a real 404 status
 * for unknown paths, so this replaces the hosts' generic error page with
 * the site's own chrome and a way back (2026-09 audit, item 10).
 *
 * One viewport: a tall doorway in the wall that opens onto nothing but sky,
 * and beside it one plain sentence and the ways back. The status code is
 * said once, in the sentence.
 */
export default function NotFound() {
  const lang = useLang()
  const other = lang === 'ro' ? 'en' : 'ro'
  return (
    <>
      <Seo page="not-found" lang={lang} jsonLd={[webPageJsonLd('not-found', lang)]} />
      <section className="nf" aria-labelledby="nf-title">
        <div className="wrap nf__grid">
          <div className="nf__body">
            <Title as="h1" id="nf-title" className="nf__title" text={t(lang, 'notFound.title')} mode="rise" />
            <p className="lead nf__text">{t(lang, 'notFound.text')}</p>
            <div className="nf__ways">
              <Pill href={localePath(lang, '')}>{t(lang, 'notFound.home')}</Pill>
              <ul className="nf__links">
                <li>
                  <Link className="textlink" to={`${localePath(lang, '')}#produse`}>
                    {t(lang, 'notFound.products')}
                  </Link>
                </li>
                <li>
                  <Link className="textlink" to={localePath(lang, 'contacts')}>
                    {t(lang, 'notFound.contact')}
                  </Link>
                </li>
                <li>
                  <a className="textlink" href={localePath(other, '')} hrefLang={other} lang={other}>
                    {t(lang, 'notFound.otherLang')}
                  </a>
                </li>
              </ul>
            </div>
          </div>
          <ArchWindow className="nf__arch">
            <IridescenceBackground sky="sun" poster={<div className="sky sky--sun" />} />
          </ArchWindow>
        </div>
      </section>
    </>
  )
}
