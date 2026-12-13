import { Fragment, useEffect, useRef, useState } from 'react'
import {
  CASE_STUDIES,
  CLIENT_LOGOS,
  CONTACT_HREF,
  FAQ,
  FAQ_TITLE,
  FINAL,
  FOOTER,
  MANIFESTO,
  PORTFOLIO,
  SERVICES,
  SERVICES_TITLE,
  STATS,
  STATS_TITLE,
} from '../shared/content'
import {
  easeOut,
  gsap,
  ScrollTrigger,
  useNearViewport,
  useReducedMotion,
  useScrollVar,
  useSmoothScroll,
} from '../shared/motion'
import { LEGAL_HREFS, PROJECTS_HREF, UI } from './extra'
import { Arrow, Hero, Nav } from './Hero'
import { Products } from './Products'

/* ------------------------------------------------------------ manifesto */

const WORDS = MANIFESTO.split(' ')

/** The statement starts redacted — an ink bar over every word — and scroll
 * lifts the bars off one after another. Without JS, or under reduced motion,
 * there are no bars at all. */
function Manifesto() {
  const sectionRef = useScrollVar<HTMLElement>('--p')
  const textRef = useRef<HTMLParagraphElement | null>(null)
  const reduced = useReducedMotion()

  useEffect(() => {
    const text = textRef.current
    if (!text || reduced) return
    const bars = Array.from(text.querySelectorAll<HTMLElement>('.w i'))
    const spread = 5
    const set = (progress: number) => {
      const front = progress * (bars.length + spread)
      bars.forEach((bar, k) => {
        const lifted = Math.min(1, Math.max(0, (front - k) / spread))
        bar.style.setProperty('--b', (1 - lifted).toFixed(3))
      })
    }
    const st = ScrollTrigger.create({
      trigger: text,
      start: 'top 82%',
      end: 'bottom 55%',
      onUpdate: (self) => set(self.progress),
      onRefresh: (self) => set(self.progress),
    })
    return () => {
      st.kill()
      bars.forEach((bar) => bar.style.removeProperty('--b'))
    }
  }, [reduced])

  return (
    <section ref={sectionRef} className="mani f-paper">
      <div className="mani__quarter" aria-hidden="true" />
      <div className="grid">
        <p ref={textRef} className="mani__text d">
          {WORDS.map((word, i) => (
            <span key={i}>
              <span className="w">
                {word}
                <i aria-hidden="true" />
              </span>{' '}
            </span>
          ))}
        </p>
      </div>
    </section>
  )
}

/* -------------------------------------------------------- velocity band */

/** The six service titles as one line of type whose speed and direction
 * follow the scroll (after React Bits' ScrollVelocity, on the GSAP ticker).
 * Runs only while on screen; under reduced motion it is a wrapped list. */
function VelocityBand() {
  const reduced = useReducedMotion()
  const [ref, near] = useNearViewport<HTMLDivElement>('10% 0px')
  const trackRef = useRef<HTMLDivElement | null>(null)
  const state = useRef({ x: 0, dir: -1, vel: 0 })

  useEffect(() => {
    const track = trackRef.current
    if (!track || reduced || !near) return
    const set = track.firstElementChild as HTMLElement
    let width = set.offsetWidth
    const ro = new ResizeObserver(() => (width = set.offsetWidth))
    ro.observe(set)
    let lastY = scrollY
    const s = state.current
    const tick = (_time: number, delta: number) => {
      if (!width) return
      const y = scrollY
      const dy = y - lastY
      lastY = y
      if (dy !== 0) s.dir = dy > 0 ? -1 : 1
      s.vel += (Math.abs(dy) - s.vel) * 0.14
      s.x += s.dir * ((width / 42000) * delta + s.vel * 1.1)
      s.x = -((((-s.x % width) + width) % width))
      track.style.transform = `translate3d(${s.x.toFixed(1)}px,0,0)`
    }
    gsap.ticker.add(tick)
    return () => {
      gsap.ticker.remove(tick)
      ro.disconnect()
    }
  }, [reduced, near])

  const items = (hidden: boolean) => (
    <ul className="band__set" aria-hidden={hidden || undefined}>
      {SERVICES.map((service) => (
        <li key={service.key} className="band__item d">
          {service.title}
        </li>
      ))}
    </ul>
  )

  return (
    <div ref={ref} className={`band f-ink${reduced ? ' is-static' : ''}`} aria-hidden="true">
      <div ref={trackRef} className="band__track">
        {items(false)}
        {!reduced && items(true)}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------- services */

function Services() {
  const ref = useScrollVar<HTMLElement>('--p')
  return (
    <section ref={ref} id="servicii" className="services f-cobalt">
      <div className="grid services__head">
        <h2 className="services__title d">{SERVICES_TITLE}</h2>
        <div className="services__bar" aria-hidden="true" />
      </div>
      <ul className="services__rows">
        {SERVICES.map((service) => (
          <li key={service.key} className="srv">
            <h3 className="srv__title">{service.title}</h3>
            <p className="srv__text">{service.text}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}

/* ------------------------------------------------------------ portfolio */

const CASE_FIELD = ['f-ink', 'f-paper', 'f-cobalt']

function CaseRow({ item, index }: { item: (typeof CASE_STUDIES)[number]; index: number }) {
  const ref = useScrollVar<HTMLElement>('--p')
  return (
    <article ref={ref} className={`case ${CASE_FIELD[index % CASE_FIELD.length]}`}>
      <div className="case__meta">
        {item.logo && item.logoSize ? (
          <span className="case__logo">
            <img src={item.logo} width={item.logoSize[0]} height={item.logoSize[1]} alt="" loading="lazy" />
          </span>
        ) : (
          <span className="case__logo">{item.initials}</span>
        )}
        <span className="case__year">{item.year}</span>
      </div>
      <div className="case__body">
        <p className="case__sector">
          {item.client} · {item.sector}
        </p>
        <h3 className="case__title d">
          <a href={item.href}>{item.title}</a>
        </h3>
        <p className="case__summary">{item.summary}</p>
        <a className="link" href={item.href}>
          {PORTFOLIO.caseCta}
          <Arrow />
        </a>
      </div>
      <div className={`case__mark mark-${item.key}`} aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
    </article>
  )
}

function Portfolio() {
  return (
    <section id="portofoliu" className="folio">
      <div className="folio__head f-paper">
        <div className="grid">
          <h2 className="folio__title d">{PORTFOLIO.title}</h2>
          <a className="pill folio__all" href={PROJECTS_HREF}>
            {PORTFOLIO.all}
            <Arrow />
          </a>
        </div>
        <p className="folio__label">{PORTFOLIO.clients}</p>
        <ul className="clients">
          {CLIENT_LOGOS.map((c) => (
            <li key={c.name} className={c.plate === 'dark' ? 'is-dark' : undefined}>
              <img src={c.src} width={c.srcW} height={c.srcH} alt={c.name} loading="lazy" decoding="async" />
            </li>
          ))}
        </ul>
      </div>
      {CASE_STUDIES.map((item, i) => (
        <CaseRow key={item.key} item={item} index={i} />
      ))}
    </section>
  )
}

/* ---------------------------------------------------------------- stats */

/** Desktop: a sticky stage under a tall track; the row of numerals slides
 * sideways with the scroll, labels at their own rate, and whichever numeral
 * sits at the reading point is the lime one. Phones and reduced motion get the
 * same four figures as a ruled list (the CSS default). */
function Stats() {
  const rootRef = useRef<HTMLElement | null>(null)
  const reduced = useReducedMotion()

  useEffect(() => {
    const root = rootRef.current
    if (!root || reduced) return
    const track = root.querySelector<HTMLElement>('.stats__track')!
    const stage = root.querySelector<HTMLElement>('.stats__stage')!
    const row = root.querySelector<HTMLElement>('.stats__row')!
    const items = Array.from(root.querySelectorAll<HTMLElement>('.stat'))
    const wide = matchMedia('(min-width: 900px) and (min-height: 560px)')
    let slide: ScrollTrigger | null = null

    const update = (self: ScrollTrigger) => {
      const travel = Math.max(0, row.offsetWidth - stage.clientWidth)
      const x = -self.progress * travel
      row.style.transform = `translate3d(${x.toFixed(1)}px,0,0)`
      row.style.setProperty('--lag', self.progress.toFixed(4))
      const reading = stage.clientWidth * 0.4
      let best = 0
      let bestDistance = Infinity
      items.forEach((el, i) => {
        const distance = Math.abs(el.offsetLeft + el.offsetWidth / 2 + x - reading)
        if (distance < bestDistance) {
          bestDistance = distance
          best = i
        }
      })
      items.forEach((el, i) => el.toggleAttribute('data-active', i === best))
    }

    const apply = () => {
      slide?.kill()
      slide = null
      row.style.transform = ''
      items.forEach((el) => el.removeAttribute('data-active'))
      root.classList.toggle('is-kinetic', wide.matches)
      if (wide.matches) {
        slide = ScrollTrigger.create({
          trigger: track,
          start: 'top top',
          end: 'bottom bottom',
          onUpdate: update,
          onRefresh: update,
        })
      }
      ScrollTrigger.refresh()
    }
    apply()
    wide.addEventListener('change', apply)

    // Count up once, the first time the figures come into view.
    const counters = STATS.map((stat, i) => {
      const live = items[i].querySelector<HTMLElement>('.stat__live')!
      const value = { v: stat.value }
      return ScrollTrigger.create({
        trigger: root,
        start: 'top 65%',
        once: true,
        onEnter: () => {
          gsap.fromTo(
            value,
            { v: 0 },
            {
              v: stat.value,
              duration: 1.4 + i * 0.15,
              ease: easeOut,
              onUpdate: () => (live.textContent = `${Math.round(value.v)}${stat.suffix}`),
            },
          )
        },
      })
    })

    return () => {
      wide.removeEventListener('change', apply)
      slide?.kill()
      counters.forEach((c) => c.kill())
      root.classList.remove('is-kinetic')
      row.style.transform = ''
    }
  }, [reduced])

  return (
    <section ref={rootRef} className="stats f-ink">
      <div className="stats__track">
        <div className="stats__stage">
          <h2 className="stats__title d">{STATS_TITLE}</h2>
          <ul className="stats__row">
            {STATS.map((stat) => (
              <li key={stat.label} className="stat">
                <p className="stat__num d">
                  <span className="sr-only">{stat.display}</span>
                  <span className="stat__sizer" aria-hidden="true">
                    {stat.display}
                  </span>
                  <span className="stat__live" aria-hidden="true">
                    {stat.display}
                  </span>
                </p>
                <p className="stat__label">{stat.label}</p>
              </li>
            ))}
          </ul>
          <div className="stats__rule" aria-hidden="true" />
        </div>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ faq */

function Faq() {
  const [open, setOpen] = useState<number | null>(null)
  return (
    <section className="faq f-paper">
      <div className="grid">
        <h2 className="faq__title d">{FAQ_TITLE}</h2>
        <div className="faq__list">
          {FAQ.map((item, i) => {
            const isOpen = open === i
            return (
              <div key={item.q} className="faq__item" data-open={isOpen}>
                <h3>
                  <button
                    type="button"
                    className="faq__q"
                    id={`faq-q-${i}`}
                    aria-expanded={isOpen}
                    aria-controls={`faq-a-${i}`}
                    onClick={() => setOpen(isOpen ? null : i)}
                  >
                    <span>{item.q}</span>
                    <span className="faq__sign" aria-hidden="true" />
                  </button>
                </h3>
                <div className="faq__panel" id={`faq-a-${i}`} role="region" aria-labelledby={`faq-q-${i}`}>
                  <div className="faq__a">
                    <p>{item.a}</p>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}

/* ---------------------------------------------------------------- final */

/** Words that must not break inside themselves ("să-ți" at its hyphen). */
function Words({ text }: { text: string }) {
  return text.split(' ').map((word, i) => (
    <Fragment key={i}>
      <span className="nb">{word}</span>{' '}
    </Fragment>
  ))
}

function FinalContent({ ghost = false }: { ghost?: boolean }) {
  const Title = ghost ? 'p' : 'h2'
  return (
    <>
      <Title className="final__title d">
        <Words text={FINAL.title} />
      </Title>
      <div className="final__foot">
        <p className="final__text">{FINAL.text}</p>
        <a className="pill pill--big" href={CONTACT_HREF}>
          {FINAL.button}
          <Arrow />
        </a>
      </div>
    </>
  )
}

/** The page ends the way it began: a disc crosses the type and shows its
 * negative — here cobalt rising over lime as the section scrolls in. */
function Final() {
  const ref = useScrollVar<HTMLElement>('--p', { start: 'top bottom', end: 'bottom bottom', rest: 1 })
  return (
    <section ref={ref} id="contact" className="final f-lime">
      <div className="final__layer">
        <FinalContent />
      </div>
      <div className="final__layer final__layer--inv" aria-hidden="true" inert>
        <FinalContent ghost />
      </div>
    </section>
  )
}

/* --------------------------------------------------------------- footer */

function Footer() {
  const e = FOOTER.entity
  return (
    <footer className="foot f-ink">
      <img
        className="foot__mark"
        src="/brand/applexium-horizontal.png"
        width={726}
        height={180}
        alt="Applexium"
        loading="lazy"
      />
      <div className="grid foot__cols">
        <div className="foot__entity">
          <p>
            {FOOTER.operatedBy} {e.name} · IDNO {e.idno}
          </p>
          <p>{e.address}</p>
        </div>
        <ul className="foot__legal" aria-label={FOOTER.legalHeading}>
          {FOOTER.legal.map((label, i) => (
            <li key={label}>
              <a href={LEGAL_HREFS[i]}>{label}</a>
            </li>
          ))}
        </ul>
        <ul className="foot__contact">
          <li>
            <a href={`mailto:${e.email}`}>{e.email}</a>
          </li>
          <li>
            <a href={`tel:${e.phone.replace(/\s/g, '')}`}>{e.phone}</a>
          </li>
        </ul>
      </div>
      <p className="foot__base">
        © {new Date().getFullYear()} Applexium. {FOOTER.rights}
      </p>
    </footer>
  )
}

/* ----------------------------------------------------------------- page */

export function Page() {
  useSmoothScroll()

  // Webfont metrics change every measured position; re-measure once they land.
  useEffect(() => {
    let alive = true
    document.fonts.ready.then(() => alive && ScrollTrigger.refresh())
    return () => {
      alive = false
    }
  }, [])

  return (
    <>
      <a className="skip" href="#continut">
        {UI.skip}
      </a>
      <Nav />
      <div className="page">
        <main id="continut">
          <Hero />
          <Manifesto />
          <VelocityBand />
          <Products />
          <Services />
          <Portfolio />
          <Stats />
          <Faq />
          <Final />
        </main>
        <Footer />
      </div>
    </>
  )
}
