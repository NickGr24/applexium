// @vitest-environment jsdom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// jsdom has no WebGL: OGL is replaced by a shape-compatible stub so the
// scene components can mount. What the tests assert on is *how often* a
// scene asks for a new renderer — i.e. whether a plain re-render tears the
// WebGL context down — and *when* a canvas is mounted at all, not what OGL
// draws.
const { rendererCtor } = vi.hoisted(() => ({ rendererCtor: vi.fn() }))

vi.mock('ogl', () => {
  const makeGl = () => ({
    canvas: document.createElement('canvas'),
    BLEND: 1,
    SRC_ALPHA: 2,
    ONE_MINUS_SRC_ALPHA: 3,
    ONE: 4,
    enable() {},
    blendFunc() {},
    clearColor() {},
    getExtension: () => null,
  })
  class Renderer {
    gl: ReturnType<typeof makeGl>
    constructor(opts: unknown) {
      rendererCtor(opts)
      this.gl = makeGl()
    }
    setSize() {}
    render() {}
  }
  class Program {
    uniforms: Record<string, { value: unknown }>
    constructor(_gl: unknown, opts: { uniforms: Record<string, { value: unknown }> }) {
      this.uniforms = opts.uniforms
    }
  }
  class Mesh {}
  class Triangle {
    attributes: Record<string, unknown> = { uv: {} }
  }
  class Color {
    r = 0
    g = 0
    b = 0
  }
  return { Renderer, Program, Mesh, Triangle, Color }
})

import { GalaxyRBCanvas } from '../src/scenes/GalaxyRBCanvas'
import { IridescenceBackground } from '../src/scenes/IridescenceBackground'
import { IridescenceCanvas } from '../src/scenes/IridescenceCanvas'
import { SceneSlot } from '../src/scenes/SceneSlot'
import { holdStage } from '../src/motion/stage'
import { IRIDESCENCE } from '../src/site/palette'

declare global {
  // eslint-disable-next-line no-var
  var IS_REACT_ACT_ENVIRONMENT: boolean
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true

let host: HTMLDivElement
let root: Root
/** Reports the slot as near / away from the viewport. */
let notify: (isIntersecting: boolean) => void

beforeEach(() => {
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => window.setTimeout(() => cb(performance.now()), 16))
  vi.stubGlobal('cancelAnimationFrame', (id: number) => window.clearTimeout(id))
  notify = () => undefined
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(cb: (entries: { isIntersecting: boolean }[]) => void) {
        notify = (isIntersecting) => cb([{ isIntersecting }])
      }
      observe() {}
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

const render = (el: React.ReactElement) => act(async () => root.render(el))
const wait = (ms: number) => act(async () => new Promise((r) => setTimeout(r, ms)))
/** Past `load` and the 200ms no-requestIdleCallback fallback the gate uses. */
const settle = async () => {
  if (document.readyState !== 'complete') window.dispatchEvent(new Event('load'))
  await wait(400)
}

describe('GalaxyRBCanvas', () => {
  it('keeps one WebGL renderer across pause/resume re-renders', async () => {
    rendererCtor.mockClear()
    await render(<GalaxyRBCanvas paused={false} />)
    expect(rendererCtor).toHaveBeenCalledTimes(1)

    await render(<GalaxyRBCanvas paused={true} />)
    await render(<GalaxyRBCanvas paused={false} />)
    expect(rendererCtor, 'a paused toggle must not rebuild the WebGL context').toHaveBeenCalledTimes(1)
  })
})

describe('IridescenceCanvas', () => {
  it('keeps one WebGL renderer across parent re-renders (palette constants, not inline arrays)', async () => {
    rendererCtor.mockClear()
    const s = IRIDESCENCE.air
    const el = () => <IridescenceCanvas color={s.color} base={s.base} blend={s.blend} chroma={s.chroma} speed={s.speed} />
    await render(el())
    await render(el())
    await render(el())
    expect(rendererCtor, 'a re-render with the same palette must not rebuild the WebGL context').toHaveBeenCalledTimes(1)
  })
})

describe('SceneSlot', () => {
  const Canvas = () => <div data-canvas />
  const canvas = () => host.querySelector('[data-canvas]')
  const poster = () => host.querySelector('[data-poster]')

  it("renders only the poster on the 'static' tier, whatever the viewport says", async () => {
    await render(
      <SceneSlot tier="static" poster={<div data-poster />}>
        {() => <Canvas />}
      </SceneSlot>,
    )
    await settle()
    await act(async () => notify(true))
    expect(poster()).not.toBeNull()
    expect(canvas()).toBeNull()
  })

  it('mounts the canvas only near the viewport and unmounts it again away from it', async () => {
    await render(
      <SceneSlot tier="high" poster={<div data-poster />}>
        {() => <Canvas />}
      </SceneSlot>,
    )
    await settle()
    expect(canvas(), 'not before the slot is near the viewport').toBeNull()

    await act(async () => notify(true))
    expect(canvas()).not.toBeNull()
    expect(poster(), 'the poster stays mounted under the canvas').not.toBeNull()

    await act(async () => notify(false))
    expect(canvas(), 'a slot that left the viewport releases its canvas').toBeNull()
    expect(poster()).not.toBeNull()
  })

  it('waits for a move the visitor is watching (the corridor arrival) before it starts WebGL', async () => {
    const release = holdStage()
    await render(
      <SceneSlot tier="high" poster={<div data-poster />}>
        {() => <Canvas />}
      </SceneSlot>,
    )
    await settle()
    await act(async () => notify(true))
    expect(canvas(), 'creating a GL context stalls the main thread; not during the arrival').toBeNull()

    await act(async () => release())
    expect(canvas(), 'mounts as soon as the stage is free').not.toBeNull()
  })

  it("can treat the 'lite' tier as poster-only", async () => {
    await render(
      <SceneSlot tier="lite" lite="static" poster={<div data-poster />}>
        {() => <Canvas />}
      </SceneSlot>,
    )
    await settle()
    await act(async () => notify(true))
    expect(canvas()).toBeNull()
  })

  it('never mounts a scene before the page has loaded and gone idle', async () => {
    await render(<IridescenceBackground sky="air" tier="high" poster={<div data-poster />} />)
    await act(async () => notify(true))
    expect(host.querySelector('.scene__canvas'), 'a scene must not compete with the first paint').toBeNull()
    await settle()
    expect(host.querySelector('.scene__canvas')).not.toBeNull()
  })
})
