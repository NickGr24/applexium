import { Link } from 'react-router-dom'
import { ArrowSwap } from '../components/Pill'
import { Seo } from '../components/Seo'
import { Title } from '../components/Title'
import { localePath, t, useLang } from '../i18n'
import { usePointerVars } from '../motion/usePointerVars'
import { useScrollVar } from '../motion/useScrollVar'
import { aboutPageJsonLd } from '../site/jsonld'
import { PEOPLE } from './profile/people'
import { Portrait } from './profile/Portrait'
import { useArrival } from './profile/useArrival'
import './team.css'

/**
 * The team page: three people, each standing in an arch of one arcade. The
 * page opens on them; the title is the label on the wall beside the arcade.
 *
 * Composed for exactly three. On a wide screen the arches stand side by side
 * and the camera is in front of the middle one, so the left arch shows its
 * left jamb and the right arch its right one; the pointer moves the camera
 * (`--mx`) and the three bays leave at three speeds as the page scrolls
 * (`--p`). On a phone they are met one after another, to the left and to the
 * right of the walk. Each bay is one link to that person's page.
 *
 * Server HTML and reduced motion get the still arcade with everything in
 * place; the first portrait is the page's largest paint, so it is the one
 * image loaded eagerly at high priority.
 */
export default function Team() {
  const lang = useLang()
  const pointer = usePointerVars<HTMLElement>()
  const scroll = useScrollVar<HTMLDivElement>('--p', { start: 'top top', end: 'bottom top' })
  const arcade = useArrival<HTMLUListElement>()
  const cta = t(lang, 'team.viewProfile')

  return (
    <>
      <Seo page="team" lang={lang} jsonLd={[aboutPageJsonLd(lang)]} />

      <section className="team" ref={pointer} aria-labelledby="team-title">
        <div className="team__in wrap" ref={scroll}>
          <header className="team__head">
            <Title as="h1" id="team-title" className="team__title" text={t(lang, 'team.title')} mode="rise" />
            <p className="team__intro">{t(lang, 'team.intro')}</p>
          </header>

          <ul className="team__arcade" ref={arcade}>
            {PEOPLE.map((p, i) => (
              <li key={p.slug} className={`bay bay--${i}`}>
                <Link className="bay__link" to={localePath(lang, p.slug)} data-cursor={cta}>
                  {/* alt="": the name is the bay's own heading, right below. */}
                  <Portrait person={p} alt="" eager={i === 0} arrive={i * 0.14} />
                  <span className="bay__plinth" data-arrive={0.35 + i * 0.14}>
                    <h2 className="bay__name">{t(lang, `team.${p.key}.name`)}</h2>
                    <span className="bay__role">{t(lang, `team.${p.key}.role`)}</span>
                    <span className="bay__text">{t(lang, `team.${p.key}.text`)}</span>
                    <span className="bay__cta">
                      {cta} <ArrowSwap />
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  )
}
