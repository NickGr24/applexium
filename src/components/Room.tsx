import type { ReactNode, Ref } from 'react'
import { Title, type TitleMode } from './Title'

/**
 * A section of a page — "a room". Gives the content the page measure
 * (`.wrap`), the vertical rhythm and the title conventions: a `Title` (one
 * phrase, one typeface), an optional intro, then the body `--gap-y` below.
 *
 * Props
 *  - `title`              the section's heading, one plain string
 *  - `intro?`             lead paragraph below the title
 *  - `label?`             small sentence-case label above the title. Only
 *                         when it says something the title does not; most
 *                         rooms have none
 *  - `mode?`              the title's choreography (see `Title`)
 *  - `titleAs?`           `h1` for a page whose first room IS the page
 *  - `id?`                anchor; also labels the section via the title
 *  - `variant?`           `center` (centred head), `field` (band of the
 *                         second wall tone), `split` (title left and sticky,
 *                         body right — FAQ-style); combine with spaces
 *  - `bleed?`             body spans the full width instead of the measure
 *                         (full-bleed lists); the head stays in the measure
 *  - `className?`         the page's own hook for layout inside the room
 *  - `decor?`             absolutely-positioned decoration (`<Arch>`s),
 *                         rendered behind the content
 *  - `ref?`               the <section> element (e.g. from `useScrollVar`)
 */
export function Room({
  id,
  title,
  label,
  intro,
  mode = 'rise',
  titleAs = 'h2',
  variant = '',
  bleed = false,
  className = '',
  decor,
  children,
  ref,
}: {
  id?: string
  title: string
  label?: string
  intro?: string
  mode?: TitleMode
  titleAs?: 'h1' | 'h2'
  variant?: string
  bleed?: boolean
  className?: string
  decor?: ReactNode
  children?: ReactNode
  ref?: Ref<HTMLElement>
}) {
  const titleId = id ? `${id}-title` : undefined
  const mods = variant
    .split(' ')
    .filter(Boolean)
    .map((v) => ` room--${v}`)
    .join('')
  const head = (
    <header className="room__head">
      {label ? <p className="label room__label">{label}</p> : null}
      <Title as={titleAs} id={titleId} text={title} mode={mode} />
      {intro ? <p className="lead room__intro">{intro}</p> : null}
    </header>
  )
  return (
    <section ref={ref} id={id} className={`room${mods}${className ? ` ${className}` : ''}`} aria-labelledby={titleId}>
      {decor}
      {bleed ? (
        <>
          <div className="wrap">{head}</div>
          <div className="room__body">{children}</div>
        </>
      ) : (
        <div className="wrap">
          {head}
          <div className="room__body">{children}</div>
        </div>
      )}
    </section>
  )
}
