import { useEffect, useRef, useState } from 'react'
import { t, useLang } from '../i18n'
import type { Ambience } from '../motion/sound'

/**
 * The sound switch, site-wide (mounted once from SiteLayout). Off until
 * pressed, and lazy all the way down: before the first press there is no
 * AudioContext, no audio node, no listener — not even the synth's code (it
 * is a dynamic import started by that press). While on, scroll speed opens
 * the ambience's filter and controls answer with a tick. Sound never
 * autoplays and is not remembered across page loads.
 *
 * Client-only (rendered after hydration): without JavaScript it could do
 * nothing, so the static HTML carries no dead control.
 * tests/sound.test.tsx pins "nothing before the press" and the teardown.
 */
export function SoundToggle() {
  const lang = useLang()
  const [mounted, setMounted] = useState(false)
  const [on, setOn] = useState(false)
  const amb = useRef<Ambience | null>(null)
  const wanted = useRef(false)

  useEffect(() => {
    setMounted(true)
    return () => {
      wanted.current = false
      amb.current?.dispose()
      amb.current = null
    }
  }, [])

  useEffect(() => {
    if (!on) return
    let lastY = window.scrollY
    let lastT = performance.now()
    let energy = 0
    let raf = 0
    const loop = () => {
      const now = performance.now()
      const dt = Math.max(16, now - lastT)
      const speed = Math.abs(window.scrollY - lastY) / dt // px per ms
      lastY = window.scrollY
      lastT = now
      energy += (Math.min(1, speed / 2.2) - energy) * 0.08
      amb.current?.setEnergy(energy)
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)

    let hovered: Element | null = null
    const onOver = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      const el = (e.target as Element | null)?.closest?.('a, button') ?? null
      if (el && el !== hovered) amb.current?.tick('hover')
      hovered = el
    }
    const onDown = (e: PointerEvent) => {
      if ((e.target as Element | null)?.closest?.('a, button')) amb.current?.tick('press')
    }
    document.addEventListener('pointerover', onOver, { passive: true })
    document.addEventListener('pointerdown', onDown, { passive: true })
    return () => {
      cancelAnimationFrame(raf)
      document.removeEventListener('pointerover', onOver)
      document.removeEventListener('pointerdown', onDown)
    }
  }, [on])

  const toggle = async () => {
    const next = !on
    wanted.current = next
    setOn(next)
    if (!next) {
      amb.current?.stop()
      return
    }
    if (!amb.current) {
      // The press is the user gesture; the context is created inside the
      // promise chain it started, which browsers still honour.
      const { createAmbience } = await import('../motion/sound')
      if (!amb.current) amb.current = createAmbience()
    }
    // Pressed off again (or unmounted) while the synth was loading.
    if (!wanted.current) return
    void amb.current.start()
  }

  if (!mounted) return null
  return (
    <button
      type="button"
      className={`sound${on ? ' is-on' : ''}`}
      aria-pressed={on}
      onClick={toggle}
    >
      <span className="sound__bars" aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
      </span>
      {t(lang, 'sound.label')}
    </button>
  )
}
