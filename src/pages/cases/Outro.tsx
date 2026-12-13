import { Pill } from '../../components/Pill'
import { Title } from '../../components/Title'
import { useScrollVar } from '../../motion/useScrollVar'
import { IridescenceBackground } from '../../scenes/IridescenceBackground'
import './outro.css'

/**
 * How /projects, a case page and the trust page end: one arch ahead with the
 * dusk sky in it and a single request hanging in the opening. The arch
 * closes in as the page reaches it (`--p`; full size without script), and
 * the footer's curve rises over its foot.
 *
 * Props: `id` (of the heading, labels the section), `title`, `text`,
 * `button`, `href` (a same-site path).
 */
export function Outro({
  id,
  title,
  text,
  button,
  href,
}: {
  id: string
  title: string
  text: string
  button: string
  href: string
}) {
  const ref = useScrollVar<HTMLElement>('--p', { start: 'top bottom', end: 'bottom bottom' })
  return (
    <section ref={ref} className="outro" aria-labelledby={id}>
      <div className="outro__arch" aria-hidden="true">
        <IridescenceBackground sky="sun" poster={<div className="sky sky--sun" />} />
      </div>
      <div className="outro__body">
        <Title id={id} className="outro__title" text={title} mode="fall" />
        <p className="outro__text">{text}</p>
        <Pill href={href}>{button}</Pill>
      </div>
    </section>
  )
}
