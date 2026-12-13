import { Arch } from '../../components/Arch'
import { Title } from '../../components/Title'
import { Count } from '../../components/StatCount'
import { type Lang, t } from '../../i18n'
import { useLean } from '../../motion/useLean'
import { usePointerVars } from '../../motion/usePointerVars'
import { useScrollVar } from '../../motion/useScrollVar'

/** The four figures. Values are the verified ones (2026-12-12): three own
 * products, 7+ delivered platforms, 475.000+ decisions indexed in
 * Precedentia, 12.000+ test questions in Legalia. Suffixes and labels are
 * i18n, since the thousands separator differs by language. */
const STATS = [
  { key: 'products', value: 3, suffix: false },
  { key: 'platforms', value: 7, suffix: true },
  { key: 'decisions', value: 475, suffix: true },
  { key: 'questions', value: 12, suffix: true },
] as const

/**
 * Block 8: the work in numbers — four figures at four distances in one
 * perspective scene: the far ones are smaller and hazier, the near ones move
 * more with the scroll and with the pointer, and all of them lean a little
 * with scroll speed. Each counts up the first time it is seen.
 */
export function Stats({ lang }: { lang: Lang }) {
  const scroll = useScrollVar<HTMLElement>('--p')
  const pointer = usePointerVars<HTMLDListElement>()
  const lean = useLean<HTMLDivElement>(4)
  return (
    <section className="stats" ref={scroll} aria-labelledby="cifre-title">
      <Arch className="stats__arch stats__arch--1" />
      <Arch className="stats__arch stats__arch--2" />
      <div className="wrap" ref={lean}>
        <Title id="cifre-title" text={t(lang, 'home.stats.title')} mode="depth" />
        <dl className="stats__grid" ref={pointer}>
          {STATS.map((s, i) => (
            <div className={`stat stat--${i}`} key={s.key}>
              <dt>{t(lang, `home.stats.${s.key}.label`)}</dt>
              <dd className="display-serif">
                <span className="lean">
                  <Count value={s.value} suffix={s.suffix ? t(lang, `home.stats.${s.key}.suffix`) : ''} />
                </span>
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}
