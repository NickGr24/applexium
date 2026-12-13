import { ArrowSwap } from '../../components/Pill'
import { Room } from '../../components/Room'
import { type Lang, t } from '../../i18n'
import { useScrollVar } from '../../motion/useScrollVar'
import type { SkyKey } from '../../site/palette'

/* What each threshold opens onto, where it leads, and the word the cursor
   carries there (a nav label). */
const DOORS: { key: 'products' | 'custom' | 'legal'; sky: SkyKey; href: string; word: string }[] = [
  { key: 'products', sky: 'legalia', href: '#produse', word: 'nav.products' },
  { key: 'custom', sky: 'emmi', href: '#servicii', word: 'nav.services' },
  { key: 'legal', sky: 'sun', href: '#servicii', word: 'nav.services' },
]

/**
 * Block 3: the three things the company does, as three thresholds at three
 * distances. As the row comes up the camera closes in — each opening grows
 * to life-size and its haze clears (--p; settled without it).
 */
export function Pillars({ lang }: { lang: Lang }) {
  const row = useScrollVar<HTMLUListElement>('--p', { start: 'top bottom', end: 'center center' })
  return (
    <Room className="pil" title={t(lang, 'home.pillars.title')} mode="chars">
      <ul className="pil__row" ref={row}>
        {DOORS.map((door, i) => (
          <li key={door.key} className={`door door--${i}`}>
            <a href={door.href} data-cursor={t(lang, door.word)}>
              <span className="door__arch" aria-hidden="true">
                <span className={`door__sky sky--${door.sky}`} />
              </span>
              <span className="door__body">
                <span className="door__title">
                  {t(lang, `home.pillars.${door.key}.title`)}
                  {' '}
                  <ArrowSwap />
                </span>
                <span className="door__text">{t(lang, `home.pillars.${door.key}.text`)}</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </Room>
  )
}
