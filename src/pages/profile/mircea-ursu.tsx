import { Arch } from '../../components/Arch'
import { Reveal } from '../../components/RevealText'
import { Room } from '../../components/Room'
import { Seo } from '../../components/Seo'
import { t, useLang } from '../../i18n'
import { personJsonLd } from '../../site/jsonld'
import { Profile } from './Profile'
import './mircea-ursu.css'

/**
 * Professional path: six stops, the current one first.
 *
 * `plate` is the ground each mark needs on the navy wall: `light` for dark
 * artwork (Jurista, the Government seal, maib, Payall), `dark` for artwork
 * drawn in white (Startup Moldova's wordmark; Applexium's own black wordmark
 * from public/brand/, turned white with `invert` as everywhere on the site).
 * `tall` marks near-square artwork, which needs more height than a wordmark
 * to read. `w`/`h` are each file's real size.
 */
const EXPERIENCE = [
  { key: 'applexium', logo: '/brand/applexium-horizontal.png', w: 726, h: 180, plate: 'dark', invert: true, tall: false },
  { key: 'jurista', logo: '/logos/jurista-logo.jpg', w: 308, h: 69, plate: 'light', invert: false, tall: false },
  { key: 'government', logo: '/logos/government-logo.svg', w: 221, h: 256, plate: 'light', invert: false, tall: true },
  { key: 'startupmd', logo: '/logos/startup-md-logo.webp', w: 438, h: 156, plate: 'dark', invert: false, tall: false },
  { key: 'banking', logo: '/logos/maib-bank-logo.svg', w: 156, h: 44, plate: 'light', invert: false, tall: false },
  { key: 'payall', logo: '/logos/payall-logo.svg', w: 1111, h: 342, plate: 'light', invert: false, tall: false },
] as const

/** Academic background: four degrees, the current one first. */
const EDUCATION = ['phd', 'llm1', 'llm2', 'llb'] as const

/**
 * Mircea Ursu. There is no written bio for this page and none is invented:
 * the two figures in the opening count the two lists below it.
 *
 * The path and the degrees used to be two scroll-scrubbed 3D text rings
 * (450vh of track for ten short lines). They are now what they are: a list
 * read down a hairline, and four degrees side by side in the wall's second
 * tone.
 */
export default function MirceaUrsu() {
  const lang = useLang()

  return (
    <>
      <Seo page="mircea-ursu" lang={lang} jsonLd={[personJsonLd('mircea-ursu', lang)]} />

      <Profile
        slug="mircea-ursu"
        lang={lang}
        role={t(lang, 'profiles.mircea.hero.role')}
        location={t(lang, 'profiles.mircea.hero.location')}
        facts={[
          { value: EXPERIENCE.length, label: t(lang, 'profiles.mircea.facts.roles') },
          { value: EDUCATION.length, label: t(lang, 'profiles.mircea.facts.degrees') },
        ]}
        links={[
          { label: t(lang, 'profile.linkedin'), href: 'https://www.linkedin.com/in/mirceaursu/', external: true },
          { label: t(lang, 'profile.telegram'), href: 'https://t.me/observance_of_legality', external: true },
          { label: t(lang, 'profile.facebook'), href: 'https://www.facebook.com/mircea.ursu.520', external: true },
          { label: t(lang, 'profile.phone'), href: 'tel:+37378768765' },
          { label: t(lang, 'profile.email'), href: 'mailto:mirceaursu@applexium.com' },
        ]}
      >
        <Room className="exp" variant="split" title={t(lang, 'profiles.mircea.experience.title')} mode="chars">
          <Reveal as="ol" className="exp__list rows" stagger={0.07}>
            {EXPERIENCE.map((item) => (
              <li key={item.key} className="exp__row">
                <span
                  className={`exp__logo exp__logo--${item.plate}${item.tall ? ' is-tall' : ''}${item.invert ? ' is-inverted' : ''}`}
                >
                  <img src={item.logo} width={item.w} height={item.h} alt="" loading="lazy" decoding="async" />
                </span>
                <h3 className="exp__org">{t(lang, `profiles.mircea.experience.${item.key}.org`)}</h3>
                <p className="exp__role">{t(lang, `profiles.mircea.experience.${item.key}.role`)}</p>
              </li>
            ))}
          </Reveal>
        </Room>

        <Room
          className="edu"
          variant="field"
          title={t(lang, 'profiles.mircea.education.title')}
          mode="slide"
          decor={<Arch className="edu__arch" />}
        >
          <Reveal as="ul" className="edu__grid" stagger={0.09}>
            {EDUCATION.map((key) => (
              <li key={key} className="edu__item">
                <h3 className="edu__degree">{t(lang, `profiles.mircea.education.${key}.degree`)}</h3>
                <p className="edu__field">{t(lang, `profiles.mircea.education.${key}.field`)}</p>
              </li>
            ))}
          </Reveal>
        </Room>
      </Profile>
    </>
  )
}
