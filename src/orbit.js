import { T, v } from './kit.js'
import { leftButton } from './left-button.js'

const clamp = T.MathUtils.clamp
const rad = Math.PI / 180
const initial = () => ({ yaw: 31 * rad, pitch: 23 * rad, r: 54, pan: 2.22, height: 5.84 })
const approach = (a, b, f) => a + (b - a) * f
export function orbit(canvas, cam, measure, actions) {
  const state = initial(),
    goal = initial()
  const vel = new T.Vector2()
  let aim = null,
    heading = 1.58,
    dip = 0.205
  const nearest = (from, to) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from))
  const bounds = () => {
    goal.pitch = clamp(goal.pitch, 15 * rad, 56 * rad)
    goal.r = clamp(goal.r, 20, 76)
  }
  function reset() {
    actions.reset()
    Object.assign(goal, initial())
    goal.yaw += Math.round((state.yaw - goal.yaw) / (Math.PI * 2)) * Math.PI * 2
    vel.set(0, 0)
    if (aim) aim = { start: heading, angle: heading, dip, startDip: dip, t: measure() - 4.8 }
  }
  function point(x, y, hold) {
    const ray = new T.Raycaster()
    ray.setFromCamera({ x: (x / innerWidth) * 2 - 1, y: 1 - (y / innerHeight) * 2 }, cam)
    const pt = ray.ray.intersectPlane(new T.Plane(v(0, 1, 0), 0), v())
    if (actions.touch(ray, pt, hold)) return
    if (pt && Math.hypot(pt.x - 3.06, pt.z + 1.55) > 3.3) {
      const reach = Math.hypot(pt.x - 3.06, pt.z + 1.55) - 2.58
      aim = {
        start: heading,
        angle: nearest(heading, Math.atan2(pt.x - 3.06, pt.z + 1.55)),
        t: measure(),
        startDip: dip,
        dip: clamp(Math.atan2(12.18, reach), 0.097, 1.16)
      }
    }
  }
  const input = leftButton(canvas, {
    point,
    reset,
    stop: () => vel.set(0, 0),
    drag(dx, dy, dt) {
      goal.yaw -= (dx * 4.65) / innerWidth
      goal.pitch += (dy * 2.1) / innerHeight
      vel.set(clamp((-dx * 3.4) / innerWidth / dt, -1.46, 1.46), clamp((dy * 1.58) / innerHeight / dt, -0.54, 0.54))
      bounds()
    },
    endDrag(coast) {
      if (!coast) vel.set(0, 0)
    }
  })
  function update(dt, t, w) {
    if (!input.held()) {
      goal.yaw += vel.x * dt
      goal.pitch += vel.y * dt
      vel.multiplyScalar(Math.exp(-8.2 * dt))
      bounds()
    }
    // Follow a held drag closely, then ease into the final pose after release.
    const f = 1 - Math.exp(-(input.held() ? 19 : 10.8) * dt)
    for (const k of Object.keys(state)) state[k] = approach(state[k], goal[k], f)
    const { yaw, pitch, r, pan, height } = state
    const side = Math.sin(yaw),
      front = Math.cos(yaw)
    const ratio = cam.aspect
    // Above the usual view a shallow orbit opens the lens just enough
    // to see the horizon. Dolly the eye to keep the station's scale steady.
    const portrait = clamp(0.794 / ratio, 1, 1.97)
    const dipLens = 1 - T.MathUtils.smoothstep(pitch, 15 * rad, 22.5 * rad)
    const aperture = Math.max(portrait, Math.min(1.895, portrait * Math.pow(r / 20, 0.66)))
    const wide = approach(portrait, aperture, dipLens)
    const fov = T.MathUtils.radToDeg(2 * Math.atan(Math.tan(17 * rad) * wide))
    if (Math.abs(fov - cam.fov) > 1e-5) {
      cam.fov = fov
      cam.updateProjectionMatrix()
    }
    const distance = (r * Math.max(1, 0.399 / ratio) * portrait) / wide
    const recenter = clamp((ratio - 0.78) * 1.42, 0, 1)
    const offset = pan - (1 - recenter) * initial().pan * clamp((r - 20) / 34, 0, 1)
    const at = v(offset * front, height, -offset * side)
    cam.position
      .copy(at)
      .add(v(side * Math.cos(pitch), Math.sin(pitch), front * Math.cos(pitch)).multiplyScalar(distance))
    cam.lookAt(at)
    cam.updateMatrixWorld()
    if (w.lamp < 0.01) aim = null
    if (aim) {
      const age = t - aim.t
      const approachWeight = T.MathUtils.smoothstep(age, 0, 1.83)
      const leave = T.MathUtils.smoothstep(age, 4.8, 8.34)
      const turn = approach(aim.start, aim.angle, approachWeight)
      w.dip = approach(approach(aim.startDip, aim.dip, approachWeight), w.dip, leave)
      if (age >= 4.8) aim.branch ??= nearest(aim.angle, w.azimuth) - w.azimuth
      w.azimuth = approach(turn, w.azimuth + (aim.branch || 0), leave)
      if (age > 8.34) aim = null
    }
    // The lamp is a physical object even with its bulb off. Park the mount
    // at a limited angular speed when a daylight change interrupts aiming.
    if (dt > 0) {
      w.azimuth = heading + clamp(nearest(heading, w.azimuth) - heading, -2.39 * dt, 2.39 * dt)
      w.dip = dip + clamp(w.dip - dip, -1.218 * dt, 1.218 * dt)
    }
    heading = w.azimuth
    dip = w.dip
    return distance
  }
  return {
    update,
    pause: input.pause,
    pose(p) {
      Object.assign(state, initial(), p)
      Object.assign(goal, state)
      vel.set(0, 0)
      aim = null
    },
    state
  }
}
