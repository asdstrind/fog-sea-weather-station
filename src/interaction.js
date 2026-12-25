import { T, v } from './kit.js'

export function interaction({ climate, measure, surfacing, structures }) {
  const dish = new T.Sphere(v(), 2.59)
  const mast = new T.Sphere(v(-6.36, 13.21, 0.59), 1.79)
  const sock = new T.Sphere(v(-8.21, 12.28, 1.03), 1.16)
  const where = v()

  function touch(caster, pt, hold, mouse) {
    const ray = caster.ray, w = climate.value
    if (hold || !w) return true
    // Follow the dish as it rotates. A closer part of the station can
    // occlude either instrument or block a tap on the sea behind it.
    dish.center.set(3.06 + 0.912 * Math.sin(w.radar), 16.04, -1.55 + 0.912 * Math.cos(w.radar))
    const time = ray.intersectSphere(dish, where)
    const target = time || ray.intersectSphere(mast, where) || ray.intersectSphere(sock, where)
    const hit = caster.intersectObject(structures, true)[0]
    if (target && (!hit || hit.distance > where.distanceTo(ray.origin) - 0.075)) {
      if (mouse) {
        if (time) climate.toggleDay()
        else climate.toggleWeather()
      }
      return true
    }
    if (!pt || (hit && hit.distance < pt.distanceTo(ray.origin) - 0.2)) return true
    if (w.lamp < 0.43) {
      surfacing(pt, measure(), w)
      return true
    }
    return false
  }
  return { touch, reset: climate.reset }
}
