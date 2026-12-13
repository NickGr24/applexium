import { Arch } from '../../components/Arch'
import { ArrowSwap } from '../../components/Pill'
import { Reveal } from '../../components/RevealText'
import { Room } from '../../components/Room'
import { Seo } from '../../components/Seo'
import { t, useLang } from '../../i18n'
import { personJsonLd } from '../../site/jsonld'
import { Profile } from './Profile'
import './diana-tatar.css'

/** Selected work: five projects, each linking out to its page on Diana's own
 * portfolio site (`dianatatar.com`). */
const WORK = [
  { key: 'decoratii', href: 'https://dianatatar.com/proiect.html?slug=decoratii' },
  { key: 'ooNutrition', href: 'https://dianatatar.com/proiect.html?slug=oo-nutrition' },
  { key: 'centrulSportiv', href: 'https://dianatatar.com/proiect.html?slug=centrul-sportiv' },
  { key: 'bloomin', href: 'https://dianatatar.com/proiect.html?slug=campanie-vizuala' },
  { key: 'vectorAcademy', href: 'https://dianatatar.com/proiect.html?slug=vector-academy-ai' },
] as const

const SERVICES = ['branding', 'social', 'editorial', 'campaigns', 'aiContent'] as const

const BRAND_COUNT = 7

/**
 * Diana Tatar. Three rooms after the bio: what she does (five lines read
 * down a hairline, where there used to be five identical cards), selected
 * work (five links out to her portfolio) and the names she has worked with,
 * set as one line of text in the wall's second tone.
 */
export default function DianaTatar() {
  const lang = useLang()

  return (
    <>
      <Seo page="diana-tatar" lang={lang} jsonLd={[personJsonLd('diana-tatar', lang)]} />

      <Profile
        slug="diana-tatar"
        lang={lang}
        role={t(lang, 'profiles.diana.hero.role')}
        location={t(lang, 'profiles.diana.hero.location')}
        facts={[
          { value: 6, suffix: '+', label: t(lang, 'profiles.diana.facts.experience') },
          { value: 10, suffix: '+', label: t(lang, 'profiles.diana.facts.brands') },
          { value: 200, suffix: '+', label: t(lang, 'profiles.diana.facts.clients') },
        ]}
        bio={[t(lang, 'profiles.diana.hero.bio.p1'), t(lang, 'profiles.diana.hero.bio.p2')]}
        links={[
          { label: t(lang, 'profile.email'), href: 'mailto:designerdianatatar30@gmail.com' },
          { label: t(lang, 'profile.website'), href: 'https://dianatatar.com', external: true },
        ]}
      >
        <Room className="does" variant="split" title={t(lang, 'profiles.diana.services.title')} mode="chars">
          <Reveal as="ul" className="does__list rows" stagger={0.07}>
            {SERVICES.map((key) => (
              <li key={key} className="does__row">
                <h3 className="does__title">{t(lang, `profiles.diana.services.${key}.title`)}</h3>
                <p className="does__text">{t(lang, `profiles.diana.services.${key}.text`)}</p>
              </li>
            ))}
          </Reveal>
        </Room>

        <Room className="work" title={t(lang, 'profiles.diana.work.title')} mode="fall">
          <Reveal as="ul" className="work__list rows" stagger={0.07}>
            {WORK.map((item) => (
              <li key={item.key}>
                <a className="work__row" href={item.href} target="_blank" rel="noopener noreferrer">
                  <span className="work__title">{t(lang, `profiles.diana.work.${item.key}.title`)}</span>
                  <span className="work__cat">{t(lang, `profiles.diana.work.${item.key}.cat`)}</span>
                  <ArrowSwap />
                </a>
              </li>
            ))}
          </Reveal>
        </Room>

        <Room
          className="with"
          variant="field"
          title={t(lang, 'profiles.diana.brands.title')}
          mode="slide"
          decor={<Arch className="with__arch" />}
        >
          <Reveal as="ul" className="with__names marks" stagger={0.05} y={16}>
            {Array.from({ length: BRAND_COUNT }, (_, i) => i + 1).map((n) => (
              <li key={n}>{t(lang, `profiles.diana.brands.item${n}`)}</li>
            ))}
          </Reveal>
        </Room>
      </Profile>
    </>
  )
}
