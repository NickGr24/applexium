import { type Lang, t } from '../../i18n'
import { useReducedMotion } from '../../motion/useReducedMotion'
import { useScrollVar } from '../../motion/useScrollVar'
import { CLIENTS, type ClientLogo } from '../../site/clients'

function Chip({ logo, hidden }: { logo: ClientLogo; hidden: boolean }) {
  return (
    <li className={`chip${logo.tall ? ' is-tall' : ''}${logo.plate === 'dark' ? ' is-dark' : ''}`}>
      {/* width/height give the chip its final width before the lazy file
          lands — see `srcW` in site/clients.ts. CSS still sets the size. */}
      <img src={logo.src} alt={hidden ? '' : logo.name} width={logo.srcW} height={logo.srcH} loading="lazy" decoding="async" />
    </li>
  )
}

const REVERSED = [...CLIENTS].reverse()

/**
 * Client and partner marks under the portfolio: two rows of chips drawn past
 * each other by the page's own scroll (--p). NOTHING LOOPS — there is no
 * running CSS animation here at all, so there is nothing to pause off
 * screen: the old marquee's cost (an infinite animation re-ticked on every
 * frame ScrollTrigger keeps alive, measured at 13.6% of a phone's main
 * thread) cannot come back. tests/clients.test.tsx pins that.
 *
 * Settled state (server, reduced motion, no JS): one wrapped, centred row
 * with every mark visible. The second row repeats the first in reverse and
 * exists only for the armed, moving state; it is hidden from assistive tech.
 */
export function ClientLogos({ lang }: { lang: Lang }) {
  const reduced = useReducedMotion()
  const ref = useScrollVar<HTMLDivElement>('--p')
  return (
    <div className={`clients${reduced ? '' : ' is-armed'}`} ref={ref}>
      <p className="label label--quiet wrap">{t(lang, 'home.portfolio.clients')}</p>
      <ul className="chips chips--a">
        {CLIENTS.map((logo) => (
          <Chip key={logo.name} logo={logo} hidden={false} />
        ))}
      </ul>
      <ul className="chips chips--b" aria-hidden="true">
        {REVERSED.map((logo) => (
          <Chip key={logo.name} logo={logo} hidden />
        ))}
      </ul>
    </div>
  )
}
