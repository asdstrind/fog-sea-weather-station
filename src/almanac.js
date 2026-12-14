import { T, v, mix, tau } from './kit.js'
import { conditions } from './climate.js'

// A local clock has no longitude. Centre the light cycle on local noon and
// let the low sun linger rather than guessing the observer's location.
export const localHour = (d = new Date()) =>
  d.getHours() + d.getMinutes() / 60 + (d.getSeconds() + d.getMilliseconds() / 1000) / 3600
const mod24 = (h) => h - 24 * Math.floor(h / 24)
const clamp = (x) => T.MathUtils.clamp(x, 0, 1)
const smooth = T.MathUtils.smoothstep
export const names = ['clear', 'fog', 'storm', 'snow']
const fronts = {
  clear: { cloud: 0.075, fog: 0.086, rain: 0, snow: 0, windMs: 4.8, thunder: 0, temp: 17 },
  fog: { cloud: 0.56, fog: 0.98, rain: 0, snow: 0, windMs: 6.1, thunder: 0, temp: 9 },
  storm: { cloud: 1, fog: 0.47, rain: 1, snow: 0, windMs: 18, thunder: 1, temp: 8 },
  snow: { cloud: 0.82, fog: 0.63, rain: 0, snow: 1, windMs: 7.3, thunder: 0, temp: -6 },
  marine: { cloud: 0.33, fog: 0.4, rain: 0, snow: 0, windMs: 7.6, thunder: 0, temp: 12 }
}
const fields = Object.keys(fronts.clear)
function blend(a, b, k) {
  const front = {}
  for (const f of fields) front[f] = mix(a[f], b[f], k)
  return front
}

// Each bank arrives over many seconds. A short calm lies between rain and
// flurries. Wind, drifting vapour and accumulated snow outlive the front.
const almanac = [
  [0, 'marine'],
  [35, 'clear'],
  [69, 'clear'],
  [114, 'fog'],
  [140, 'fog'],
  [173, 'storm'],
  [211, 'storm'],
  [245, 'marine'],
  [276, 'snow'],
  [318, 'snow'],
  [354, 'fog'],
  [398, 'marine']
]
function offshore(t) {
  const turn = t / 398
  const clock = (turn - Math.floor(turn)) * 398
  const i = almanac.findIndex(([time]) => time > clock)
  const [lo, a] = almanac[i - 1],
    [hi, b] = almanac[i]
  return blend(fronts[a], fronts[b], smooth(clock, lo, hi))
}

export function sunAt(hour, front) {
  const a = ((hour - 6) * tau) / 24
  const height = Math.sin(a),
    side = Math.cos(a)
  const day = smooth(height, -0.23, 0.25)
  const amber = Math.exp(-(((height - 0.086) / 0.254) ** 2))
  const west = (1 - side) * 0.5
  const lamp = 1 - smooth(height, -0.132, 0.02)
  const windows = clamp(
    1.043 - smooth(height, -0.04, 0.31) + 0.606 * front.rain + 0.375 * front.snow + 0.22 * front.fog
  )
  const tracking = 1 - smooth(height, 0.02, 0.234)
  const azimuth = -Math.PI + mix(0.83 + 0.116 * side, 0.536 + 0.46 * side, day)
  const altitude = 0.201 + 0.628 * Math.abs(height) * (day * 0.56 + 0.44)
  const sun = v(Math.sin(azimuth), Math.tan(altitude), Math.cos(azimuth)).normalize()
  // The low-angle light is broadened for legible shadows. In the actual
  // sky the disks still meet the horizon at locally modelled dawn and dusk.
  const elevation = height * (height < 0 ? -0.191 : 0.864)
  const celestial = -Math.PI + (height >= 0 ? 0.536 + 0.46 * side : 0.83 + 0.116 * side)
  const body = v(Math.sin(celestial), Math.tan(elevation), Math.cos(celestial)).normalize()
  return { day, amber, west, lamp, tracking, windows, sun, body, hour: mod24(hour) }
}

function thunderAt(t, thunder) {
  const n = Math.floor(t / 17)
  const a = t - n * 17 - 3 - 6.5 * (0.5 + 0.5 * Math.sin(19.7 * n + 2.44))
  // One soft rise and an afterglow. No high frequency on/off flicker.
  const flash = thunder * smooth(a, -0.23, 0) * Math.exp(-Math.max(0, a) * 3.68)
  return { flash, strike: n, strikeAge: a }
}

export function almanacClock({ hour = null, weather = 'auto', getDate = () => new Date() } = {}) {
  let clock = hour == null ? 'local' : 'fixed'
  let current = mod24(hour ?? localHour(getDate())),
    to = current
  let onward = false
  let preset = names.includes(weather) ? weather : 'auto'
  let front = fronts[preset] ?? offshore(0)
  let mantle = 0,
    wet = 0,
    air = 0,
    live = null,
    status = 'off',
    signalTime = -20,
    previousWind = 0
  let last
  function time(h, forward = false) {
    to = mod24(h)
    onward = forward
    clock = 'fixed'
  }
  function toggleDay() {
    const h = clock === 'fixed' ? to : current
    // A second tap during a transition is a reversal, not a request
    // to run all the way round the clock.
    const reverse = clock === 'fixed' && onward && mod24(to - current) > 0.14
    time(h >= 6 && h < 18 ? 0 : 12, !reverse)
  }
  function local() {
    clock = 'local'
    preset = 'auto'
  }
  function choose(name) {
    if (name === 'auto' || names.includes(name)) preset = name
  }
  function link(change, t) {
    live = change.weather
    status = change.status
    signalTime = t
    preset = 'auto'
  }
  function sample(t, dt, fixed) {
    const w = conditions(t)
    const guided = fixed != null
    const mode = guided ? (fixed.weather ?? 'auto') : preset
    const target = (guided ? fixed.front : live) ?? fronts[mode] ?? offshore(t)
    if (guided) {
      current = fixed.hour ?? 22
      front = target
      mantle = fixed.cover ?? (target.snow > 0 ? clamp(t * 0.044) * target.snow : 0)
      wet = fixed.wet ?? clamp(target.rain * 2.16 + mantle * smooth(target.temp, -1, 6))
    } else {
      if (clock === 'local') to = localHour(getDate())
      // The day/night shortcut travels forward through sunset or dawn.
      // Slow down near the horizon. Clock corrections take the short arc.
      const delta = onward && clock === 'fixed' ? mod24(to - current) : mod24(to - current + 12) - 12
      const limit = Math.min(4.76, 1.128 + Math.abs(Math.cos((current * tau) / 24)) * 7.9)
      const shift = Math.sign(delta) * Math.min(Math.abs(delta) * (1 - Math.exp(-dt * 5.348)), limit * dt)
      current = Math.abs(delta) < 0.0011 ? to : mod24(current + shift)
      if (current === to) onward = false
      front = blend(front, target, 1 - Math.exp(-dt * 0.7))
      const settle = front.snow * (1 - smooth(front.temp, 0, 4))
      const melt = (0.008 + 0.021 * front.rain + 0.023 * smooth(front.temp, -1, 16)) * (1 - settle)
      const runoff = mantle > 0.005 ? melt * 14 : 0
      mantle = clamp(mantle + dt * (0.049 * settle - melt))
      wet = clamp(wet + dt * ((front.rain * 0.433 + runoff) * (1 - wet) - 0.042 * (1 - front.rain)))
    }
    const sky = sunAt(current, front)
    const speed = 0.386 + Math.min(24, front.windMs) * 0.081
    const breeze = w.wind * speed
    if (guided) air = w.travel * speed
    else air += dt * (breeze + (previousWind || breeze)) * 0.5
    previousWind = breeze
    const squall = clamp(front.cloud * 0.68 + front.fog * 0.178 + front.rain * 0.28 + (w.squall - 0.5) * 0.151)
    const waves = 0.38 + 0.49 * speed + 0.146 * w.squall + 0.19 * front.rain
    const signal =
      status === 'ready'
        ? 0.82
        : status === 'loading'
          ? 0.6 + 0.39 * Math.sin(t * 5)
          : status === 'denied' || status === 'retry'
            ? -1 + smooth(t - signalTime, 1, 4)
            : 0
    last = {
      ...w,
      ...front,
      ...sky,
      ...thunderAt(t, front.thunder),
      squall,
      waves,
      signal,
      cover: mantle,
      wet,
      wind: breeze,
      travel: air,
      azimuth: mix(2.38, w.azimuth, sky.tracking),
      dip: mix(0.65, w.dip, sky.tracking),
      mode: live ? 'live' : mode,
      code: live?.code ?? null,
      clock: guided ? 'record' : clock,
      status
    }
    return last
  }
  return {
    sample,
    resume() {
      if (clock === 'local') current = to = localHour(getDate())
    },
    choose,
    toggleDay,
    local,
    link,
    next: () => choose(names[(names.indexOf(preset) + 1) % names.length]),
    get value() {
      return last
    }
  }
}
