import { Link } from 'react-router-dom'
import { Arch } from '../components/Arch'
import { ArrowSwap } from '../components/Pill'
import { RevealText } from '../components/RevealText'
import { Seo } from '../components/Seo'
import { Title } from '../components/Title'
import { type Lang, localePath, t, useLang } from '../i18n'
import { LEGAL_ENTITY } from '../site/company'
import { webPageJsonLd } from '../site/jsonld'
import { Outro } from './cases/Outro'
import './trust.css'

/**
 * The statements, in the order a reader asks them: where, who else, whose
 * documents, who gets in, how data leaves, what is filtered, how channels
 * connect, what we sign. The home page's trust room shows four of these
 * (`isolation`, `ownership`, `access`, `dpa`) from the same dictionary keys,
 * so the two can never say different things.
 */
const ITEMS = ['hosting', 'isolation', 'ownership', 'access', 'retention', 'guardrails', 'channels', 'dpa'] as const

const COMMITMENTS = [
  ['privacy-policy', 'footer.legal.privacy'],
  ['ai-ethics', 'footer.legal.aiEthics'],
  ['accessibility', 'footer.legal.accessibility'],
  ['esg', 'footer.legal.esg'],
  ['cookie-policy', 'footer.legal.cookies'],
  ['terms-and-conditions', 'footer.legal.terms'],
] as const

/** The day the statements below were last checked against the product
 * (research of 2026-12-12, page rewritten the day after). Change it only
 * together with a re-check. */
const REVIEWED = '2026-12-13'

function formatDate(iso: string, lang: Lang): string {
  return new Intl.DateTimeFormat(lang === 'ro' ? 'ro-RO' : 'en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${iso}T00:00:00Z`))
}

/**
 * "Încredere și date": the page a procurement or data-protection officer
 * reads before a first call. Calm and exact: the title and the scope stay
 * in view on the left inside one quiet niche, while the statements pass on
 * the right as a ledger; then the compliance framework and the legal entity
 * in the wall's second room, and one request at the end.
 *
 * Every statement describes Emmi as it ships and was checked against the
 * product on the `REVIEWED` date. Nothing here is a plan: a capability that
 * is not live is not listed. The page names no vendors; the privacy policy
 * does, and the hosting statement points there.
 */
export default function Trust() {
  const lang = useLang()

  return (
    <>
      <Seo page="trust" lang={lang} jsonLd={[webPageJsonLd('trust', lang)]} />

      <section className="tr-top">
        <div className="tr-top__grid wrap">
          <header className="tr-top__head">
            <Arch className="tr-top__arch" />
            <Title as="h1" className="tr-top__title" text={t(lang, 'trust.title')} mode="rise" />
            <p className="lead tr-top__intro">{t(lang, 'trust.intro')}</p>
            <p className="label label--quiet tr-top__date">
              {t(lang, 'trust.updated')} <time dateTime={REVIEWED}>{formatDate(REVIEWED, lang)}</time>
            </p>
          </header>

          <RevealText as="ul" className="tr-ledger rows" stagger={0.06}>
            {ITEMS.map((key) => (
              <li className="tr-item" key={key}>
                {/* h2: these sit directly under the page's h1. */}
                <h2 className="tr-item__title">{t(lang, `trust.items.${key}.title`)}</h2>
                <p className="tr-item__text">{t(lang, `trust.items.${key}.text`)}</p>
              </li>
            ))}
          </RevealText>
        </div>
      </section>

      <section className="tr-room" id="conformitate" aria-labelledby="conformitate-title">
        <div className="tr-room__in">
          <div className="tr-block">
            <Title id="conformitate-title" className="h2 tr-block__title" text={t(lang, 'trust.compliance.title')} mode="fall" />
            <div className="tr-block__body">
              <p className="lead">{t(lang, 'trust.compliance.text')}</p>
              <RevealText as="ul" className="tr-links rows" stagger={0.05}>
                {COMMITMENTS.map(([slug, labelKey]) => (
                  <li key={slug}>
                    <Link to={localePath(lang, slug)}>
                      {t(lang, labelKey)}
                      <ArrowSwap />
                    </Link>
                  </li>
                ))}
              </RevealText>
            </div>
          </div>

          <div className="tr-block" id="entitate">
            <Title className="h2 tr-block__title" text={t(lang, 'trust.entity.title')} mode="fall" />
            <div className="tr-block__body">
              <p className="lead">
                {t(lang, 'trust.entity.text')} {LEGAL_ENTITY.name}.
              </p>
              <dl className="tr-entity rows">
                <div>
                  <dt className="label label--quiet">IDNO</dt>
                  <dd>{LEGAL_ENTITY.idno}</dd>
                </div>
                <div>
                  <dt className="label label--quiet">{t(lang, 'trust.entity.address')}</dt>
                  <dd>{LEGAL_ENTITY.address}</dd>
                </div>
              </dl>
              <p className="tr-entity__contact">
                {t(lang, 'trust.entity.contact')}{' '}
                <a className="textlink" href={`mailto:${LEGAL_ENTITY.email}`}>
                  {LEGAL_ENTITY.email}
                </a>
              </p>
            </div>
          </div>
        </div>
      </section>

      <Outro
        id="incredere-final"
        title={t(lang, 'trust.cta.title')}
        text={t(lang, 'trust.cta.text')}
        button={t(lang, 'trust.cta.button')}
        href={localePath(lang, 'contacts')}
      />
    </>
  )
}
