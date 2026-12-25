import { T, v, mix, tau } from './kit.js'
import { conditions } from './climate.js'
import { loadPreferences, savePreferences } from './preferences.js'

const mod24 = (h) => h - 24 * Math.floor(h / 24)
const clamp = (x) => T.MathUtils.clamp(x, 0, 1)
const smooth = T.MathUtils.smoothstep
const DAY = 12, NIGHT = 0
const clear = { cloud: 0.075, fog: 0.086, snow: 0, windMs: 4.8, temp: 17 }
const snow = { cloud: 0.36, fog: 0.118, snow: 1, windMs: 7.3, temp: -6 }
const fields = Object.keys(clear)

function sunAt(hour, front) {
  const a = ((hour - 6) * tau) / 24
  const height = Math.sin(a),
    side = Math.cos(a)
  const day = smooth(height, -0.23, 0.25)
  const amber = Math.exp(-(((height - 0.086) / 0.254) ** 2))
  const west = (1 - side) * 0.5
  const lamp = 1 - smooth(height, -0.132, 0.02)
  const windows = clamp(1.043 - smooth(height, -0.04, 0.31) + 0.375 * front.snow + 0.22 * front.fog)
  const tracking = 1 - smooth(height, 0.02, 0.234)
  const azimuth = -Math.PI + mix(0.83 + 0.116 * side, 0.536 + 0.46 * side, day)
  const altitude = 0.201 + 0.628 * Math.abs(height) * (day * 0.56 + 0.44)
  const sun = v(Math.sin(azimuth), Math.tan(altitude), Math.cos(azimuth)).normalize()
  const elevation = height * (height < 0 ? -0.191 : 0.864)
  const celestial = -Math.PI + (height >= 0 ? 0.536 + 0.46 * side : 0.83 + 0.116 * side)
  const body = v(Math.sin(celestial), Math.tan(elevation), Math.cos(celestial)).normalize()
  return { day, amber, west, lamp, tracking, windows, sun, body, hour }
}

// The instruments change independent destinations. Only the journey between
// them uses a continuous hour and front. Neither advances on a schedule.
export function almanacClock() {
  const saved = loadPreferences()
  let to = saved.time === 'day' ? DAY : NIGHT,
    current = to,
    onward = false,
    target = saved.weather === 'snow' ? snow : clear
  const front = { ...target }
  let mantle = target.snow,
    wet = 0,
    air = 0,
    previousWind = 0,
    last

  function remember() {
    savePreferences(to === DAY ? 'day' : 'night', target === snow ? 'snow' : 'clear')
  }
  function toggleDay() {
    // Another click mid-transition is relative to the last requested stop.
    to = to === NIGHT ? DAY : NIGHT
    onward = mod24(to - current) <= 18.5
    remember()
  }
  function toggleWeather() {
    target = target === clear ? snow : clear
    remember()
  }
  function reset() {
    to = NIGHT
    target = clear
    onward = false
    remember()
  }
  function sample(t, dt) {
    const w = conditions(t)
    // Ease into the stop and slow down at the horizon. A reset takes the
    // short arc and leaves the accumulated snow and meltwater intact.
    const delta = onward ? mod24(to - current) : mod24(to - current + 12) - 12
    const limit = Math.min(4.76, 1.128 + Math.abs(Math.cos((current * tau) / 24)) * 7.9)
    const shift = Math.sign(delta) * Math.min(Math.abs(delta) * (1 - Math.exp(-dt * 5.348)), limit * dt)
    current = Math.abs(delta) < 0.0011 ? to : mod24(current + shift)
    if (current === to) onward = false

    const k = 1 - Math.exp(-dt * 0.7)
    for (const f of fields) front[f] = mix(front[f], target[f], k)
    const settle = front.snow * (1 - smooth(front.temp, 0, 4))
    const melt = (0.008 + 0.023 * smooth(front.temp, -1, 16)) * (1 - settle)
    const runoff = mantle > 0.005 ? melt * 14 : 0
    mantle = clamp(mantle + dt * (0.049 * settle - melt))
    wet = clamp(wet + dt * (runoff * (1 - wet) - 0.042))

    const sky = sunAt(current, front)
    const speed = 0.386 + Math.min(24, front.windMs) * 0.081
    const breeze = w.wind * speed
    air += dt * (breeze + (previousWind || breeze)) * 0.5
    previousWind = breeze
    last = {
      ...w,
      ...front,
      ...sky,
      squall: clamp(front.cloud * 0.68 + front.fog * 0.178 + (w.squall - 0.5) * 0.151),
      waves: 0.38 + 0.49 * speed + 0.146 * w.squall,
      cover: mantle,
      wet,
      wind: breeze,
      travel: air,
      azimuth: mix(2.38, w.azimuth, sky.tracking),
      dip: mix(0.65, w.dip, sky.tracking)
    }
    return last
  }

  return { sample, toggleDay, toggleWeather, reset, get value() { return last } }
}
