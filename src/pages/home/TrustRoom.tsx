import { Title } from '../../components/Title'
import { Pill } from '../../components/Pill'
import { RevealText } from '../../components/RevealText'
import { type Lang, localePath, t } from '../../i18n'

/** The four trust statements shown on the home page. The words are the trust
 * page's own (`trust.items.*`) — never reworded here. */
const ITEMS = ['isolation', 'ownership', 'access', 'dpa'] as const

/** Block 9: where the data lives — a room in the wall's second tone, entered
 * under one wide arch. */
export function TrustRoom({ lang }: { lang: Lang }) {
  return (
    <section className="trust" aria-labelledby="date-title">
      <div className="trust__in">
        <Title id="date-title" text={t(lang, 'home.trust.title')} mode="rise" />
        <RevealText as="ul" className="trust__list" stagger={0.1}>
          {ITEMS.map((key) => (
            <li className="trust__item" key={key}>
              <h3>{t(lang, `trust.items.${key}.title`)}</h3>
              <p>{t(lang, `trust.items.${key}.text`)}</p>
            </li>
          ))}
        </RevealText>
        <Pill href={localePath(lang, 'incredere')} tone="line">
          {t(lang, 'footer.legal.trust')}
        </Pill>
      </div>
    </section>
  )
}
