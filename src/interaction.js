import { T, v } from './kit.js'
import { names } from './almanac.js'
import { createWeatherLink } from './live-weather.js'

// The desktop has no keyboard focus. The instruments themselves are the
// selectors, and every action comes from a completed left-button gesture.
export function interaction({ climate, measure, options, surfacing, structures }) {
  const input = (key) => (options.get(key)?.trim() ? Number(options.get(key)) : NaN)
  const coordinates = options.has('lat') || options.has('lon') ? { lat: input('lat'), lon: input('lon') } : null
  const link = createWeatherLink({ coordinates, onChange: (change) => climate.link(change, measure()) })
  // Diagnostic renders remain repeatable. The two user-facing entries both
  // start in automatic IP weather unless a fixed preset has been requested.
  const permitted = !options.has('offline') && (!options.has('test') || options.has('sync'))
  let network = permitted
  const preset = options.get('weather')
  let selection = names.includes(preset) ? preset : 'auto'
  let started = false
  function select(value) {
    selection = value
    if (value === 'auto' && network) {
      climate.choose('auto')
      if (started) link.enable()
    } else {
      link.disable()
      climate.choose(value === 'drift' ? 'auto' : value)
    }
  }
  function setNetwork(allow) {
    allow = permitted && allow
    if (network === allow) return
    network = allow
    if (!network) link.disable(true)
    select('auto')
  }
  function reset() {
    climate.local()
    select('auto')
  }
  function nextWeather() {
    const i = names.indexOf(selection) + 1
    select(names[i] ?? 'auto')
  }
  function start() {
    if (started) return
    started = true
    select(selection)
  }
  // Let Wallpaper Engine deliver saved properties before the first request.
  let startup
  addEventListener(
    'load',
    () => {
      startup = setTimeout(start, 850)
    },
    { once: true }
  )
  addEventListener('online', link.online)
  addEventListener('pagehide', () => {
    clearTimeout(startup)
    started = false
    link.disable(true)
  })
  addEventListener('pageshow', (event) => {
    if (event.persisted) start()
  })

  const dish = new T.Sphere(v(), 2.59)
  const mast = new T.Sphere(v(-6.36, 13.21, 0.59), 1.79)
  const sock = new T.Sphere(v(-8.21, 12.28, 1.03), 1.16)
  const where = v()
  function touch(caster, pt, hold) {
    const ray = caster.ray,
      w = climate.value
    const angle = w.radar
    dish.center.set(3.06 + 0.912 * Math.sin(angle), 16.04, -1.55 + 0.912 * Math.cos(angle))
    const time = ray.intersectSphere(dish, where)
    const target = time || ray.intersectSphere(mast, where) || ray.intersectSphere(sock, where)
    const hit = caster.intersectObject(structures, true)[0]
    if (target && (!hit || hit.distance > where.distanceTo(ray.origin) - 0.075)) {
      if (time) {
        if (!hold) climate.toggleDay()
      } else if (hold) {
        select(selection === 'auto' ? 'drift' : 'auto')
      } else nextWeather()
      return true
    }
    if (hold || !pt || (hit && hit.distance < pt.distanceTo(ray.origin) - 0.2)) return true
    if (w.lamp < 0.43) {
      surfacing(pt, measure(), w)
      return true
    }
    return false
  }
  return {
    touch,
    reset,
    setNetwork,
    pause: link.pause,
    state: () => ({ selection, network, enabled: link.active })
  }
}
