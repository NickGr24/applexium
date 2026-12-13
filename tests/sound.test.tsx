// @vitest-environment jsdom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SoundToggle } from '../src/components/SoundToggle'

declare global {
  // eslint-disable-next-line no-var
  var IS_REACT_ACT_ENVIRONMENT: boolean
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true

// A recording stand-in for Web Audio: every node the synth creates is
// counted, so "nothing exists before the press" can be asserted literally.
const audio = { contexts: 0, nodes: 0, started: 0, stopped: 0, closed: 0, resumed: 0 }

function param() {
  return {
    value: 0,
    setValueAtTime() {},
    linearRampToValueAtTime() {},
    exponentialRampToValueAtTime() {},
    setTargetAtTime() {},
    cancelScheduledValues() {},
  }
}

function node() {
  audio.nodes++
  const n = {
    gain: param(),
    frequency: param(),
    detune: param(),
    Q: param(),
    threshold: param(),
    ratio: param(),
    type: '',
    buffer: null as unknown,
    loop: false,
    connect: (to: unknown) => to,
    start: () => void audio.started++,
    stop: () => void audio.stopped++,
  }
  return n
}

class FakeAudioContext {
  currentTime = 0
  sampleRate = 8000
  destination = {}
  constructor() {
    audio.contexts++
  }
  createGain = node
  createOscillator = node
  createBiquadFilter = node
  createConvolver = node
  createDynamicsCompressor = node
  createBufferSource = node
  createBuffer(_channels: number, length: number) {
    return { getChannelData: () => new Float32Array(length) }
  }
  resume() {
    audio.resumed++
    return Promise.resolve()
  }
  suspend() {
    return Promise.resolve()
  }
  close() {
    audio.closed++
    return Promise.resolve()
  }
}

let host: HTMLDivElement
let root: Root

beforeEach(() => {
  Object.assign(audio, { contexts: 0, nodes: 0, started: 0, stopped: 0, closed: 0, resumed: 0 })
  vi.stubGlobal('AudioContext', FakeAudioContext)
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
const button = () => host.querySelector<HTMLButtonElement>('button.sound')
const mount = () =>
  act(async () =>
    root.render(
      <MemoryRouter>
        <SoundToggle />
      </MemoryRouter>,
    ),
  )
const press = async () => {
  await act(async () => button()!.click())
  await wait(50) // the synth is a dynamic import started by the press
}

describe('SoundToggle', () => {
  it('creates nothing before the first press: no AudioContext, no nodes, sound off', async () => {
    await mount()
    await wait(300)
    expect(button(), 'the switch itself is there').not.toBeNull()
    expect(button()!.getAttribute('aria-pressed')).toBe('false')
    expect(button()!.textContent).toBe('Sunet')
    expect(audio.contexts, 'sound must never be set up, let alone played, unasked').toBe(0)
    expect(audio.nodes).toBe(0)
  })

  it('builds the audio graph on the first press, once, and reuses it', async () => {
    await mount()
    await press()
    expect(button()!.getAttribute('aria-pressed')).toBe('true')
    expect(audio.contexts).toBe(1)
    expect(audio.nodes).toBeGreaterThan(0)
    expect(audio.resumed).toBe(1)

    await press() // off
    expect(button()!.getAttribute('aria-pressed')).toBe('false')
    await press() // on again
    expect(audio.contexts, 'one context for the whole visit').toBe(1)
    expect(audio.resumed).toBe(2)
  })

  it('tears the graph down on unmount: sources stopped, context closed', async () => {
    await mount()
    await press()
    const running = audio.started
    expect(running).toBeGreaterThan(0)

    await act(async () => root.unmount())
    expect(audio.stopped, 'every running source is stopped').toBe(running)
    expect(audio.closed).toBe(1)
    root = createRoot(host) // afterEach unmounts again; give it a fresh root
  })

  it('unmounting without ever pressing leaves nothing behind', async () => {
    await mount()
    await act(async () => root.unmount())
    expect(audio.contexts).toBe(0)
    expect(audio.closed).toBe(0)
    root = createRoot(host)
  })
})
