import { Link } from 'react-router-dom'
import { ArchWindow } from '../../components/Arch'
import { ArrowSwap } from '../../components/Pill'
import { Reveal } from '../../components/RevealText'
import { Room } from '../../components/Room'
import { Seo } from '../../components/Seo'
import { localePath, t, useLang } from '../../i18n'
import { useScrollVar } from '../../motion/useScrollVar'
import { personJsonLd } from '../../site/jsonld'
import { media, mediaAlt } from '../../site/media'
import { Profile } from './Profile'
import './nichita-griu.css'

/**
 * The two products Nichita built, each shown by one real capture from the
 * media manifest, standing in a window onto that product's sky: Legalia's
 * learning path in the app, and Emmi's live widget in conversation. `shot`
 * is the capture's file name without extension; if the manifest no longer
 * lists it, the window simply shows its sky.
 */
const PRODUCTS = [
  { id: 'legalia', name: 'Legalia', shot: 'app-roadmap' },
  { id: 'emmi', name: 'Emmi', shot: 'phone-widget-conversation' },
] as const

const shotOf = (id: string, stem: string) => media(id).find((m) => m.src.endsWith(`/${stem}.webp`)) ?? null

/** Tech stack: three groups of four, one (tools) of three. */
const STACK_GROUPS = [
  { key: 'mobile', items: 4 },
  { key: 'backend', items: 4 },
  { key: 'ai', items: 4 },
  { key: 'tools', items: 3 },
] as const

const TAGS = [1, 2, 3, 4] as const

export default function NichitaGriu() {
  const lang = useLang()
  // The captures rise a little in their windows as the row crosses the
  // screen (--p; settled without it).
  const built = useScrollVar<HTMLUListElement>('--p', { start: 'top bottom', end: 'bottom top' })
  const cta = t(lang, 'profiles.nichita.products.cta')

  return (
    <>
      <Seo page="nichita-griu" lang={lang} jsonLd={[personJsonLd('nichita-griu', lang)]} />

      <Profile
        slug="nichita-griu"
        lang={lang}
        role={t(lang, 'profiles.nichita.hero.role')}
        location={t(lang, 'profiles.nichita.hero.location')}
        facts={[
          { value: PRODUCTS.length, label: t(lang, 'profiles.nichita.facts.products') },
          { value: STACK_GROUPS.length, label: t(lang, 'profiles.nichita.facts.stack') },
        ]}
        bio={[t(lang, 'profiles.nichita.hero.bio.p1'), t(lang, 'profiles.nichita.hero.bio.p2')]}
        links={[{ label: t(lang, 'profile.email'), href: 'mailto:nichitagriu@applexium.com' }]}
      >
        <Room className="built" title={t(lang, 'profiles.nichita.products.title')} mode="depth">
          <ul className="built__row" ref={built}>
            {PRODUCTS.map((product) => {
              const shot = shotOf(product.id, product.shot)
              return (
                <li key={product.id} className={`built__item built__item--${product.id}`}>
                  <Link className="built__link" to={localePath(lang, product.id)} data-cursor={cta}>
                    <ArchWindow className="built__window">
                      <span className={`sky sky--${product.id}`} />
                      {shot ? (
                        <img
                          className="built__shot"
                          src={shot.src}
                          width={shot.w}
                          height={shot.h}
                          alt={mediaAlt(shot, lang)}
                          loading="lazy"
                          decoding="async"
                        />
                      ) : null}
                    </ArchWindow>
                    <span className="built__body">
                      <h3 className="built__name">
                        {product.name} <ArrowSwap />
                      </h3>
                      <span className="built__kind">{t(lang, `profiles.nichita.products.${product.id}.kicker`)}</span>
                      <span className="built__text">{t(lang, `profiles.nichita.products.${product.id}.text`)}</span>
                      <span className="built__tags marks">
                        {TAGS.map((n) => (
                          <span key={n}>{t(lang, `profiles.nichita.products.${product.id}.tag${n}`)}</span>
                        ))}
                      </span>
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </Room>

        <Room className="stack" variant="split" title={t(lang, 'profiles.nichita.stack.title')} mode="chars">
          <Reveal as="ul" className="stack__list rows" stagger={0.08}>
            {STACK_GROUPS.map((group) => (
              <li key={group.key} className="stack__row">
                <h3 className="stack__group">{t(lang, `profiles.nichita.stack.${group.key}.heading`)}</h3>
                <ul className="stack__items marks">
                  {Array.from({ length: group.items }, (_, i) => i + 1).map((n) => (
                    <li key={n}>{t(lang, `profiles.nichita.stack.${group.key}.item${n}`)}</li>
                  ))}
                </ul>
              </li>
            ))}
          </Reveal>
        </Room>
      </Profile>
    </>
  )
}
