import type { CSSProperties } from 'react'
import { Room } from '../../components/Room'
import { type Lang, t } from '../../i18n'
import { useScrollVar } from '../../motion/useScrollVar'

const STEPS = [0, 1, 2, 3]

/**
 * Block 6: four steps as four arches, each taller than the last, on one
 * floor line. The order is the information: each lights, and the line under
 * it is drawn, as the row crosses the viewport (--p; all lit without it).
 */
export function Process({ lang }: { lang: Lang }) {
  const row = useScrollVar<HTMLOListElement>('--p', { start: 'top 82%', end: 'top 38%' })
  return (
    <Room className="proc" title={t(lang, 'home.process.title')} mode="slide">
      <ol className="proc__row" ref={row}>
        {STEPS.map((i) => (
          <li className="step" key={i} style={{ '--i': i } as CSSProperties}>
            <span className="step__arch" aria-hidden="true">
              <span className="step__num display-serif">{String(i + 1).padStart(2, '0')}</span>
            </span>
            <div className="step__body">
              <h3 className="step__title">{t(lang, `home.process.steps.${i}.title`)}</h3>
              <p className="step__text">{t(lang, `home.process.steps.${i}.text`)}</p>
            </div>
          </li>
        ))}
      </ol>
    </Room>
  )
}
