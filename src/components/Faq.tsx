import { useEffect, useId, useState } from 'react'
import { ScrollTrigger } from '../motion/gsap'
import './faq.css'

export type FaqItem = { q: string; a: string }

/**
 * Question-and-answer accordion on hairlines. Items open independently;
 * `defaultOpen` (index, default 0) is open on first render so the
 * pre-rendered HTML ships with one visible answer.
 *
 * Props: `items: { q, a }[]`, `defaultOpen?: number` (-1 for none).
 *
 * Every answer stays in the DOM whether or not its item is open — collapsing
 * animates a grid track to 0fr, it does not unmount — which is what lets the
 * FAQPage structured data mirror the page: crawlers read the text whatever
 * is open, and the <noscript> rule expands all of them for a visitor whose
 * JavaScript never runs. Closed panels become `inert` only after hydration,
 * for the same reason.
 */
export function Faq({ items, defaultOpen = 0 }: { items: FaqItem[]; defaultOpen?: number }) {
  const [open, setOpen] = useState<ReadonlySet<number>>(() => new Set(defaultOpen >= 0 ? [defaultOpen] : []))
  const [hydrated, setHydrated] = useState(false)
  const id = useId()
  useEffect(() => setHydrated(true), [])

  const toggle = (i: number) =>
    setOpen((prev) => {
      const next = new Set(prev)
      if (next.has(i)) next.delete(i)
      else next.add(i)
      return next
    })

  return (
    <ul className="faq">
      <noscript dangerouslySetInnerHTML={{ __html: '<style>.faq__panel{grid-template-rows:1fr}</style>' }} />
      {items.map((item, i) => {
        const isOpen = open.has(i)
        return (
          <li className={`faq__item${isOpen ? ' is-open' : ''}`} key={item.q}>
            <h3 className="faq__q">
              <button
                type="button"
                className="faq__btn"
                id={`${id}q${i}`}
                aria-controls={`${id}a${i}`}
                aria-expanded={isOpen}
                onClick={() => toggle(i)}
              >
                <span>{item.q}</span>
                <i className="faq__mark" aria-hidden="true" />
              </button>
            </h3>
            <div
              className="faq__panel"
              id={`${id}a${i}`}
              role="region"
              aria-labelledby={`${id}q${i}`}
              inert={hydrated && !isOpen}
              // The page below moves when a panel opens: scroll-scrubbed
              // scenes further down must re-measure.
              onTransitionEnd={(e) => e.propertyName === 'grid-template-rows' && ScrollTrigger.refresh()}
            >
              <div>
                <p>{item.a}</p>
              </div>
            </div>
          </li>
        )
      })}
    </ul>
  )
}
