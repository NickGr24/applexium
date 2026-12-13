/**
 * React Bits — Backgrounds/Iridescence (OGL). Shader and loop are the
 * original; changes are limited to typing, a render scale (the field is low
 * frequency, so it is drawn below CSS resolution) and two palette uniforms:
 * `base`/`blend` wash the raw iridescence toward a pastel ground.
 *
 * Props are compared by identity in the effect deps — pass module constants
 * for `color` and `base`, never inline arrays, or the GL context is rebuilt
 * on every parent render.
 */
import { Color, Mesh, Program, Renderer, Triangle } from 'ogl'
import { useEffect, useRef } from 'react'

const vertexShader = `
attribute vec2 uv;
attribute vec2 position;

varying vec2 vUv;

void main() {
  vUv = uv;
  gl_Position = vec4(position, 0, 1);
}
`

const fragmentShader = `
precision highp float;

uniform float uTime;
uniform vec3 uColor;
uniform vec3 uBase;
uniform float uBlend;
uniform float uChroma;
uniform vec3 uResolution;
uniform vec2 uMouse;
uniform float uAmplitude;
uniform float uSpeed;

varying vec2 vUv;

void main() {
  float mr = min(uResolution.x, uResolution.y);
  vec2 uv = (vUv.xy * 2.0 - 1.0) * uResolution.xy / mr;

  uv += (uMouse - vec2(0.5)) * uAmplitude;

  float d = -uTime * 0.5 * uSpeed;
  float a = 0.0;
  for (float i = 0.0; i < 8.0; ++i) {
    a += cos(i - d - a * uv.x);
    d += sin(uv.y * i + a);
  }
  d += uTime * 0.5 * uSpeed;
  vec3 col = vec3(cos(uv * vec2(d, a)) * 0.6 + 0.4, cos(a + d) * 0.5 + 0.5);
  col = cos(col * cos(vec3(d, a, 2.5)) * 0.5 + 0.5);
  // uChroma < 1 pulls the rainbow toward its own luminance, so the tint
  // (uColor) decides the hue instead of the interference pattern.
  col = mix(vec3(dot(col, vec3(0.299, 0.587, 0.114))), col, uChroma) * uColor;
  col = mix(uBase, col, uBlend);
  gl_FragColor = vec4(col, 1.0);
}
`

export type Rgb = readonly [number, number, number]

const WHITE: Rgb = [1, 1, 1]

export default function Iridescence({
  color = WHITE,
  base = WHITE,
  blend = 1,
  chroma = 1,
  speed = 1.0,
  amplitude = 0.1,
  scale = 0.6,
  timeOffset = 0,
}: {
  color?: Rgb
  base?: Rgb
  blend?: number
  /** 1 = the stock rainbow; lower keeps the folds but mutes their hues. */
  chroma?: number
  speed?: number
  amplitude?: number
  scale?: number
  /** Seconds added to the clock, so two instances don't show the same frame. */
  timeOffset?: number
}) {
  const ctnDom = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!ctnDom.current) return
    const ctn = ctnDom.current
    const renderer = new Renderer()
    const gl = renderer.gl
    gl.clearColor(1, 1, 1, 1)
    gl.canvas.style.width = '100%'
    gl.canvas.style.height = '100%'

    let program: Program | undefined

    function resize() {
      renderer.setSize(Math.max(1, ctn.offsetWidth * scale), Math.max(1, ctn.offsetHeight * scale))
      gl.canvas.style.width = '100%'
      gl.canvas.style.height = '100%'
      if (program) {
        program.uniforms.uResolution.value = new Color(
          gl.canvas.width,
          gl.canvas.height,
          gl.canvas.width / gl.canvas.height,
        )
      }
    }
    window.addEventListener('resize', resize, false)
    resize()

    const geometry = new Triangle(gl)
    program = new Program(gl, {
      vertex: vertexShader,
      fragment: fragmentShader,
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: new Color(...color) },
        uBase: { value: new Color(...base) },
        uBlend: { value: blend },
        uChroma: { value: chroma },
        uResolution: {
          value: new Color(gl.canvas.width, gl.canvas.height, gl.canvas.width / gl.canvas.height),
        },
        uMouse: { value: new Float32Array([0.5, 0.5]) },
        uAmplitude: { value: amplitude },
        uSpeed: { value: speed },
      },
    })

    const mesh = new Mesh(gl, { geometry, program })
    let animateId = 0

    function update(t: number) {
      animateId = requestAnimationFrame(update)
      program!.uniforms.uTime.value = t * 0.001 + timeOffset
      renderer.render({ scene: mesh })
    }
    animateId = requestAnimationFrame(update)
    ctn.appendChild(gl.canvas)

    return () => {
      cancelAnimationFrame(animateId)
      window.removeEventListener('resize', resize)
      if (ctn.contains(gl.canvas)) ctn.removeChild(gl.canvas)
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    }
  }, [color, base, blend, chroma, speed, amplitude, scale, timeOffset])

  return <div ref={ctnDom} className="bit bit--iridescence" />
}
