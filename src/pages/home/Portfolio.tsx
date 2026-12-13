import { useCallback, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowSwap, Pill } from '../../components/Pill'
import { Room } from '../../components/Room'
import { type Lang, localePath, t } from '../../i18n'
import { CircularGalleryBand, type GalleryApi, useGalleryLive } from '../../scenes/CircularGalleryBand'
import { type CaseKey, CASES, caseSlug } from '../../site/cases'
import { CLIENTS } from '../../site/clients'
import { ClientLogos } from './ClientLogos'
import { drawPlates, type PlateSource } from './plates'

/** The delivered platforms, in order. `key` indexes `projects.cases.*` (the
 * /projects page's own copy); `client` finds the mark in site/clients.ts. */
const PROJECTS = [
  { key: 'dareEu', client: 'DARE-EU' },
  { key: 'eurobridge', client: 'EUROBRIDGE UA MD' },
  { key: 'cmda', client: 'CMDA' },
  { key: 'energiq', client: 'EnergiQ' },
  { key: 'penitaDreptului', client: 'Penița Dreptului' },
  { key: 'startItPlanet', client: 'StartIT Planet' },
  { key: 'enverde', client: 'Enverde' },
] as const

const CASE_KEYS = new Set<string>(CASES.map((c) => c.key))
const logoOf = (client: string) => CLIENTS.find((c) => c.name === client) ?? null

/**
 * Block 7: delivered projects. A bending band of plates you can drag (fine
 * pointers with WebGL only), the same projects as a linked list — which is
 * the whole of it on touch, under reduced motion and without WebGL — and the
 * client marks.
 *
 * A row links to the project's case study where one exists (site/cases.ts),
 * otherwise to /projects.
 */
export function Portfolio({ lang }: { lang: Lang }) {
  const live = useGalleryLive()
  const [active, setActive] = useState(-1)
  const api = useRef<GalleryApi | null>(null)

  const rows = useMemo(
    () =>
      PROJECTS.map(({ key, client }) => {
        const hasCase = CASE_KEYS.has(key)
        return {
          key,
          name: t(lang, `projects.cases.${key}.name`),
          text: t(lang, `projects.cases.${key}.text`),
          tag: t(lang, `projects.cases.${key}.tag`),
          logo: logoOf(client),
          href: localePath(lang, hasCase ? caseSlug(key as CaseKey) : 'projects'),
          word: t(lang, hasCase ? 'home.portfolio.caseCta' : 'home.portfolio.all'),
        }
      }),
    [lang],
  )

  // Stable per language: the band draws its plates once.
  const draw = useCallback(() => {
    const sources: PlateSource[] = rows.map((r) => ({
      name: r.name,
      tag: r.tag,
      logo: r.logo ? { src: r.logo.src, plate: r.logo.plate, tall: r.logo.tall } : null,
    }))
    return drawPlates(sources)
  }, [rows])

  return (
    <Room
      id="portofoliu"
      className="pf"
      bleed
      title={t(lang, 'home.portfolio.title')}
      mode="fall"
    >
      {live ? <CircularGalleryBand className="pf__band" draw={draw} api={api} onActive={setActive} /> : null}

      <ol className={`pl rows wrap${live ? '' : ' pl--alone'}`}>
        {rows.map((p, i) => (
          <li key={p.key}>
            <Link
              className={`pl__row${active === i ? ' is-active' : ''}`}
              to={p.href}
              data-cursor={p.word}
              onPointerEnter={(e) => e.pointerType === 'mouse' && api.current?.goTo(i)}
              onFocus={() => api.current?.goTo(i)}
            >
              <span className={`pl__logo${p.logo?.tall ? ' is-tall' : ''}${p.logo?.plate === 'dark' ? ' is-dark' : ''}`}>
                {p.logo ? (
                  <img src={p.logo.src} width={p.logo.srcW} height={p.logo.srcH} alt="" loading="lazy" decoding="async" />
                ) : null}
              </span>
              <h3 className="pl__name">{p.name}</h3>
              <p className="pl__text">{p.text}</p>
              <p className="pl__tag">{p.tag}</p>
              <ArrowSwap />
            </Link>
          </li>
        ))}
      </ol>

      <div className="pf__more wrap">
        <Pill href={localePath(lang, 'projects')} tone="line">
          {t(lang, 'home.portfolio.all')}
        </Pill>
      </div>

      <ClientLogos lang={lang} />
    </Room>
  )
}
