// @vitest-environment jsdom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// The home page's three product windows (Legalia, Precedentia, Emmi) each
// open onto a WebGL sky. The rule this file pins — it replaces the old
// `liveSlides()` test of the product showcase — is the same one: only the
// window being looked at holds a live WebGL context (two during a hand-over
// from one window to the next), never all three.
//
// The canvases are stubs that record mount / unmount; a real one creates its
// GL context on mount and loses it on unmount.
const { live } = vi.hoisted(() => ({ live: new Set<string>() }))

vi.mock('../src/scenes/IridescenceCanvas', async () => {
  const { useEffect } = await import('react')
  return {
    IridescenceCanvas: () => {
      useEffect(() => {
        live.add('legalia')
        return () => void live.delete('legalia')
      }, [])
      return null
    },
  }
})
vi.mock('../src/scenes/GalaxyRBCanvas', async () => {
  const { useEffect } = await import('react')
  return {
    GalaxyRBCanvas: () => {
      useEffect(() => {
        live.add('precedentia')
        return () => void live.delete('precedentia')
      }, [])
      return null
    },
  }
})
vi.mock('../src/scenes/ThreadsCanvas', async () => {
  const { useEffect } = await import('react')
  return {
    ThreadsCanvas: () => {
      useEffect(() => {
        live.add('emmi')
        return () => void live.delete('emmi')
      }, [])
      return null
    },
  }
})

import { PRODUCT_ORDER, ProductSky } from '../src/pages/home/Products'

declare global {
  // eslint-disable-next-line no-var
  var IS_REACT_ACT_ENVIRONMENT: boolean
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true

let host: HTMLDivElement
let root: Root
/** One observer per window, in mount order. */
let observers: { el: Element | null; cb: (entries: { isIntersecting: boolean }[]) => void }[]

beforeEach(() => {
  live.clear()
  observers = []
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      entry: (typeof observers)[number]
      constructor(cb: (entries: { isIntersecting: boolean }[]) => void) {
        this.entry = { el: null, cb }
        observers.push(this.entry)
      }
      observe(el: Element) {
        this.entry.el = el
      }
      disconnect() {}
    },
  )
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
})

afterEach(async () => {
  await act(async () => root.unmount())
  host.remove()
  vi.unstubAllGlobals()
})

const wait = (ms: number) => act(async () => new Promise((r) => setTimeout(r, ms)))

/** Says which windows are on screen, by product. */
async function look(...onScreen: string[]) {
  await act(async () => {
    for (const o of observers) {
      const product = o.el?.closest('[data-window]')?.getAttribute('data-window')
      o.cb([{ isIntersecting: onScreen.includes(product ?? '') }])
    }
  })
  await wait(50) // the lazy canvases resolve
}

describe('home product windows', () => {
  it('are Legalia, Precedentia, Emmi — in that order, Emmi not first', () => {
    expect(PRODUCT_ORDER).toEqual(['legalia', 'precedentia', 'emmi'])
  })

  it('hold a WebGL context only for the window being looked at', async () => {
    await act(async () =>
      root.render(
        <>
          {PRODUCT_ORDER.map((product) => (
            <div key={product} data-window={product}>
              <ProductSky product={product} tier="high" />
            </div>
          ))}
        </>,
      ),
    )
    if (document.readyState !== 'complete') window.dispatchEvent(new Event('load'))
    await wait(400) // past the load + idle gate
    expect(observers).toHaveLength(3)
    expect([...live], 'nothing is live before a window is on screen').toEqual([])

    await look('legalia')
    expect([...live]).toEqual(['legalia'])

    // A hand-over: one window leaving, the next arriving.
    await look('legalia', 'precedentia')
    expect([...live].sort()).toEqual(['legalia', 'precedentia'])

    await look('precedentia')
    expect([...live], 'the window left behind releases its context').toEqual(['precedentia'])

    await look('emmi')
    expect([...live]).toEqual(['emmi'])

    await look()
    expect([...live], 'no window on screen, no context').toEqual([])
  })

  it('every window keeps its poster whatever is live', async () => {
    await act(async () =>
      root.render(
        <>
          {PRODUCT_ORDER.map((product) => (
            <ProductSky key={product} product={product} tier="static" />
          ))}
        </>,
      ),
    )
    for (const product of PRODUCT_ORDER) {
      expect(host.querySelector(`.scene__poster .sky--${product}`), product).not.toBeNull()
    }
    expect(host.querySelector('.scene__canvas')).toBeNull()
  })
})
