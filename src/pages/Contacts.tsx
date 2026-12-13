import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Seo } from '../components/Seo'
import { Title } from '../components/Title'
import { localePath, t, useLang } from '../i18n'
import { CURTAIN_SECONDS, useServerPainted } from '../motion/firstLoad'
import { easeOut, gsap } from '../motion/gsap'
import { useMagnetic } from '../motion/useMagnetic'
import { useReducedMotion } from '../motion/useReducedMotion'
import { POLICY_VERSION } from '../site/consent'
import { contactPageJsonLd } from '../site/jsonld'
import './contacts.css'

const FORMSPREE_ENDPOINT = 'https://formspree.io/f/mkoqzdlo'

/** Locale-invariant facts — same convention as `Footer.tsx`'s own `CONTACT`
 * constant and the literals already duplicated in `site/jsonld.ts`: these
 * aren't translation strings, so they don't belong in the i18n dictionaries. */
const CONTACT = {
  email: 'info@applexium.com',
  phone: '+373 78 76 87 65',
  address: 'Mihai Viteazul 2a, Chișinău, Moldova',
}

type Status = 'idle' | 'submitting' | 'success' | 'error'

/**
 * The form is the room: one tall arch in the wall, lit from above, with the
 * Formspree form standing in it; the page's one sentence and the direct
 * contacts are written on the wall beside it. When a message has gone, the
 * arch opens onto the sky and says so.
 *
 * Field `name` attributes (`fullName` / `email` / `companyName` / `message`)
 * are what Formspree routes on, so they can't drift even by a character.
 *
 * Submission is intercepted so a successful post can render an inline
 * confirmation instead of leaving the SPA for Formspree's own thank-you
 * page. `action`/`method` stay on the `<form>` regardless, both because
 * that's what a JS-disabled visitor needs and as the literal target the
 * error-path fallback below re-uses.
 *
 * Validation is the browser's own (`required`, `type="email"`): the first
 * invalid field is focused and announced natively. The stylesheet only adds
 * the look of an invalid field and a visible line under it (`:user-invalid`).
 *
 * Motion: the title's lettering, then the arch and its fields arriving in
 * turn — only on a client-side navigation, under the curtain. A page painted
 * by the server is left exactly as it was painted (motion/firstLoad.ts), and
 * reduced motion gets the settled room.
 */
export default function Contacts() {
  const lang = useLang()
  const reduced = useReducedMotion()
  const painted = useServerPainted()
  const [status, setStatus] = useState<Status>('idle')
  // The arch keeps the height it had with the form in it, so the page does
  // not jump when the confirmation (much shorter) takes the form's place.
  const [heldHeight, setHeldHeight] = useState<number | undefined>(undefined)
  const rootRef = useRef<HTMLElement>(null)
  const archRef = useRef<HTMLDivElement>(null)
  const sentRef = useRef<HTMLDivElement>(null)
  const submitRef = useRef<HTMLButtonElement>(null)
  const wasSent = useRef(false)
  useMagnetic(submitRef)

  useLayoutEffect(() => {
    const root = rootRef.current
    if (!root || reduced || painted) return
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: easeOut }, delay: CURTAIN_SECONDS })
      tl.from('.contact__arch', { yPercent: 9, opacity: 0, duration: 1.3 }, 0)
        .from('.contact__intro', { y: 18, opacity: 0, duration: 1 }, 0.35)
        .from('.contact__form > *', { y: 22, opacity: 0, duration: 0.95, stagger: 0.07 }, 0.4)
        .from('.contact__line', { y: 16, opacity: 0, duration: 0.9, stagger: 0.08 }, 0.6)
    }, root)
    return () => ctx.revert()
  }, [reduced, painted])

  // Keyboard and screen-reader users follow the swap: to the confirmation
  // once it stands in the arch, and back to the first field on "another".
  useEffect(() => {
    if (status === 'success') {
      wasSent.current = true
      sentRef.current?.focus({ preventScroll: true })
    } else if (status === 'idle' && wasSent.current) {
      wasSent.current = false
      document.getElementById('fullName')?.focus({ preventScroll: true })
    }
  }, [status])

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    // Proof of consent (Law 195/2024, art. 7(1)): there is no server of ours
    // behind Formspree, so the submission itself carries the record — the
    // checkbox value, policy version and text (static hidden inputs) plus the
    // moment of submission, stamped here so the no-JS fallback below sends it too.
    const consentAt = form.elements.namedItem('consent_at')
    if (consentAt instanceof HTMLInputElement) consentAt.value = new Date().toISOString()
    setStatus('submitting')

    try {
      const res = await fetch(FORMSPREE_ENDPOINT, {
        method: 'POST',
        body: new FormData(form),
        headers: { Accept: 'application/json' },
      })
      if (!res.ok) throw new Error(`Formspree responded ${res.status}`)
      form.reset()
      setHeldHeight(archRef.current?.offsetHeight)
      setStatus('success')
    } catch {
      setStatus('error')
      // Belt-and-suspenders: if `fetch` itself is what's broken (an
      // ad-blocker or CORS quirk on a third-party host, not a real rejection
      // from Formspree), a plain <form> POST navigation still usually gets
      // through. `form.submit()` — not `.requestSubmit()` — bypasses the
      // `submit` event entirely, so this can't re-enter this handler.
      window.setTimeout(() => form.submit(), 1600)
    }
  }

  function writeAnother() {
    setHeldHeight(undefined)
    setStatus('idle')
  }

  const sent = status === 'success'
  const busy = status === 'submitting'

  return (
    <>
      <Seo page="contacts" lang={lang} jsonLd={[contactPageJsonLd(lang)]} />

      <section ref={rootRef} className="contact" aria-labelledby="contact-title">
        <div className="wrap contact__grid">
          <header className="contact__head">
            <Title as="h1" id="contact-title" className="contact__title" text={t(lang, 'contacts.title')} mode="rise" />
            <p className="lead contact__intro">{t(lang, 'contacts.intro')}</p>
          </header>

          <div
            ref={archRef}
            className={`contact__arch${sent ? ' is-sent' : ''}`}
            style={heldHeight ? { minHeight: heldHeight } : undefined}
          >
            <span className="contact__sky" aria-hidden="true" />

            {sent ? (
              <div ref={sentRef} className="contact__sent" role="status" tabIndex={-1}>
                <h2 className="contact__sent-title">{t(lang, 'contacts.form.successTitle')}</h2>
                <p className="contact__sent-text">{t(lang, 'contacts.form.successText')}</p>
                <button type="button" className="textlink contact__again" onClick={writeAnother}>
                  {t(lang, 'contacts.form.successReset')}
                </button>
              </div>
            ) : (
              <form
                className="contact__form"
                action={FORMSPREE_ENDPOINT}
                method="POST"
                aria-labelledby="contact-title"
                aria-busy={busy}
                onSubmit={handleSubmit}
              >
                <div className="contact__pair">
                  <div className="field">
                    <label htmlFor="fullName">{t(lang, 'contacts.form.fullName.label')}</label>
                    <input id="fullName" name="fullName" type="text" autoComplete="name" required />
                    <p className="field__error">{t(lang, 'contacts.form.invalid.fullName')}</p>
                  </div>
                  <div className="field">
                    <label htmlFor="workEmail">{t(lang, 'contacts.form.email.label')}</label>
                    <input
                      id="workEmail"
                      name="email"
                      type="email"
                      placeholder={t(lang, 'contacts.form.email.placeholder')}
                      autoComplete="email"
                      required
                    />
                    <p className="field__error">{t(lang, 'contacts.form.invalid.email')}</p>
                  </div>
                </div>

                <div className="field">
                  <label htmlFor="companyName">
                    {t(lang, 'contacts.form.companyName.label')}{' '}
                    <span className="field__optional">{t(lang, 'contacts.form.companyName.optional')}</span>
                  </label>
                  <input id="companyName" name="companyName" type="text" autoComplete="organization" />
                </div>

                <div className="field">
                  <label htmlFor="message">{t(lang, 'contacts.form.message.label')}</label>
                  <textarea
                    id="message"
                    name="message"
                    rows={3}
                    placeholder={t(lang, 'contacts.form.message.placeholder')}
                    required
                  />
                  <p className="field__error">{t(lang, 'contacts.form.invalid.message')}</p>
                </div>

                <div className="consent">
                  <input
                    id="consent"
                    name="consent"
                    type="checkbox"
                    value={`privacy-policy@${POLICY_VERSION}`}
                    required
                    aria-describedby="consent-note"
                  />
                  <label htmlFor="consent">
                    {t(lang, 'contacts.form.consent.before')}
                    <Link to={localePath(lang, 'privacy-policy')} target="_blank" rel="noopener">
                      {t(lang, 'contacts.form.consent.link')}
                    </Link>
                    {t(lang, 'contacts.form.consent.after')}
                  </label>
                  <p className="field__error consent__error">{t(lang, 'contacts.form.invalid.consent')}</p>
                  <p id="consent-note" className="consent__note">
                    {t(lang, 'contacts.form.consent.note')}
                  </p>
                </div>
                <input type="hidden" name="consent_version" value={POLICY_VERSION} />
                <input
                  type="hidden"
                  name="consent_text"
                  value={`${t(lang, 'contacts.form.consent.before')}${t(lang, 'contacts.form.consent.link')}${t(lang, 'contacts.form.consent.after')}`}
                />
                <input type="hidden" name="consent_lang" value={lang} />
                <input type="hidden" name="consent_at" defaultValue="" />

                <div className="contact__send">
                  <button ref={submitRef} type="submit" className="pill pill--ink contact__submit" disabled={busy}>
                    <span className="pill__in">
                      {busy ? t(lang, 'contacts.form.sending') : t(lang, 'contacts.form.submit')}
                    </span>
                  </button>

                  {status === 'error' && (
                    <p className="contact__error" role="alert">
                      {t(lang, 'contacts.form.error')}
                    </p>
                  )}
                </div>
              </form>
            )}
          </div>

          <dl className="contact__lines rows">
            <div className="contact__line">
              <dt className="label label--quiet">{t(lang, 'contacts.info.emailLabel')}</dt>
              <dd>
                <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>
              </dd>
            </div>
            <div className="contact__line">
              <dt className="label label--quiet">{t(lang, 'contacts.info.phoneLabel')}</dt>
              <dd>
                <a href={`tel:${CONTACT.phone.replace(/\s+/g, '')}`}>{CONTACT.phone}</a>
              </dd>
            </div>
            <div className="contact__line">
              <dt className="label label--quiet">{t(lang, 'contacts.info.addressLabel')}</dt>
              <dd>{CONTACT.address}</dd>
            </div>
          </dl>
        </div>
      </section>
    </>
  )
}
