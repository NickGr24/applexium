import { useSyncExternalStore } from 'react'

/** Fine pointer with hover: where pointer-driven effects are allowed. */
export const FINE_POINTER = '(hover: hover) and (pointer: fine)'
/** The one layout breakpoint of the system (see components.css). */
export const NARROW = '(max-width: 860px)'

/**
 * A media query as state. SSR-safe: `false` on the server and during
 * hydration, then the real value — so use it for behaviour that is armed
 * after hydration, never to choose server markup.
 */
export function useMedia(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const m = window.matchMedia(query)
      m.addEventListener('change', onChange)
      return () => m.removeEventListener('change', onChange)
    },
    () => window.matchMedia(query).matches,
    () => false,
  )
}
