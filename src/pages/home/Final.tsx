import { Corridor } from '../../components/Corridor'
import { Pill } from '../../components/Pill'
import { type Lang, localePath, t } from '../../i18n'
import { IridescenceBackground } from '../../scenes/IridescenceBackground'

/** Block 11: the last room — seen small through an arch ahead, entered by
 * the same walk as the hero. */
export function Final({ lang }: { lang: Lang }) {
  return (
    <Corridor
      id="contact"
      className="final"
      count={4}
      countMobile={3}
      near={1.28}
      gap={0.42}
      labelledBy="final-title"
      sky={<IridescenceBackground sky="sun" poster={<div className="sky sky--sun" />} />}
      end={
        <div className="final__body">
          <h2 className="final__title" id="final-title">
            {t(lang, 'home.final.title')}
          </h2>
          <p className="final__text">{t(lang, 'home.final.text')}</p>
          <Pill href={localePath(lang, 'contacts')}>{t(lang, 'home.final.button')}</Pill>
        </div>
      }
    />
  )
}
