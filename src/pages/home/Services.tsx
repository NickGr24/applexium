import { type CSSProperties, useEffect, useRef, useState } from 'react'
import { Arch } from '../../components/Arch'
import { Room } from '../../components/Room'
import { type Lang, t } from '../../i18n'
import { easeOut, gsap, ScrollTrigger } from '../../motion/gsap'
import { useReducedMotion } from '../../motion/useReducedMotion'
import { useScrollVar } from '../../motion/useScrollVar'

const SERVICES = ['web', 'ai', 'saas', 'compliance', 'integrations', 'advisory'] as const

/**
 * One row holds the ink band at a time: the row the pointer is on, otherwise
 * the row the scroll has reached, so the list is alive on touch too. `dir`
 * is the way focus is travelling: the band enters through the edge it comes
 * from and leaves through the one it is heading for (React Bits'
 * FlowingMenu move, in GSAP).
 */
function ServiceRow({
  title,
  text,
  index,
  active,
  dir,
  onEnter,
}: {
  title: string
  text: string
  index: number
  active: boolean
  dir: 1 | -1
  onEnter: (index: number) => void
}) {
  const band = useRef<HTMLDivElement>(null)
  const inner = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  const was = useRef(false)

  useEffect(() => {
    if (reduced || !band.current || !inner.current || was.current === active) return
    was.current = active
    gsap.killTweensOf([band.current, inner.current])
    if (active) {
      const from = dir === 1 ? -101 : 101
      gsap.set(band.current, { y: 0, yPercent: from })
      gsap.set(inner.current, { y: 0, yPercent: -from })
      gsap.to([band.current, inner.current], { yPercent: 0, duration: 0.8, ease: easeOut })
    } else {
      const to = dir === 1 ? 101 : -101
      gsap.to(band.current, { y: 0, yPercent: to, duration: 0.8, ease: easeOut })
      gsap.to(inner.current, { y: 0, yPercent: -to, duration: 0.8, ease: easeOut })
    }
  }, [active, dir, reduced])

  return (
    <li
      className="svc__row"
      style={{ '--i': index } as CSSProperties}
      onPointerEnter={(e) => e.pointerType === 'mouse' && onEnter(index)}
    >
      <div className="svc__cell">
        <h3 className="svc__title">{title}</h3>
        <p className="svc__text">{text}</p>
      </div>
      {/* The ink echo of the same row; decorative, so hidden from AT. */}
      <div className="svc__band" ref={band} aria-hidden="true">
        <div className="svc__cell" ref={inner}>
          <p className="svc__title">{title}</p>
          <p className="svc__text">{text}</p>
        </div>
      </div>
    </li>
  )
}

/** Block 5: the six services, as a full-width list on a field of the second
 * wall tone. */
export function Services({ lang }: { lang: Lang }) {
  const section = useScrollVar<HTMLElement>('--p')
  const list = useRef<HTMLUListElement>(null)
  const reduced = useReducedMotion()
  const [focus, setFocus] = useState<number | null>(null)
  const [hover, setHover] = useState<number | null>(null)
  const active = hover ?? focus
  const last = useRef<number | null>(null)
  const dir = useRef<1 | -1>(1)
  if (active !== last.current) {
    if (active !== null && last.current !== null) dir.current = active > last.current ? 1 : -1
    last.current = active
  }

  useEffect(() => {
    const el = list.current
    if (!el || reduced) return
    el.classList.add('is-armed')
    const draw = ScrollTrigger.create({
      trigger: el,
      start: 'top 82%',
      once: true,
      onEnter: () => el.classList.add('is-in'),
    })
    const n = SERVICES.length
    const follow = ScrollTrigger.create({
      trigger: el,
      start: 'top 62%',
      end: 'bottom 46%',
      onUpdate: (self) => {
        dir.current = self.direction === 1 ? 1 : -1
        setFocus(Math.min(n - 1, Math.floor(self.progress * n)))
      },
      onToggle: (self) => {
        if (!self.isActive) {
          dir.current = self.direction === 1 ? 1 : -1
          setFocus(null)
        }
      },
    })
    return () => {
      draw.kill()
      follow.kill()
      el.classList.remove('is-armed', 'is-in')
    }
  }, [reduced])

  return (
    <Room
      id="servicii"
      ref={section}
      className="svc"
      variant="field"
      bleed
      title={t(lang, 'home.services.title')}
      mode="rise"
      decor={<Arch className="svc__arch" />}
    >
      <ul className="svc__list" ref={list} onPointerLeave={() => setHover(null)}>
        {SERVICES.map((key, i) => (
          <ServiceRow
            key={key}
            title={t(lang, `home.services.${key}.title`)}
            text={t(lang, `home.services.${key}.text`)}
            index={i}
            active={active === i}
            dir={dir.current}
            onEnter={setHover}
          />
        ))}
      </ul>
    </Room>
  )
}
