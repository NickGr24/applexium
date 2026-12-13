import { useLayoutEffect, useRef } from 'react'
import { alreadySeen, useServerPainted } from '../motion/firstLoad'
import { easeOut, gsap } from '../motion/gsap'
import { useReducedMotion } from '../motion/useReducedMotion'

/**
 * Reveal-on-enter: wraps a block so it lifts and fades in once as it enters
 * the viewport. With `stagger`, the wrapper's direct children arrive one
 * after another instead of the block as a whole.
 *
 * Props: `children`, `className?`, `as?` (default div), `stagger?` (seconds
 * between children), `y?` (px of lift, default 28).
 *
 * Content always renders: the start state is set by script, so the server
 * HTML, reduced motion and a no-JS visitor see the settled block, and a
 * block already on screen when the page hydrates is left alone.
 */
export function RevealText({
  children,
  className,
  as: Tag = 'div',
  stagger,
  y = 28,
}: {
  children: React.ReactNode
  className?: string
  as?: 'div' | 'ul' | 'ol' | 'section' | 'p'
  stagger?: number
  y?: number
}) {
  const ref = useRef<HTMLDivElement & HTMLUListElement & HTMLOListElement & HTMLParagraphElement>(null)
  const reduced = useReducedMotion()
  const painted = useServerPainted()

  useLayoutEffect(() => {
    const el = ref.current
    if (reduced || !el || alreadySeen(el, painted)) return
    const ctx = gsap.context(() => {
      gsap.from(stagger ? Array.from(el.children) : el, {
        y,
        opacity: 0,
        duration: 1.2,
        ease: easeOut,
        stagger: stagger ?? 0,
        scrollTrigger: { trigger: el, start: 'top 84%', once: true },
      })
    }, el)
    return () => ctx.revert()
  }, [reduced, painted, stagger, y])

  return (
    <Tag ref={ref} className={className}>
      {children}
    </Tag>
  )
}

export { RevealText as Reveal }
