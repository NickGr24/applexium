/**
 * "Was this markup already painted by the server?"
 *
 * Every page is static HTML first: the visitor sees it before any script
 * runs. A reveal that hides its element and brings it back (a title rising
 * through its masks, a block fading up) must therefore NOT play on something
 * the visitor is already looking at — it would blink out and return — and it
 * must not delay the first paint either (the headline is the LCP element).
 * On a client-side navigation the same content mounts fresh, under the page
 * transition's curtain, and the full choreography can play.
 *
 * `isFirstLoad()` is true from the first byte until the first client-side
 * route change (`endFirstLoad()`, called by SiteLayout), and always true on
 * the server. Components capture it once at mount with `useServerPainted()`.
 */
import { useState } from 'react'

let first = true

export function isFirstLoad(): boolean {
  return first
}

export function endFirstLoad(): void {
  first = false
}

/** True for a component instance that hydrated server-rendered markup. */
export function useServerPainted(): boolean {
  return useState(isFirstLoad)[0]
}

/** True when `el` hydrated server markup AND is in the viewport right now:
 * the visitor has seen it, so entrance animations should leave it alone. */
export function alreadySeen(el: Element, painted: boolean): boolean {
  return painted && el.getBoundingClientRect().top < window.innerHeight
}

/** Seconds the page-transition curtain takes to cover the viewport
 * (PageTransition.tsx). A page mounted by a client-side navigation is under
 * the curtain for about this long. */
export const CURTAIN_SECONDS = 0.6

/**
 * How long an entrance at the top of a page should wait: a page that was
 * just mounted by a client-side navigation holds its opening until the
 * curtain lifts, so the move is seen rather than spent behind it. 0 for
 * server-painted pages and for anything below the first screen.
 */
export function entranceDelay(el: Element, painted: boolean): number {
  if (painted) return 0
  const top = el.getBoundingClientRect().top + window.scrollY
  return top < window.innerHeight ? CURTAIN_SECONDS : 0
}
