import { Sill } from '../components/Arch'
import { Faq } from '../components/Faq'
import { Room } from '../components/Room'
import { Seo } from '../components/Seo'
import { t, useLang } from '../i18n'
import { faqItems } from '../site/faq'
import { faqPageJsonLd, organizationJsonLd, webSiteJsonLd } from '../site/jsonld'
import { TESTIMONIALS } from '../site/testimonials'
import './home.css'
import { Final } from './home/Final'
import { Hero } from './home/Hero'
import { Pillars } from './home/Pillars'
import { Portfolio } from './home/Portfolio'
import { Process } from './home/Process'
import { Products } from './home/Products'
import { Services } from './home/Services'
import { Stats } from './home/Stats'
import { TrustRoom } from './home/TrustRoom'

/**
 * The home page — a walk through a colonnade. Twelve blocks, in order:
 * hero and manifesto (one corridor), pillars, the three product windows,
 * services, process, portfolio, stats, trust, FAQ, the final room (a second
 * corridor); the footer is SiteLayout's.
 *
 * Every block is still, readable, in-flow HTML on the server and under
 * reduced motion; motion arms after hydration.
 */
export default function Home() {
  const lang = useLang()

  return (
    <>
      <Seo page="home" lang={lang} jsonLd={[organizationJsonLd(lang), webSiteJsonLd(lang), faqPageJsonLd(lang)]} />

      <Hero lang={lang} />
      <Sill tall />
      <Pillars lang={lang} />
      <Products lang={lang} />
      <Services lang={lang} />
      <Process lang={lang} />
      <Portfolio lang={lang} />

      {/* Named testimonials. Renders nothing until src/site/testimonials.ts
          has real, signed-off quotes. */}
      {TESTIMONIALS.length > 0 && (
        <Room id="referinte" className="quotes" title={t(lang, 'home.testimonials.title')}>
          <ul className="quotes__list rows">
            {TESTIMONIALS.map((item) => (
              <li key={item.author}>
                <blockquote className="quote">
                  <p>“{t(lang, item.quote)}”</p>
                  <footer>
                    <b>{item.author}</b>, {item.role}, {item.org}
                  </footer>
                </blockquote>
              </li>
            ))}
          </ul>
        </Room>
      )}

      <Stats lang={lang} />
      <TrustRoom lang={lang} />
      <Sill always />

      <Room
        id="intrebari"
        className="faq-room"
        variant="split"
        title={t(lang, 'home.faq.title')}
        mode="chars"
      >
        {/* The second answer is open on arrival: the first is the long one. */}
        <Faq items={faqItems(lang)} defaultOpen={1} />
      </Room>

      <Final lang={lang} />
    </>
  )
}
