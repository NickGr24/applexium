import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Sill } from '../../components/Arch'
import { Arrow, ArrowSwap } from '../../components/Pill'
import { Reveal } from '../../components/RevealText'
import { Room } from '../../components/Room'
import { Count } from '../../components/StatCount'
import { Title } from '../../components/Title'
import { type Lang, localePath, t } from '../../i18n'
import { usePointerVars } from '../../motion/usePointerVars'
import { useScrollVar } from '../../motion/useScrollVar'
import { PEOPLE, person, type PersonSlug } from './people'
import { Portrait } from './Portrait'
import { useArrival } from './useArrival'
import './profile.css'

export type ProfileFact = { value: number; suffix?: string; label: string }
export type ProfileLink = { label: string; href: string; external?: boolean }

type ProfileProps = {
  slug: PersonSlug
  lang: Lang
  /** Formal job title, e.g. "Co-fondator și CEO": the same words as this
   * person's `personSource.jobTitle` in `site/jsonld.ts`. */
  role: string
  location: string
  /** One to three figures about the person. Each is counted from content
   * that is really on the page (see the page that passes them), never
   * invented. */
  facts: ProfileFact[]
  /** The person in two paragraphs: the first is set large, as the statement
   * of the room below the portrait; the second follows at reading size.
   * Omitted where there is no written bio (Mircea's page). */
  bio?: [string, string]
  links: ProfileLink[]
  /** The person's own rooms: experience, products, work, whatever each page
   * really has. */
  children?: ReactNode
}

/**
 * One person's room. The shell every profile shares:
 *
 *  1. the opening: the portrait in a tall arch, and the name as the page's
 *     one giant serif element (a name is a standalone element, so the
 *     display serif is allowed there; everything else is the grotesk), with
 *     the role, the place, the figures and the ways to reach the person;
 *  2. the written bio, where there is one;
 *  3. `children`, the rooms that differ from person to person;
 *  4. the other two people, each in a small arch, and the way back.
 *
 * The opening is still on the server and under reduced motion. With motion
 * the camera answers the pointer (`--mx`: the wall and the picture behind it
 * part by a few pixels) and the name leaves faster than the portrait as the
 * page scrolls (`--p`). The portrait is this page's largest paint: eager,
 * high priority.
 */
export function Profile({ slug, lang, role, location, facts, bio, links, children }: ProfileProps) {
  const who = person(slug)
  const name = t(lang, `team.${who.key}.name`)
  const pointer = usePointerVars<HTMLElement>()
  const scroll = useScrollVar<HTMLDivElement>('--p', { start: 'top top', end: 'bottom top' })
  const arrival = useArrival<HTMLDivElement>()

  return (
    <>
      <section className="pro" ref={pointer} aria-labelledby="pro-name">
        <div
          className="pro__in wrap"
          ref={(el) => {
            scroll.current = el
            arrival.current = el
          }}
        >
          <Link className="pro__back" to={localePath(lang, 'team')}>
            <Arrow /> {t(lang, 'profile.back')}
          </Link>

          <div className="pro__id">
            <Title as="h1" id="pro-name" className="pro__name display-serif" text={name} mode="rise" />
            <p className="pro__role" data-arrive={0.45}>
              {role}
              <span className="pro__place">{location}</span>
            </p>
          </div>

          {facts.length > 0 && (
            <dl className="pro__facts" data-arrive={0.55}>
              {facts.map((fact) => (
                <div key={fact.label} className="pro__fact">
                  <dt>{fact.label}</dt>
                  <dd className="display-serif">
                    <Count value={fact.value} suffix={fact.suffix} />
                  </dd>
                </div>
              ))}
            </dl>
          )}

          <ul className="pro__links" data-arrive={0.65}>
            {links.map((link) => (
              <li key={link.label}>
                <a
                  className="textlink"
                  href={link.href}
                  target={link.external ? '_blank' : undefined}
                  rel={link.external ? 'noopener noreferrer' : undefined}
                >
                  {link.label} <ArrowSwap />
                </a>
              </li>
            ))}
          </ul>

          <Portrait className="pro__arch" person={who} alt={name} eager arrive={0} />
        </div>
      </section>
      <Sill always />

      {bio ? (
        <div className="pro-bio wrap">
          <Reveal as="p" className="pro-bio__statement">
            {bio[0]}
          </Reveal>
          <Reveal as="p" className="pro-bio__rest">
            {bio[1]}
          </Reveal>
        </div>
      ) : null}

      {children}

      <Others slug={slug} lang={lang} />
    </>
  )
}

/** The last room of every profile: the other two people, and the way back to
 * the arcade they stand in together. */
function Others({ slug, lang }: { slug: PersonSlug; lang: Lang }) {
  const row = useArrival<HTMLUListElement>()
  const cta = t(lang, 'team.viewProfile')
  return (
    <Room className="others" variant="split" title={t(lang, 'profile.others')} mode="fall">
      <ul className="others__row" ref={row}>
        {PEOPLE.filter((p) => p.slug !== slug).map((p, i) => (
          <li key={p.slug} className={`others__bay others__bay--${i}`}>
            <Link className="others__link" to={localePath(lang, p.slug)} data-cursor={cta}>
              <Portrait person={p} alt="" arrive={i * 0.14} />
              <span className="others__plinth">
                <h3 className="others__name">
                  {t(lang, `team.${p.key}.name`)} <ArrowSwap />
                </h3>
                <span className="others__role">{t(lang, `team.${p.key}.role`)}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="others__back">
        <Link className="textlink" to={localePath(lang, 'team')}>
          {t(lang, 'profile.back')}
        </Link>
      </p>
    </Room>
  )
}
