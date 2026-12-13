/**
 * React Bits — Animations/SplashCursor (the WebGL Navier–Stokes fluid), ported
 * to TypeScript and re-scoped. The solver — curl, vorticity, divergence,
 * pressure, gradient-subtract, advection, splat — is the original, pass for
 * pass. What changed:
 *
 * - it fills its parent instead of the window (the stock component is a fixed
 *   full-window canvas), and pointer positions are read against its own rect;
 * - every listener and the rAF loop are torn down on unmount, the GL context
 *   is released, and the loop idles once the dye has faded;
 * - the dye is LIGHT, not paint: tints come from the palette, the display pass
 *   drops the bump shading and whitens the core (light pools go white-hot,
 *   pigment does not), with a soft shoulder and a little dither against
 *   banding on a pale wall;
 * - no click bursts; an `ambient` pointer drifts on a slow Lissajous path when
 *   nobody is moving one (touch, or a resting mouse);
 * - the canvas is drawn below CSS resolution (`scale`): the field is low
 *   frequency and the page's film grain sits above it.
 *
 * `tints` is compared by identity in the effect deps — pass a stable array.
 */
import { useEffect, useRef } from 'react'

export type Rgb = readonly [number, number, number]

type Fbo = {
  texture: WebGLTexture
  fbo: WebGLFramebuffer
  width: number
  height: number
  texelSizeX: number
  texelSizeY: number
  attach: (id: number) => number
}
type DoubleFbo = {
  width: number
  height: number
  texelSizeX: number
  texelSizeY: number
  read: Fbo
  write: Fbo
  swap: () => void
}
type Format = { internalFormat: number; format: number }
type Uniforms = Record<string, WebGLUniformLocation | null>

const WARM: readonly Rgb[] = [[1, 0.9, 0.8]]

const BASE_VERT = `
precision highp float;
attribute vec2 aPosition;
varying vec2 vUv;
varying vec2 vL;
varying vec2 vR;
varying vec2 vT;
varying vec2 vB;
uniform vec2 texelSize;
void main () {
  vUv = aPosition * 0.5 + 0.5;
  vL = vUv - vec2(texelSize.x, 0.0);
  vR = vUv + vec2(texelSize.x, 0.0);
  vT = vUv + vec2(0.0, texelSize.y);
  vB = vUv - vec2(0.0, texelSize.y);
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`

const COPY_FRAG = `
precision mediump float;
precision mediump sampler2D;
varying highp vec2 vUv;
uniform sampler2D uTexture;
void main () { gl_FragColor = texture2D(uTexture, vUv); }`

const CLEAR_FRAG = `
precision mediump float;
precision mediump sampler2D;
varying highp vec2 vUv;
uniform sampler2D uTexture;
uniform float value;
void main () { gl_FragColor = value * texture2D(uTexture, vUv); }`

/* The one rewritten pass: dye → light. */
const DISPLAY_FRAG = `
precision highp float;
precision highp sampler2D;
varying vec2 vUv;
uniform sampler2D uTexture;
uniform float uStrength;
uniform float uWhite;
uniform float uGain;
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main () {
  vec3 c = max(texture2D(uTexture, vUv).rgb, vec3(0.0));
  float d = max(c.r, max(c.g, c.b));
  float a = 1.0 - exp(-d * uGain);
  vec3 hue = c / max(d, 0.0001);
  vec3 col = mix(hue, vec3(1.0), uWhite * a);
  a = clamp(a * uStrength + (hash(gl_FragCoord.xy) - 0.5) * 0.012 * step(0.004, a), 0.0, 1.0);
  gl_FragColor = vec4(col * a, a);
}`

const SPLAT_FRAG = `
precision highp float;
precision highp sampler2D;
varying vec2 vUv;
uniform sampler2D uTarget;
uniform float aspectRatio;
uniform vec3 color;
uniform vec2 point;
uniform float radius;
void main () {
  vec2 p = vUv - point.xy;
  p.x *= aspectRatio;
  vec3 splat = exp(-dot(p, p) / radius) * color;
  vec3 base = texture2D(uTarget, vUv).xyz;
  gl_FragColor = vec4(base + splat, 1.0);
}`

const ADVECTION_FRAG = `
precision highp float;
precision highp sampler2D;
varying vec2 vUv;
uniform sampler2D uVelocity;
uniform sampler2D uSource;
uniform vec2 texelSize;
uniform vec2 dyeTexelSize;
uniform float dt;
uniform float dissipation;
vec4 bilerp (sampler2D sam, vec2 uv, vec2 tsize) {
  vec2 st = uv / tsize - 0.5;
  vec2 iuv = floor(st);
  vec2 fuv = fract(st);
  vec4 a = texture2D(sam, (iuv + vec2(0.5, 0.5)) * tsize);
  vec4 b = texture2D(sam, (iuv + vec2(1.5, 0.5)) * tsize);
  vec4 c = texture2D(sam, (iuv + vec2(0.5, 1.5)) * tsize);
  vec4 d = texture2D(sam, (iuv + vec2(1.5, 1.5)) * tsize);
  return mix(mix(a, b, fuv.x), mix(c, d, fuv.x), fuv.y);
}
void main () {
  #ifdef MANUAL_FILTERING
    vec2 coord = vUv - dt * bilerp(uVelocity, vUv, texelSize).xy * texelSize;
    vec4 result = bilerp(uSource, coord, dyeTexelSize);
  #else
    vec2 coord = vUv - dt * texture2D(uVelocity, vUv).xy * texelSize;
    vec4 result = texture2D(uSource, coord);
  #endif
  float decay = 1.0 + dissipation * dt;
  gl_FragColor = result / decay;
}`

const DIVERGENCE_FRAG = `
precision mediump float;
precision mediump sampler2D;
varying highp vec2 vUv;
varying highp vec2 vL;
varying highp vec2 vR;
varying highp vec2 vT;
varying highp vec2 vB;
uniform sampler2D uVelocity;
void main () {
  float L = texture2D(uVelocity, vL).x;
  float R = texture2D(uVelocity, vR).x;
  float T = texture2D(uVelocity, vT).y;
  float B = texture2D(uVelocity, vB).y;
  vec2 C = texture2D(uVelocity, vUv).xy;
  if (vL.x < 0.0) { L = -C.x; }
  if (vR.x > 1.0) { R = -C.x; }
  if (vT.y > 1.0) { T = -C.y; }
  if (vB.y < 0.0) { B = -C.y; }
  float div = 0.5 * (R - L + T - B);
  gl_FragColor = vec4(div, 0.0, 0.0, 1.0);
}`

const CURL_FRAG = `
precision mediump float;
precision mediump sampler2D;
varying highp vec2 vUv;
varying highp vec2 vL;
varying highp vec2 vR;
varying highp vec2 vT;
varying highp vec2 vB;
uniform sampler2D uVelocity;
void main () {
  float L = texture2D(uVelocity, vL).y;
  float R = texture2D(uVelocity, vR).y;
  float T = texture2D(uVelocity, vT).x;
  float B = texture2D(uVelocity, vB).x;
  float vorticity = R - L - T + B;
  gl_FragColor = vec4(0.5 * vorticity, 0.0, 0.0, 1.0);
}`

const VORTICITY_FRAG = `
precision highp float;
precision highp sampler2D;
varying vec2 vUv;
varying vec2 vL;
varying vec2 vR;
varying vec2 vT;
varying vec2 vB;
uniform sampler2D uVelocity;
uniform sampler2D uCurl;
uniform float curl;
uniform float dt;
void main () {
  float L = texture2D(uCurl, vL).x;
  float R = texture2D(uCurl, vR).x;
  float T = texture2D(uCurl, vT).x;
  float B = texture2D(uCurl, vB).x;
  float C = texture2D(uCurl, vUv).x;
  vec2 force = 0.5 * vec2(abs(T) - abs(B), abs(R) - abs(L));
  force /= length(force) + 0.0001;
  force *= curl * C;
  force.y *= -1.0;
  vec2 velocity = texture2D(uVelocity, vUv).xy;
  velocity += force * dt;
  velocity = min(max(velocity, -1000.0), 1000.0);
  gl_FragColor = vec4(velocity, 0.0, 1.0);
}`

const PRESSURE_FRAG = `
precision mediump float;
precision mediump sampler2D;
varying highp vec2 vUv;
varying highp vec2 vL;
varying highp vec2 vR;
varying highp vec2 vT;
varying highp vec2 vB;
uniform sampler2D uPressure;
uniform sampler2D uDivergence;
void main () {
  float L = texture2D(uPressure, vL).x;
  float R = texture2D(uPressure, vR).x;
  float T = texture2D(uPressure, vT).x;
  float B = texture2D(uPressure, vB).x;
  float divergence = texture2D(uDivergence, vUv).x;
  float pressure = (L + R + B + T - divergence) * 0.25;
  gl_FragColor = vec4(pressure, 0.0, 0.0, 1.0);
}`

const GRADIENT_FRAG = `
precision mediump float;
precision mediump sampler2D;
varying highp vec2 vUv;
varying highp vec2 vL;
varying highp vec2 vR;
varying highp vec2 vT;
varying highp vec2 vB;
uniform sampler2D uPressure;
uniform sampler2D uVelocity;
void main () {
  float L = texture2D(uPressure, vL).x;
  float R = texture2D(uPressure, vR).x;
  float T = texture2D(uPressure, vT).x;
  float B = texture2D(uPressure, vB).x;
  vec2 velocity = texture2D(uVelocity, vUv).xy;
  velocity.xy -= vec2(R - L, T - B);
  gl_FragColor = vec4(velocity, 0.0, 1.0);
}`

export default function SplashLight({
  tints = WARM,
  strength = 0.82,
  white = 0.7,
  gain = 1.6,
  intensity = 0.13,
  ambient = false,
  simResolution = 96,
  dyeResolution = 512,
  densityDissipation = 0.8,
  velocityDissipation = 2.4,
  pressure = 0.1,
  pressureIterations = 14,
  curl = 0.5,
  splatRadius = 0.72,
  splatForce = 1100,
  scale = 0.5,
}: {
  tints?: readonly Rgb[]
  /** Peak opacity of the light on the wall. */
  strength?: number
  /** How far the core of a pool whitens. */
  white?: number
  gain?: number
  /** Dye laid per splat. */
  intensity?: number
  /** Drift a pointer when nobody moves one. */
  ambient?: boolean
  simResolution?: number
  dyeResolution?: number
  densityDissipation?: number
  velocityDissipation?: number
  pressure?: number
  pressureIterations?: number
  curl?: number
  splatRadius?: number
  splatForce?: number
  /** Drawing-buffer size relative to CSS pixels. */
  scale?: number
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const params: WebGLContextAttributes = {
      alpha: true,
      depth: false,
      stencil: false,
      antialias: false,
      preserveDrawingBuffer: false,
      powerPreference: 'low-power',
    }
    const gl = canvas.getContext('webgl2', params) as WebGL2RenderingContext | null
    if (!gl) return
    gl.getExtension('EXT_color_buffer_float')
    const linear = !!gl.getExtension('OES_texture_float_linear')
    const halfFloat = gl.HALF_FLOAT

    const supportsTarget = (internalFormat: number, format: number) => {
      const texture = gl.createTexture()
      gl.bindTexture(gl.TEXTURE_2D, texture)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      gl.texImage2D(gl.TEXTURE_2D, 0, internalFormat, 4, 4, 0, format, halfFloat, null)
      const fbo = gl.createFramebuffer()
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo)
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0)
      const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE
      gl.deleteFramebuffer(fbo)
      gl.deleteTexture(texture)
      return ok
    }
    const pick = (internalFormat: number, format: number): Format | null => {
      if (supportsTarget(internalFormat, format)) return { internalFormat, format }
      if (internalFormat === gl.R16F) return pick(gl.RG16F, gl.RG)
      if (internalFormat === gl.RG16F) return pick(gl.RGBA16F, gl.RGBA)
      return null
    }
    const rgba = pick(gl.RGBA16F, gl.RGBA)
    const rg = pick(gl.RG16F, gl.RG)
    const r = pick(gl.R16F, gl.RED)
    if (!rgba || !rg || !r) return

    const compile = (type: number, source: string, keywords?: string[]) => {
      const shader = gl.createShader(type)!
      gl.shaderSource(shader, (keywords ?? []).map((k) => `#define ${k}\n`).join('') + source)
      gl.compileShader(shader)
      return shader
    }
    const vert = compile(gl.VERTEX_SHADER, BASE_VERT)
    const program = (frag: string, keywords?: string[]) => {
      const p = gl.createProgram()!
      gl.attachShader(p, vert)
      gl.attachShader(p, compile(gl.FRAGMENT_SHADER, frag, keywords))
      gl.bindAttribLocation(p, 0, 'aPosition')
      gl.linkProgram(p)
      const uniforms: Uniforms = {}
      const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) as number
      for (let i = 0; i < n; i++) {
        const name = gl.getActiveUniform(p, i)!.name
        uniforms[name] = gl.getUniformLocation(p, name)
      }
      return { uniforms, bind: () => gl.useProgram(p) }
    }

    const copyProgram = program(COPY_FRAG)
    const clearProgram = program(CLEAR_FRAG)
    const splatProgram = program(SPLAT_FRAG)
    const advectionProgram = program(ADVECTION_FRAG, linear ? undefined : ['MANUAL_FILTERING'])
    const divergenceProgram = program(DIVERGENCE_FRAG)
    const curlProgram = program(CURL_FRAG)
    const vorticityProgram = program(VORTICITY_FRAG)
    const pressureProgram = program(PRESSURE_FRAG)
    const gradientProgram = program(GRADIENT_FRAG)
    const displayProgram = program(DISPLAY_FRAG)

    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, -1, 1, 1, 1, 1, -1]), gl.STATIC_DRAW)
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array([0, 1, 2, 0, 2, 3]), gl.STATIC_DRAW)
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
    gl.enableVertexAttribArray(0)
    gl.disable(gl.BLEND)

    const blit = (target: Fbo | null) => {
      if (target === null) {
        gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight)
        gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      } else {
        gl.viewport(0, 0, target.width, target.height)
        gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo)
      }
      gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0)
    }

    const createFbo = (w: number, h: number, f: Format, filter: number): Fbo => {
      gl.activeTexture(gl.TEXTURE0)
      const texture = gl.createTexture()!
      gl.bindTexture(gl.TEXTURE_2D, texture)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      gl.texImage2D(gl.TEXTURE_2D, 0, f.internalFormat, w, h, 0, f.format, halfFloat, null)
      const fbo = gl.createFramebuffer()!
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo)
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0)
      gl.viewport(0, 0, w, h)
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      return {
        texture,
        fbo,
        width: w,
        height: h,
        texelSizeX: 1 / w,
        texelSizeY: 1 / h,
        attach(id: number) {
          gl.activeTexture(gl.TEXTURE0 + id)
          gl.bindTexture(gl.TEXTURE_2D, texture)
          return id
        },
      }
    }
    const createDouble = (w: number, h: number, f: Format, filter: number): DoubleFbo => {
      let a = createFbo(w, h, f, filter)
      let b = createFbo(w, h, f, filter)
      return {
        width: w,
        height: h,
        texelSizeX: a.texelSizeX,
        texelSizeY: a.texelSizeY,
        get read() {
          return a
        },
        set read(v) {
          a = v
        },
        get write() {
          return b
        },
        set write(v) {
          b = v
        },
        swap() {
          const t = a
          a = b
          b = t
        },
      }
    }
    const free = (t: Fbo | undefined) => {
      if (!t) return
      gl.deleteFramebuffer(t.fbo)
      gl.deleteTexture(t.texture)
    }

    const resolution = (res: number) => {
      let aspect = gl.drawingBufferWidth / Math.max(1, gl.drawingBufferHeight)
      if (aspect < 1) aspect = 1 / aspect
      const min = Math.round(res)
      const max = Math.round(res * aspect)
      return gl.drawingBufferWidth > gl.drawingBufferHeight ? { width: max, height: min } : { width: min, height: max }
    }

    let dye: DoubleFbo | undefined
    let velocity: DoubleFbo | undefined
    let divergence: Fbo | undefined
    let curlFbo: Fbo | undefined
    let pressureFbo: DoubleFbo | undefined

    const initFramebuffers = () => {
      const sim = resolution(simResolution)
      const dyeRes = resolution(linear ? dyeResolution : 256)
      const filter = linear ? gl.LINEAR : gl.NEAREST
      // A resize starts the wall clean: the light is short-lived anyway.
      for (const d of [dye, velocity, pressureFbo]) {
        free(d?.read)
        free(d?.write)
      }
      free(divergence)
      free(curlFbo)
      dye = createDouble(dyeRes.width, dyeRes.height, rgba, filter)
      velocity = createDouble(sim.width, sim.height, rg, filter)
      divergence = createFbo(sim.width, sim.height, r, gl.NEAREST)
      curlFbo = createFbo(sim.width, sim.height, r, gl.NEAREST)
      pressureFbo = createDouble(sim.width, sim.height, r, gl.NEAREST)
    }

    const resizeCanvas = () => {
      const w = Math.max(2, Math.floor(canvas.clientWidth * scale))
      const h = Math.max(2, Math.floor(canvas.clientHeight * scale))
      if (canvas.width === w && canvas.height === h) return false
      canvas.width = w
      canvas.height = h
      return true
    }
    resizeCanvas()
    initFramebuffers()

    const step = (dt: number) => {
      const v = velocity!
      const d = dye!
      const p = pressureFbo!
      curlProgram.bind()
      gl.uniform2f(curlProgram.uniforms.texelSize, v.texelSizeX, v.texelSizeY)
      gl.uniform1i(curlProgram.uniforms.uVelocity, v.read.attach(0))
      blit(curlFbo!)

      vorticityProgram.bind()
      gl.uniform2f(vorticityProgram.uniforms.texelSize, v.texelSizeX, v.texelSizeY)
      gl.uniform1i(vorticityProgram.uniforms.uVelocity, v.read.attach(0))
      gl.uniform1i(vorticityProgram.uniforms.uCurl, curlFbo!.attach(1))
      gl.uniform1f(vorticityProgram.uniforms.curl, curl)
      gl.uniform1f(vorticityProgram.uniforms.dt, dt)
      blit(v.write)
      v.swap()

      divergenceProgram.bind()
      gl.uniform2f(divergenceProgram.uniforms.texelSize, v.texelSizeX, v.texelSizeY)
      gl.uniform1i(divergenceProgram.uniforms.uVelocity, v.read.attach(0))
      blit(divergence!)

      clearProgram.bind()
      gl.uniform1i(clearProgram.uniforms.uTexture, p.read.attach(0))
      gl.uniform1f(clearProgram.uniforms.value, pressure)
      blit(p.write)
      p.swap()

      pressureProgram.bind()
      gl.uniform2f(pressureProgram.uniforms.texelSize, v.texelSizeX, v.texelSizeY)
      gl.uniform1i(pressureProgram.uniforms.uDivergence, divergence!.attach(0))
      for (let i = 0; i < pressureIterations; i++) {
        gl.uniform1i(pressureProgram.uniforms.uPressure, p.read.attach(1))
        blit(p.write)
        p.swap()
      }

      gradientProgram.bind()
      gl.uniform2f(gradientProgram.uniforms.texelSize, v.texelSizeX, v.texelSizeY)
      gl.uniform1i(gradientProgram.uniforms.uPressure, p.read.attach(0))
      gl.uniform1i(gradientProgram.uniforms.uVelocity, v.read.attach(1))
      blit(v.write)
      v.swap()

      advectionProgram.bind()
      gl.uniform2f(advectionProgram.uniforms.texelSize, v.texelSizeX, v.texelSizeY)
      if (!linear) gl.uniform2f(advectionProgram.uniforms.dyeTexelSize, v.texelSizeX, v.texelSizeY)
      const velocityId = v.read.attach(0)
      gl.uniform1i(advectionProgram.uniforms.uVelocity, velocityId)
      gl.uniform1i(advectionProgram.uniforms.uSource, velocityId)
      gl.uniform1f(advectionProgram.uniforms.dt, dt)
      gl.uniform1f(advectionProgram.uniforms.dissipation, velocityDissipation)
      blit(v.write)
      v.swap()

      if (!linear) gl.uniform2f(advectionProgram.uniforms.dyeTexelSize, d.texelSizeX, d.texelSizeY)
      gl.uniform1i(advectionProgram.uniforms.uVelocity, v.read.attach(0))
      gl.uniform1i(advectionProgram.uniforms.uSource, d.read.attach(1))
      gl.uniform1f(advectionProgram.uniforms.dissipation, densityDissipation)
      blit(d.write)
      d.swap()
    }

    const splat = (x: number, y: number, dx: number, dy: number, color: Rgb, amount: number) => {
      const v = velocity!
      const d = dye!
      const aspect = canvas.width / canvas.height
      splatProgram.bind()
      gl.uniform1i(splatProgram.uniforms.uTarget, v.read.attach(0))
      gl.uniform1f(splatProgram.uniforms.aspectRatio, aspect)
      gl.uniform2f(splatProgram.uniforms.point, x, y)
      gl.uniform3f(splatProgram.uniforms.color, dx, dy, 0)
      gl.uniform1f(splatProgram.uniforms.radius, ((splatRadius / 100) * (aspect > 1 ? aspect : 1)))
      blit(v.write)
      v.swap()

      gl.uniform1i(splatProgram.uniforms.uTarget, d.read.attach(0))
      gl.uniform3f(splatProgram.uniforms.color, color[0] * amount, color[1] * amount, color[2] * amount)
      blit(d.write)
      d.swap()
    }

    const render = () => {
      displayProgram.bind()
      gl.uniform1i(displayProgram.uniforms.uTexture, dye!.read.attach(0))
      gl.uniform1f(displayProgram.uniforms.uStrength, strength)
      gl.uniform1f(displayProgram.uniforms.uWhite, white)
      gl.uniform1f(displayProgram.uniforms.uGain, gain)
      blit(null)
    }

    /* ---- pointer: one, read against this canvas's own box ---- */
    const pointer = { x: 0.5, y: 0.5, dx: 0, dy: 0, moved: false, inside: false }
    let lastReal = -1e9
    let tint = 0
    let tintClock = 0

    const feed = (nx: number, ny: number) => {
      const aspect = canvas.width / canvas.height
      let dx = nx - pointer.x
      let dy = ny - pointer.y
      if (aspect < 1) dx *= aspect
      if (aspect > 1) dy /= aspect
      pointer.x = nx
      pointer.y = ny
      // Several pointer events can land inside one frame: the push adds up.
      pointer.dx += dx
      pointer.dy += dy
      pointer.moved = pointer.moved || Math.abs(dx) > 0 || Math.abs(dy) > 0
    }
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return
      const rect = canvas.getBoundingClientRect()
      if (rect.width < 2 || rect.height < 2) return
      const nx = (e.clientX - rect.left) / rect.width
      const ny = 1 - (e.clientY - rect.top) / rect.height
      const inside = nx > -0.05 && nx < 1.05 && ny > -0.05 && ny < 1.05
      if (!inside) {
        pointer.inside = false
        return
      }
      if (!pointer.inside) {
        // Entering: no streak from wherever the pointer last was.
        pointer.x = nx
        pointer.y = ny
        pointer.dx = pointer.dy = 0
        pointer.inside = true
      }
      lastReal = performance.now()
      feed(nx, ny)
    }
    window.addEventListener('pointermove', onMove, { passive: true })

    let raf = 0
    let last = performance.now()
    let lastSplat = last
    const start = last
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      if (document.hidden) return
      const dt = Math.min((now - last) / 1000, 0.016666)
      last = now
      if (resizeCanvas()) initFramebuffers()

      tintClock += dt
      if (tintClock > 1.6) {
        tintClock = 0
        tint = (tint + 1) % tints.length
      }

      // Nobody at the wall: a slow pool of light wanders it instead.
      if (ambient && now - lastReal > 2600) {
        const t = (now - start) / 1000
        feed(0.5 + 0.3 * Math.sin(t * 0.21 + 0.6), 0.52 + 0.2 * Math.sin(t * 0.33 + 1.9))
        if (pointer.moved) {
          pointer.moved = false
          splat(pointer.x, pointer.y, pointer.dx * splatForce * 2.2, pointer.dy * splatForce * 2.2, tints[tint], intensity * 0.5)
          pointer.dx = pointer.dy = 0
          lastSplat = now
        }
      } else if (pointer.moved) {
        pointer.moved = false
        splat(pointer.x, pointer.y, pointer.dx * splatForce, pointer.dy * splatForce, tints[tint], intensity)
        pointer.dx = pointer.dy = 0
        lastSplat = now
      }

      // Once the dye has faded there is nothing to solve or draw.
      if (now - lastSplat > 9000) return
      step(dt)
      render()
    }
    raf = requestAnimationFrame(frame)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', onMove)
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    }
  }, [
    tints,
    strength,
    white,
    gain,
    intensity,
    ambient,
    simResolution,
    dyeResolution,
    densityDissipation,
    velocityDissipation,
    pressure,
    pressureIterations,
    curl,
    splatRadius,
    splatForce,
    scale,
  ])

  return (
    <div className="bit bit--light">
      <canvas ref={canvasRef} />
    </div>
  )
}
