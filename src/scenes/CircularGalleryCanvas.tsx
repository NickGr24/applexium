/**
 * React Bits — Components/CircularGallery (OGL), adapted.
 *
 * Kept from the original: the band layout on an arc (`bend`), the plate
 * shader (cover-fit sampling, rounded-box discard, the travelling wave in the
 * vertex stage), the eased scroll with snap-to-plate, the infinite wrap.
 *
 * Changed:
 * - plates are textured from runtime <canvas> elements instead of image URLs
 *   (the caller draws logo + name + cover), so the separate text meshes are
 *   gone;
 * - the wave has no resting amplitude — a plate is flat and undistorted when
 *   the band is still, and only ripples with speed;
 * - the band bends further with speed and relaxes (`bend` is the resting
 *   curve);
 * - input is scoped: pointer drag on the band itself (touch-action: pan-y)
 *   and `nudge()` from the page's own scroll. The original listened to wheel
 *   on `window` and so moved on every wheel event anywhere on the page;
 * - the loop runs only while the band is on screen, and the GL context is
 *   released on unmount.
 *
 * Mounted only through `CircularGalleryBand` (lazy, gated). `plates` is an
 * effect dependency by identity: pass a stable array.
 */
import { Camera, Mesh, type OGLRenderingContext, Plane, Program, Renderer, Texture, Transform } from 'ogl'
import { type RefObject, useEffect, useRef } from 'react'

export type GalleryApi = {
  /** Bring plate `index` to the centre. */
  goTo: (index: number) => void
  /** Push the band by a page-scroll delta (px). */
  nudge: (delta: number) => void
}

type Size = { width: number; height: number }
type Scroll = { ease: number; current: number; target: number; last: number; position: number }

const lerp = (a: number, b: number, t: number) => a + (b - a) * t

const VERTEX = `
  precision highp float;
  attribute vec3 position;
  attribute vec2 uv;
  uniform mat4 modelViewMatrix;
  uniform mat4 projectionMatrix;
  uniform float uTime;
  uniform float uSpeed;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec3 p = position;
    p.z = (sin(p.x * 4.0 + uTime) * 1.5 + cos(p.y * 2.0 + uTime) * 1.5) * (uSpeed * 0.5);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`

const FRAGMENT = `
  precision highp float;
  uniform vec2 uImageSizes;
  uniform vec2 uPlaneSizes;
  uniform sampler2D tMap;
  uniform float uBorderRadius;
  varying vec2 vUv;

  float roundedBoxSDF(vec2 p, vec2 b, float r) {
    vec2 d = abs(p) - b;
    return length(max(d, vec2(0.0))) + min(max(d.x, d.y), 0.0) - r;
  }

  void main() {
    vec2 ratio = vec2(
      min((uPlaneSizes.x / uPlaneSizes.y) / (uImageSizes.x / uImageSizes.y), 1.0),
      min((uPlaneSizes.y / uPlaneSizes.x) / (uImageSizes.y / uImageSizes.x), 1.0)
    );
    vec2 uv = vec2(
      vUv.x * ratio.x + (1.0 - ratio.x) * 0.5,
      vUv.y * ratio.y + (1.0 - ratio.y) * 0.5
    );
    vec4 color = texture2D(tMap, uv);
    float d = roundedBoxSDF(vUv - 0.5, vec2(0.5 - uBorderRadius), uBorderRadius);
    if (d > 0.0) discard;
    gl_FragColor = vec4(color.rgb, 1.0);
  }
`

class Media {
  extra = 0
  x = 0
  width = 0
  widthTotal = 0
  plane: Mesh
  program: Program
  private screen: Size
  private viewport: Size
  private index: number
  private length: number

  constructor(o: {
    geometry: Plane
    gl: OGLRenderingContext
    canvas: HTMLCanvasElement
    index: number
    length: number
    scene: Transform
    screen: Size
    viewport: Size
    borderRadius: number
  }) {
    this.index = o.index
    this.length = o.length
    this.screen = o.screen
    this.viewport = o.viewport
    const texture = new Texture(o.gl, { generateMipmaps: true })
    texture.image = o.canvas
    this.program = new Program(o.gl, {
      depthTest: false,
      depthWrite: false,
      vertex: VERTEX,
      fragment: FRAGMENT,
      uniforms: {
        tMap: { value: texture },
        uPlaneSizes: { value: [0, 0] },
        uImageSizes: { value: [o.canvas.width, o.canvas.height] },
        uSpeed: { value: 0 },
        uTime: { value: 100 * Math.random() },
        uBorderRadius: { value: o.borderRadius },
      },
      transparent: true,
    })
    this.plane = new Mesh(o.gl, { geometry: o.geometry, program: this.program })
    this.plane.setParent(o.scene)
    this.onResize()
  }

  update(scroll: Scroll, direction: 'left' | 'right', bend: number) {
    this.plane.position.x = this.x - scroll.current - this.extra

    const x = this.plane.position.x
    const H = this.viewport.width / 2
    if (bend === 0) {
      this.plane.position.y = 0
      this.plane.rotation.z = 0
    } else {
      const B = Math.abs(bend)
      const R = (H * H + B * B) / (2 * B)
      const effectiveX = Math.min(Math.abs(x), H)
      const arc = R - Math.sqrt(R * R - effectiveX * effectiveX)
      if (bend > 0) {
        this.plane.position.y = -arc
        this.plane.rotation.z = -Math.sign(x) * Math.asin(effectiveX / R)
      } else {
        this.plane.position.y = arc
        this.plane.rotation.z = Math.sign(x) * Math.asin(effectiveX / R)
      }
    }

    const speed = scroll.current - scroll.last
    this.program.uniforms.uTime.value += 0.04
    this.program.uniforms.uSpeed.value = Math.max(-0.6, Math.min(0.6, speed))

    const planeOffset = this.plane.scale.x / 2
    const viewportOffset = this.viewport.width / 2
    const isBefore = this.plane.position.x + planeOffset < -viewportOffset
    const isAfter = this.plane.position.x - planeOffset > viewportOffset
    if (direction === 'right' && isBefore) this.extra -= this.widthTotal
    if (direction === 'left' && isAfter) this.extra += this.widthTotal
  }

  onResize(next?: { screen: Size; viewport: Size }) {
    if (next) {
      this.screen = next.screen
      this.viewport = next.viewport
    }
    const scale = this.screen.height / 1500
    this.plane.scale.y = (this.viewport.height * (1000 * scale)) / this.screen.height
    this.plane.scale.x = (this.viewport.width * (778 * scale)) / this.screen.width
    this.program.uniforms.uPlaneSizes.value = [this.plane.scale.x, this.plane.scale.y]
    const padding = 1.5
    this.width = this.plane.scale.x + padding
    this.widthTotal = this.width * this.length
    this.x = this.width * this.index
  }
}

class App {
  private renderer: Renderer
  private gl: OGLRenderingContext
  private camera: Camera
  private scene = new Transform()
  private medias: Media[] = []
  private screen: Size = { width: 1, height: 1 }
  private viewport: Size = { width: 1, height: 1 }
  private scroll: Scroll
  private raf = 0
  private running = false
  private isDown = false
  private start = 0
  private checkTimer = 0
  private bendNow: number
  private count: number
  private lastActive = -1

  constructor(
    private container: HTMLElement,
    private o: {
      plates: HTMLCanvasElement[]
      bend: number
      borderRadius: number
      scrollSpeed: number
      scrollEase: number
      dpr: number
      onActive?: (index: number) => void
    },
  ) {
    this.scroll = { ease: o.scrollEase, current: 0, target: 0, last: 0, position: 0 }
    this.bendNow = o.bend
    this.count = o.plates.length
    this.renderer = new Renderer({ alpha: true, antialias: true, dpr: o.dpr })
    this.gl = this.renderer.gl
    this.gl.clearColor(0, 0, 0, 0)
    container.appendChild(this.gl.canvas)
    this.camera = new Camera(this.gl)
    this.camera.fov = 45
    this.camera.position.z = 20
    this.onResize()
    const geometry = new Plane(this.gl, { heightSegments: 50, widthSegments: 100 })
    const doubled = o.plates.concat(o.plates)
    this.medias = doubled.map(
      (canvas, index) =>
        new Media({
          geometry,
          gl: this.gl,
          canvas,
          index,
          length: doubled.length,
          scene: this.scene,
          screen: this.screen,
          viewport: this.viewport,
          borderRadius: o.borderRadius,
        }),
    )
    window.addEventListener('resize', this.onResize)
    container.addEventListener('pointerdown', this.onDown)
    window.addEventListener('pointermove', this.onMove)
    window.addEventListener('pointerup', this.onUp)
    window.addEventListener('pointercancel', this.onUp)
    this.frame()
  }

  private onDown = (e: PointerEvent) => {
    this.isDown = true
    this.scroll.position = this.scroll.current
    this.start = e.clientX
    this.container.classList.add('is-dragging')
  }

  private onMove = (e: PointerEvent) => {
    if (!this.isDown) return
    const distance = (this.start - e.clientX) * (this.o.scrollSpeed * 0.025)
    this.scroll.target = this.scroll.position + distance
  }

  private onUp = () => {
    if (!this.isDown) return
    this.isDown = false
    this.container.classList.remove('is-dragging')
    this.onCheck()
  }

  private onCheck = () => {
    const width = this.medias[0]?.width
    if (!width) return
    this.scroll.target = Math.round(this.scroll.target / width) * width
  }

  private onResize = () => {
    this.screen = { width: this.container.clientWidth || 1, height: this.container.clientHeight || 1 }
    this.renderer.setSize(this.screen.width, this.screen.height)
    this.camera.perspective({ aspect: this.screen.width / this.screen.height })
    const fov = (this.camera.fov * Math.PI) / 180
    const height = 2 * Math.tan(fov / 2) * this.camera.position.z
    this.viewport = { width: height * this.camera.aspect, height }
    this.medias.forEach((media) => media.onResize({ screen: this.screen, viewport: this.viewport }))
  }

  nudge(delta: number) {
    if (this.isDown) return
    this.scroll.target += delta * 0.011
    window.clearTimeout(this.checkTimer)
    this.checkTimer = window.setTimeout(this.onCheck, 220)
  }

  goTo(index: number) {
    const width = this.medias[0]?.width
    if (!width) return
    // The nearest copy of that plate to where the band is now.
    const lap = width * this.count
    const base = Math.round((this.scroll.target - index * width) / lap) * lap
    this.scroll.target = base + index * width
  }

  private frame = () => {
    this.scroll.current = lerp(this.scroll.current, this.scroll.target, this.scroll.ease)
    const direction = this.scroll.current > this.scroll.last ? 'right' : 'left'
    const speed = Math.abs(this.scroll.current - this.scroll.last)
    // The band tightens its curve with speed and relaxes back.
    this.bendNow = lerp(this.bendNow, this.o.bend + Math.min(speed * 5, 1.6), 0.08)
    this.medias.forEach((media) => media.update(this.scroll, direction, this.bendNow))
    this.renderer.render({ scene: this.scene, camera: this.camera })
    this.scroll.last = this.scroll.current

    const width = this.medias[0]?.width
    if (width && this.o.onActive) {
      const active = ((Math.round(this.scroll.target / width) % this.count) + this.count) % this.count
      if (active !== this.lastActive) {
        this.lastActive = active
        this.o.onActive(active)
      }
    }
    if (this.running) this.raf = window.requestAnimationFrame(this.frame)
  }

  run(on: boolean) {
    if (on === this.running) return
    this.running = on
    window.cancelAnimationFrame(this.raf)
    if (on) this.raf = window.requestAnimationFrame(this.frame)
  }

  destroy() {
    this.running = false
    window.cancelAnimationFrame(this.raf)
    window.clearTimeout(this.checkTimer)
    window.removeEventListener('resize', this.onResize)
    this.container.removeEventListener('pointerdown', this.onDown)
    window.removeEventListener('pointermove', this.onMove)
    window.removeEventListener('pointerup', this.onUp)
    window.removeEventListener('pointercancel', this.onUp)
    const canvas = this.gl.canvas
    canvas.parentNode?.removeChild(canvas)
    this.gl.getExtension('WEBGL_lose_context')?.loseContext()
  }
}

export interface CircularGalleryCanvasProps {
  /** One canvas per plate. Pass a stable array: identity is an effect dependency. */
  plates: HTMLCanvasElement[]
  bend?: number
  borderRadius?: number
  scrollSpeed?: number
  scrollEase?: number
  dpr?: number
  api?: RefObject<GalleryApi | null>
  onActive?: (index: number) => void
}

export function CircularGalleryCanvas({
  plates,
  bend = 1.4,
  borderRadius = 0.04,
  scrollSpeed = 2,
  scrollEase = 0.06,
  dpr,
  api,
  onActive,
}: CircularGalleryCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const onActiveRef = useRef(onActive)
  onActiveRef.current = onActive

  useEffect(() => {
    const container = containerRef.current
    if (!container || !plates.length) return
    const app = new App(container, {
      plates,
      bend,
      borderRadius,
      scrollSpeed,
      scrollEase,
      dpr: dpr ?? Math.min(window.devicePixelRatio || 1, 2),
      onActive: (i) => onActiveRef.current?.(i),
    })
    if (api) api.current = { goTo: (i) => app.goTo(i), nudge: (d) => app.nudge(d) }
    const io = new IntersectionObserver(([entry]) => app.run(entry.isIntersecting))
    io.observe(container)
    return () => {
      io.disconnect()
      if (api) api.current = null
      app.destroy()
    }
  }, [plates, bend, borderRadius, scrollSpeed, scrollEase, dpr, api])

  return <div className="scene-canvas__layer gallery-canvas" ref={containerRef} />
}
