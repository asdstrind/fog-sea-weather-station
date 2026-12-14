import { T, group, bake, v } from './kit.js'
import { noiseTile, updateClimate } from './climate.js'
import { almanacClock } from './almanac.js'
import { interaction } from './interaction.js'
import { wallpaper } from './wallpaper.js'
import { deck } from './deck.js'
import { station } from './station.js'
import { instruments } from './instruments.js'
import { reef } from './reef.js'
import { atmosphere } from './atmosphere.js'
import { surface, ocean, sunCamera } from './surfaces.js'
import { patina, spindrift, halos, spray, haze, sprayAir, precipitation } from './splats.js'
import { orbit } from './orbit.js'
import { passage } from './passage.js'
import { snowpack } from './snow.js'
import { exhaust, gutters } from './weather-detail.js'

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
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const camera = new T.PerspectiveCamera(34, 1, 0.3, 350)
const virtual = new T.PerspectiveCamera(),
  key = sunCamera()
const overhead = new T.OrthographicCamera(-20, 20, 20, -20, 0.1, 40)
overhead.position.y = 30
overhead.up.set(0, 0, -1)
overhead.lookAt(0, 0, 0)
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
  roofline = rt(768, 768, true),
  film = rt(1, 1, true),
  softLight = rt(1, 1),
  airField = rt(1, 1),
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
    uClock: new T.Vector4(),
    uFront: new T.Vector4(),
    uOcean: new T.Vector4(),
    uStorm: new T.Vector4(),
    uSun: v(),
    uBody: v(),
    uCeiling: roofline.depthTexture,
    uRadio: 0,
    uTemperature: 12,
    uWet: 0,
    uWakes: Array.from({ length: 5 }, () => new T.Vector4(0, 0, 100, 0)),
    uActive: false,
    uNoise: noiseTile(),
    uSource: v(),
    uDir: v(),
    uBathy: shore.map,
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
    uBloom: bloom.texture,
    uLight: softLight.texture,
    uAirField: airField.texture
  }).map(([k, value]) => [k, { value }])
)
// Keep the discard on the far side of the sea plane out of the main
// shader so the driver can reject hidden fragments before shading.
const mirrored = surface(u, true)
const main = bake(structures, surface(u), lamps)
// Use the same vertex transform for both passes. Hidden inner walls,
// fasteners and rock facets can then be rejected before material shading.
const prepass = new T.Mesh(
  main.geometry,
  new T.ShaderMaterial({
    side: T.DoubleSide,
    colorWrite: false,
    vertexColors: true,
    vertexShader: main.material.vertexShader,
    fragmentShader: 'void main(){gl_FragColor=vec4(0.);}'
  })
)
prepass.renderOrder = -2
world.add(prepass)
const sea = ocean(u)
const ice = snowpack(main.material)
world.add(sea, ice.mesh)
const stars = halos(u, lamps)
world.add(stars.mesh)
effects.add(patina(u, main.geometry), spindrift(u), spray(u, shore.edge), haze(u), sprayAir(u))
const rain = precipitation(u, false),
  snow = precipitation(u, true)
const runoff = gutters(u)
effects.add(rain, snow, exhaust(u), runoff)
const post = atmosphere(u)
let elapsed = 0,
  count = 0,
  lastShadow = -1
const hour = options.has('hour') && Number.isFinite(+options.get('hour')) ? +options.get('hour') : null
const weather = options.get('weather') || 'auto'
const climate = almanacClock({ hour, weather })
const measure = () => elapsed
const visitors = passage({ u, camera, map: shore.map, world, effects, material: main.material })
const actions = interaction({ climate, measure, options, structures, surfacing: visitors.touch })
const controls = orbit(canvas, camera, measure, actions)
const defaults = { hour: hour ?? 22, weather }
let record = paused ? defaults : null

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
  softLight.setSize(bloom.width, bloom.height)
  airField.setSize(Math.ceil(w * 0.5), Math.ceil(h * 0.5))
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
  const w = climate.sample(t, dt, record)
  if (reduced.matches || !desktop.canFlash()) w.flash = 0
  u.uRange.value = controls.update(dt, t, w)
  updateClimate(u, t, w)
  rain.visible = w.rain > 0.004
  snow.visible = w.snow > 0.004
  runoff.visible = w.wet > 0.1 || w.rain > 0.005
  visitors.update(t)
  ice.update(w.cover)
  spin(t, w)
  light(t, w)
  structures.updateMatrixWorld()
  stars.update()
  renderer.info.reset()
  u.uInv.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse)
  prepass.visible = sea.visible = stars.mesh.visible = false
  if (lastShadow < 0) {
    // Static precipitation mask. Moving instruments and sea are absent.
    const fixed = new T.Scene()
    fixed.add(new T.Mesh(main.geometry, depthMat))
    pass(roofline, fixed, overhead)
    fixed.clear()
  }
  if (
    paused ||
    lastShadow < 0 ||
    u.uActive.value ||
    Math.abs(t - lastShadow) > 0.16 ||
    Math.abs(key.position.y - 4 - w.sun.y * 42) > 0.22
  ) {
    key.position.copy(w.sun).multiplyScalar(42).y += 4
    key.lookAt(0, 4, 0)
    key.updateMatrixWorld()
    lightView.multiplyMatrices(key.projectionMatrix, key.matrixWorldInverse)
    world.overrideMaterial = depthMat
    pass(shadow, world, key)
    world.overrideMaterial = null
    lastShadow = t
  }
  // In its ordinary arc the lamp looks over open water. On a user turn it
  // can fall across the pitched roof, mast or crane and needs its own shadow.
  u.uBlocked.value = w.lamp > 0.002 && (w.dip > 0.45 || u.uDir.value.x < 0.23)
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
  world.overrideMaterial = mirrored
  pass(reflection, world, virtual)
  world.overrideMaterial = null
  prepass.visible = sea.visible = stars.mesh.visible = true
  pass(film, world, camera, 0xafcacc)
  // Resolve MSAA once for the steelwork. Test fragments of the translucent
  // kernels against that depth at one sample per art pixel.
  pass(flakes, effects, camera)
  pass(bloom, post.glow, screen)
  pass(softLight, post.softLight, screen)
  pass(airField, post.airField, screen)
  pass(null, post.finish, screen)
  count++
}
function prepareWeather() {
  // Link the hidden rain, snow and splash programs before their first use.
  // Use the same colour space and render target as the live effects pass.
  if (gl.isContextLost() || desktop.stopped()) return
  renderer.setRenderTarget(flakes)
  renderer.compile(effects, camera)
  renderer.setRenderTarget(null)
}
function frame(dt) {
  elapsed += dt
  draw(elapsed, dt)
  if (count === 1) {
    if (window.requestIdleCallback) window.requestIdleCallback(prepareWeather, { timeout: 1560 })
    else setTimeout(prepareWeather, 940)
  }
}
const desktop = wallpaper({ animate: !paused, draw: frame, actions, controls, resume: climate.resume })
canvas.addEventListener('webglcontextrestored', () => {
  lastShadow = -1
})
if (test)
  window.station = {
    get frameCount() {
      return count
    },
    render(t, pose = {}, sky = paused ? defaults : null) {
      controls.pose(pose)
      record = sky
      elapsed = t
      draw(t, 0)
    },
    advance(seconds, frames = 1) {
      // In test mode the simulation clock may be driven without changing
      // the camera or resetting an input gesture between successive frames.
      if (!paused) throw new Error('advance() requires a paused test page')
      record = null
      const dt = seconds / frames
      for (let i = 0; i < frames; i++) {
        elapsed += dt
        draw(elapsed, dt)
      }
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
        host: desktop.state(),
        input: actions.state(),
        beam: u.uDir.value.toArray(),
        sky: climate.value,
        passage: visitors.info(),
        wind: u.uAir.value.y,
        weather: u.uAir.value.z,
        resources: { ...renderer.info.memory },
        programs: renderer.info.programs.length,
        kernels: [...effects.children, stars.mesh].map((m) => m.geometry.instanceCount),
        solids: main.geometry.index.count / 3
      }
    }
  }
if (paused) draw(0)
