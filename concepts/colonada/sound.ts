/**
 * Ambience for the colonnade — a prototype of the owner's request for sound
 * "the way unseen.co does it".
 *
 * It is synthesised in the browser (Web Audio), not a recording: there is no
 * file to download and nothing to license, so the idea can be judged before a
 * real track is chosen. A slow open chord of soft voices in a long, stone
 * reverb, with a trace of room air. Moving through the page opens the filter a
 * little, so the sound brightens while you walk and settles when you stop;
 * controls answer with a quiet tick.
 *
 * Rules it keeps: silent until the visitor turns it on (browsers require a
 * gesture anyway, and an institutional audience must never be surprised by
 * sound); nothing is created before that first click, so it costs the page
 * nothing; it suspends while the tab is hidden.
 *
 * NOT VERIFIED BY EAR — written from first principles and checked only for
 * running without errors. The levels are deliberately conservative.
 */

const CHORD = [
  // D2 A2 E3 F#3 A3 E4 — Dadd9, open: no tension to resolve, so it can loop for
  // minutes without asking for a cadence.
  { hz: 73.42, gain: 0.2, lfo: 0.031 },
  { hz: 110.0, gain: 0.16, lfo: 0.043 },
  { hz: 164.81, gain: 0.11, lfo: 0.057 },
  { hz: 185.0, gain: 0.085, lfo: 0.037 },
  { hz: 220.0, gain: 0.075, lfo: 0.071 },
  { hz: 329.63, gain: 0.04, lfo: 0.089 },
]

const CUTOFF_REST = 620
const CUTOFF_MOVING = 2300

export type Ambience = {
  /** Fade in. Must be called from a user gesture the first time. */
  start: () => Promise<void>
  /** Fade out and suspend. */
  stop: () => void
  /** 0 = standing still, 1 = scrolling fast. */
  setEnergy: (v: number) => void
  tick: (kind: 'hover' | 'press') => void
  dispose: () => void
}

/** A few seconds of decaying stereo noise: the room. */
function impulse(ctx: AudioContext, seconds: number): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * seconds)
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate)
  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch)
    for (let i = 0; i < length; i++) {
      const t = i / length
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, 3.2)
    }
  }
  return buffer
}

function noise(ctx: AudioContext, seconds: number): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * seconds)
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1
  return buffer
}

export function createAmbience(): Ambience {
  let ctx: AudioContext | null = null
  let master: GainNode | null = null
  let filter: BiquadFilterNode | null = null
  let wet: GainNode | null = null
  let sources: AudioScheduledSourceNode[] = []
  let on = false
  let suspendTimer = 0

  function build() {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctor) return
    ctx = new Ctor()
    const now = ctx.currentTime

    const limiter = ctx.createDynamicsCompressor()
    limiter.threshold.value = -18
    limiter.ratio.value = 6
    limiter.connect(ctx.destination)

    master = ctx.createGain()
    master.gain.value = 0
    master.connect(limiter)

    const room = ctx.createConvolver()
    room.buffer = impulse(ctx, 4.5)
    wet = ctx.createGain()
    wet.gain.value = 0.7
    room.connect(wet).connect(master)

    filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = CUTOFF_REST
    filter.Q.value = 0.4
    const dry = ctx.createGain()
    dry.gain.value = 0.42
    filter.connect(dry).connect(master)
    filter.connect(room)

    for (const voice of CHORD) {
      const level = ctx.createGain()
      level.gain.value = voice.gain
      level.connect(filter)

      // Each voice breathes at its own slow rate, so the chord never repeats.
      const lfo = ctx.createOscillator()
      lfo.frequency.value = voice.lfo
      const depth = ctx.createGain()
      depth.gain.value = voice.gain * 0.6
      lfo.connect(depth).connect(level.gain)
      lfo.start(now)
      sources.push(lfo)

      for (const [type, cents] of [
        ['sine', -4],
        ['triangle', 5],
      ] as const) {
        const osc = ctx.createOscillator()
        osc.type = type
        osc.frequency.value = voice.hz
        osc.detune.value = cents
        const part = ctx.createGain()
        part.gain.value = type === 'sine' ? 0.7 : 0.22
        osc.connect(part).connect(level)
        osc.start(now)
        sources.push(osc)
      }
    }

    // Room air: a breath of band-passed noise under everything.
    const air = ctx.createBufferSource()
    air.buffer = noise(ctx, 3)
    air.loop = true
    const band = ctx.createBiquadFilter()
    band.type = 'bandpass'
    band.frequency.value = 1700
    band.Q.value = 0.35
    const airLevel = ctx.createGain()
    airLevel.gain.value = 0.012
    air.connect(band).connect(airLevel).connect(room)
    air.start(now)
    sources.push(air)
  }

  const onVisibility = () => {
    if (!ctx || !on) return
    if (document.hidden) void ctx.suspend()
    else void ctx.resume()
  }
  document.addEventListener('visibilitychange', onVisibility)

  return {
    async start() {
      if (!ctx) build()
      if (!ctx || !master) return
      window.clearTimeout(suspendTimer)
      on = true
      await ctx.resume()
      const now = ctx.currentTime
      master.gain.cancelScheduledValues(now)
      master.gain.setValueAtTime(master.gain.value, now)
      master.gain.linearRampToValueAtTime(0.5, now + 2.6)
    },
    stop() {
      if (!ctx || !master) return
      on = false
      const now = ctx.currentTime
      master.gain.cancelScheduledValues(now)
      master.gain.setValueAtTime(master.gain.value, now)
      master.gain.linearRampToValueAtTime(0, now + 0.9)
      suspendTimer = window.setTimeout(() => void ctx?.suspend(), 1000)
    },
    setEnergy(v) {
      if (!ctx || !filter || !on) return
      const e = Math.min(1, Math.max(0, v))
      filter.frequency.setTargetAtTime(CUTOFF_REST + (CUTOFF_MOVING - CUTOFF_REST) * e, ctx.currentTime, 0.35)
    },
    tick(kind) {
      if (!ctx || !master || !wet || !on) return
      const now = ctx.currentTime
      const osc = ctx.createOscillator()
      const env = ctx.createGain()
      osc.type = 'sine'
      // A above the chord for a hover, the chord's own D for a press.
      osc.frequency.value = kind === 'hover' ? 880 : 293.66
      const peak = kind === 'hover' ? 0.035 : 0.07
      const length = kind === 'hover' ? 0.09 : 0.22
      env.gain.setValueAtTime(0, now)
      env.gain.linearRampToValueAtTime(peak, now + 0.008)
      env.gain.exponentialRampToValueAtTime(0.0001, now + length)
      osc.connect(env).connect(master)
      osc.start(now)
      osc.stop(now + length + 0.02)
    },
    dispose() {
      document.removeEventListener('visibilitychange', onVisibility)
      window.clearTimeout(suspendTimer)
      for (const s of sources) {
        try {
          s.stop()
        } catch {
          /* already stopped */
        }
      }
      sources = []
      void ctx?.close()
      ctx = null
    },
  }
}
