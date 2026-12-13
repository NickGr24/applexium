import { useServerPainted } from '../../motion/firstLoad'
import type { Person } from './people'
import './portrait.css'

/**
 * A person standing in an arch: the photograph behind a true-arch opening
 * with the wall's thickness showing on one jamb.
 *
 * The treatment is deliberately calm (an owner rule): the photograph is
 * never warped or displaced. It gets a tonal veil so three very different
 * pictures sit in the same navy room, a slow scale when its link is hovered
 * (under 1.05), and, with a fine pointer, a few pixels of parallax between
 * the wall and what is behind it (`--mx`, from `usePointerVars` on an
 * ancestor; settled without it).
 *
 * Props
 *  - `person`     from people.ts
 *  - `alt`        the person's name, or "" when the name is printed next to it
 *  - `eager?`     the portrait in the first viewport: loaded at high
 *                 priority, never lazy (it is that page's largest paint)
 *  - `arrive?`    seconds of delay for the staged arrival (see useArrival);
 *                 omit to leave the portrait out of it
 *  - `className?` the page sizes it: give it a width, the arch keeps 3:5
 *
 * Which jamb shows is `--side` (1 = the arch stands to the camera's left,
 * -1 = to its right, 0 = straight ahead), set from the page's stylesheet.
 */
export function Portrait({
  person,
  alt,
  eager = false,
  arrive,
  className = '',
}: {
  person: Person
  alt: string
  eager?: boolean
  arrive?: number
  className?: string
}) {
  // On a hard load the picture settles by a CSS keyframe that hides nothing;
  // mounted by a client-side navigation it is revealed by useArrival instead.
  const painted = useServerPainted()
  return (
    <span
      className={`portrait portrait--${person.key}${painted ? ' is-landed' : ''}${className ? ` ${className}` : ''}`}
      data-arrive={arrive}
    >
      <span className="portrait__back">
        <img
          src={person.photo}
          width={person.w}
          height={person.h}
          alt={alt}
          loading={eager ? 'eager' : 'lazy'}
          fetchPriority={eager ? 'high' : 'auto'}
          decoding="async"
        />
        <span className="portrait__tone" aria-hidden="true" />
      </span>
    </span>
  )
}
