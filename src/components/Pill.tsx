import { type ReactNode, useRef } from 'react'
import { Link } from 'react-router-dom'
import { useMagnetic } from '../motion/useMagnetic'

/** The ↘ arrow. */
export function Arrow() {
  return (
    <svg className="arrow" viewBox="0 0 12 12" width="11" height="11" aria-hidden="true">
      <path d="M2 2 L10 10 M10 3.5 V10 H3.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  )
}

/** Two arrows in one small window: on hover of the enclosing link/button the
 * first leaves down-right and the second arrives from up-left, so the arrow
 * travels its own direction. Put it inside any `<a>`/`<button>`, or inside
 * anything that gets `.is-active`. */
export function ArrowSwap() {
  return (
    <span className="swap" aria-hidden="true">
      <Arrow />
      <Arrow />
    </span>
  )
}

type PillProps = {
  /** `ink` — the primary action (light pill); `line` — secondary (outlined);
   * `light` — dark pill for a pale surface. */
  tone?: 'ink' | 'light' | 'line'
  children: ReactNode
  className?: string
  tabIndex?: number
  /** A word the custom cursor carries while over this pill (`data-cursor`). */
  cursor?: string
  /** Hide the ↘ arrow (e.g. a submit button). */
  plain?: boolean
} & (
  | { href: string; target?: string; rel?: string; onClick?: () => void }
  | { href?: undefined; onClick: () => void; type?: 'button' | 'submit' }
)

/**
 * The site's button: a pill with the ↘ arrow swap and a magnetic lean toward
 * the pointer (fine pointers only, off under reduced motion).
 *
 * With `href` it is a link — a same-site path (leading "/") goes through
 * react-router's `<Link>`, so client-side routing and the page transition
 * handle it; anything else (`#anchor`, `https://…`, `mailto:`) is a plain
 * `<a>`. Without `href` it is a `<button>` calling `onClick`.
 */
export function Pill(props: PillProps) {
  const { tone = 'ink', children, className = '', tabIndex, cursor, plain } = props
  const ref = useRef<HTMLAnchorElement & HTMLButtonElement>(null)
  useMagnetic(ref)
  const cls = `pill pill--${tone}${className ? ` ${className}` : ''}`
  const inner = (
    <span className="pill__in">
      {children}
      {plain ? null : <ArrowSwap />}
    </span>
  )

  if (props.href === undefined) {
    return (
      <button ref={ref} type={props.type ?? 'button'} className={cls} tabIndex={tabIndex} data-cursor={cursor} onClick={props.onClick}>
        {inner}
      </button>
    )
  }
  if (props.href.startsWith('/')) {
    return (
      <Link ref={ref} to={props.href} target={props.target} rel={props.rel} className={cls} tabIndex={tabIndex} data-cursor={cursor} onClick={props.onClick}>
        {inner}
      </Link>
    )
  }
  return (
    <a ref={ref} href={props.href} target={props.target} rel={props.rel} className={cls} tabIndex={tabIndex} data-cursor={cursor} onClick={props.onClick}>
      {inner}
    </a>
  )
}
