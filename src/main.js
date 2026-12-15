import { T, group, bake, v } from './kit.js'
import { conditions, noiseTile, updateClimate } from './climate.js'
import { deck } from './deck.js'
import { station } from './station.js'
import { instruments } from './instruments.js'
import { reef } from './reef.js'
import { atmosphere } from './atmosphere.js'
import { surface, ocean, sunCamera } from './surfaces.js'
import { patina, spindrift, halos, spray, haze, sprayAir } from './splats.js'
import { wallpaper } from './wallpaper.js'
import { orbit } from './orbit.js'

const canvas = document.querySelector('canvas')
const renderer = new T.WebGLRenderer({
  canvas,
  powerPreference: 'high-performance',
  alpha: false,
  antialias: false
})
const gl = renderer.getContext()
renderer.info.autoReset = false
renderer.autoClear = false
const options = new URLSearchParams(location.search)
const test = options.has('test')
const paused = test && !options.has('live')
const camera = new T.PerspectiveCamera(34, 1, 0.3, 350)
const virtual = new T.PerspectiveCamera(),
  key = sunCamera()
const lampView = new T.PerspectiveCamera(31, 1, 0.22, 108),
  lampAxis = v()
const screen = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
const world = new T.Scene(),
  structures = group(world),
  effects = new T.Scene()
const lightView = new T.Matrix4().multiplyMatrices(key.projectionMatrix, key.matrixWorldInverse)
const depthMat = new T.MeshBasicMaterial({ side: T.DoubleSide, colorWrite: false })
const rt = (w, h, depth = false) =>
  new T.WebGLRenderTarget(w, h, {
    depthBuffer: depth,
    depthTexture: depth ? new T.DepthTexture(w, h, T.UnsignedIntType) : null
  })
const shadow = rt(1280, 1280, true),
  film = rt(1, 1, true),
  bloom = rt(1, 1)
film.samples = Math.min(test && options.has('aa') ? Number(options.get('aa')) : 4, gl.getParameter(gl.MAX_SAMPLES))
const reflection = new T.WebGLRenderTarget(1, 1),
  flakes = rt(1, 1),
  lampShadow = rt(144, 144, true)
const lamps = [],
  shore = reef(structures)
deck(structures)
const light = station(structures),
  spin = instruments(structures)
const u = Object.fromEntries(
  Object.entries({
    uTime: 0,
    uAir: new T.Vector4(),
    uPulse: 1,
    uNoise: noiseTile(),
    uSource: v(),
    uDir: v(),
    uBathy: shore.map,
    uMirror: 0,
    uSize: new T.Vector2(),
    uShadow: shadow.depthTexture,
    uShadowM: lightView,
    uBeamM: new T.Matrix4(),
    uBeamDepth: lampShadow.depthTexture,
    uBlocked: false,
    uMirrorM: new T.Matrix4(),
    uMirrorMap: reflection.texture,
    uFlakes: flakes.texture,
    uInv: new T.Matrix4(),
    uEye: camera.position,
    uRange: 54,
    uFilm: film.texture,
    uDepth: film.depthTexture,
    uBloom: bloom.texture
  }).map(([k, value]) => [k, { value }])
)
const main = bake(structures, surface(u), lamps)
const sea = ocean(u)
world.add(sea)
const stars = halos(u, lamps)
world.add(stars.mesh)
effects.add(patina(u, main.geometry), spindrift(u), spray(u, shore.edge), haze(u), sprayAir(u))
const post = atmosphere(u)
let elapsed = 0,
  count = 0,
  lastShadow = -1
const controls = orbit(canvas, camera, () => elapsed, structures)

function resize() {
  const width = Math.max(1, innerWidth),
    height = Math.max(1, innerHeight)
  const dpr = Math.min(devicePixelRatio, 2)
  const scale = Math.max(1, Math.round(Math.sqrt((width * height * dpr * dpr) / (848 * 477))))
  const w = Math.ceil((width * dpr) / scale),
    h = Math.ceil((height * dpr) / scale)
  renderer.setSize(w, h, false)
  canvas.style.imageRendering = 'pixelated'
  canvas.style.width = (w * scale) / dpr + 'px'
  canvas.style.height = (h * scale) / dpr + 'px'
  camera.aspect = width / height
  camera.updateProjectionMatrix()
  film.setSize(w, h)
  flakes.setSize(w, h)
  reflection.setSize(Math.ceil(w * 0.457), Math.ceil(h * 0.457))
  bloom.setSize(Math.ceil(w * 0.25), Math.ceil(h * 0.25))
  u.uSize.value.set(w, h)
}
addEventListener('resize', () => {
  resize()
  if (paused) draw(elapsed)
})
resize()
function pass(target, scene, cam, clear = 0, alpha = 0) {
  renderer.setRenderTarget(target)
  renderer.setClearColor(clear, alpha)
  renderer.clear()
  renderer.render(scene, cam)
}
function draw(t, dt = 0) {
  const w = conditions(t)
  u.uRange.value = controls.update(dt, t, w)
  updateClimate(u, t, w)
  spin(t, w)
  light(t, w)
  structures.updateMatrixWorld()
  stars.update()
  renderer.info.reset()
  u.uInv.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse)
  sea.visible = stars.mesh.visible = false
  if (paused || lastShadow < 0 || Math.abs(t - lastShadow) > 0.16) {
    world.overrideMaterial = depthMat
    pass(shadow, world, key)
    world.overrideMaterial = null
    lastShadow = t
  }
  // In its ordinary arc the lamp looks over open water. On a user turn it
  // can fall across the pitched roof, mast or crane and needs its own shadow.
  u.uBlocked.value = w.dip > 0.45 || u.uDir.value.x < 0.23
  if (u.uBlocked.value) {
    lampView.position.copy(u.uSource.value)
    lampView.lookAt(lampAxis.copy(lampView.position).add(u.uDir.value))
    lampView.updateMatrixWorld()
    u.uBeamM.value.multiplyMatrices(lampView.projectionMatrix, lampView.matrixWorldInverse)
    world.overrideMaterial = depthMat
    pass(lampShadow, world, lampView)
    world.overrideMaterial = null
  }
  // Mirror the eye through mean sea level. Sampling uses the same matrix as
  // the reflection pass so orbit and dolly keep the reflected roof attached.
  virtual.copy(camera)
  virtual.position.y *= -1
  const forward = camera.getWorldDirection(v())
  forward.y *= -1
  virtual.lookAt(forward.add(virtual.position))
  virtual.updateMatrixWorld()
  u.uMirrorM.value.multiplyMatrices(virtual.projectionMatrix, virtual.matrixWorldInverse)
  u.uMirror.value = 1
  pass(reflection, world, virtual)
  u.uMirror.value = 0
  sea.visible = stars.mesh.visible = true
  pass(film, world, camera, 0xafcacc)
  // Resolve MSAA once for the steelwork. Test fragments of the translucent
  // kernels against that depth at one sample per art pixel.
  pass(flakes, effects, camera)
  pass(bloom, post.glow, screen)
  pass(null, post.finish, screen)
  count++
}
function frame(dt) {
  elapsed += dt
  draw(elapsed, dt)
}
const desktop = wallpaper({ animate: !paused, draw: frame, controls })
canvas.addEventListener('webglcontextrestored', () => {
  lastShadow = -1
})
if (test)
  window.station = {
    render(t, pose = {}) {
      controls.pose(pose)
      elapsed = t
      draw(t, 0)
    },
    advance(seconds, frames = 1) {
      if (!paused) throw Error('advance requires test mode')
      for (let i = 0; i < frames; i++) frame(seconds / frames)
    },
    info() {
      const { calls, triangles } = renderer.info.render
      const ext = gl.getExtension('WEBGL_debug_renderer_info')
      return {
        gpu: gl.getParameter(ext?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER),
        error: gl.getError(),
        size: [canvas.width, canvas.height],
        count,
        calls,
        triangles,
        elapsed,
        pose: controls.state,
        beam: u.uDir.value.toArray(),
        wind: u.uAir.value.y,
        mist: u.uAir.value.z,
        host: desktop.state(),
        resources: { ...renderer.info.memory },
        kernels: [...effects.children, stars.mesh].map((m) => m.geometry.instanceCount),
        solids: main.geometry.index.count / 3
      }
    }
  }
if (paused) draw(0)
