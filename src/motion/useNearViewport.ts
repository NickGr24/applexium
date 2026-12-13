import { type RefObject, useEffect, useRef, useState } from 'react'

/** `[ref, near]` — `near` is true while the element is within `margin` of
 * the viewport (an IntersectionObserver rootMargin, e.g. '25% 0px'). False
 * on the server and until the first observation. */
export function useNearViewport<T extends HTMLElement>(margin = '25% 0px'): [RefObject<T | null>, boolean] {
  const ref = useRef<T | null>(null)
  const [near, setNear] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(([entry]) => setNear(entry.isIntersecting), { rootMargin: margin })
    io.observe(el)
    return () => io.disconnect()
  }, [margin])
  return [ref, near]
}
