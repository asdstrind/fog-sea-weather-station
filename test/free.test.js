import test from 'node:test'
import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
import { setTimeout as wait } from 'node:timers/promises'
import { T, v } from '../src/kit.js'
import { almanacClock } from '../src/almanac.js'
import { conditions } from '../src/climate.js'
import { interaction } from '../src/interaction.js'
import { orbit } from '../src/orbit.js'
import { wallpaper } from '../src/wallpaper.js'

function scene() {
  const sky = almanacClock()
  let t = 0
  sky.sample(t, 0)
  return {
    sky, measure: () => t,
    advance(seconds, update = () => {}) {
      const frames = Math.ceil(seconds * 30), dt = seconds / frames
      for (let i = 0; i < frames; ++i) {
        t += dt
        update(dt, t, sky.sample(t, dt))
      }
      return sky.value
    }
  }
}

function check(frame, hour, snow) {
  assert.equal(frame.hour, hour)
  assert.equal(frame.lamp, hour === 0 ? 1 : 0)
  assert.equal(frame.day, hour === 12 ? 1 : 0)
  assert.ok(Math.abs(frame.snow - snow) < 0.002)
}

test('independent controls reach all four combinations in either order', () => {
  const { sky, advance } = scene()
  check(sky.value, 0, 0)
  for (const first of ['toggleDay', 'toggleWeather']) {
    let hour = 0, snow = 0
    const other = first === 'toggleDay' ? 'toggleWeather' : 'toggleDay'
    for (const action of [first, other, first, other]) {
      if (action === 'toggleDay') hour = 12 - hour
      else snow = 1 - snow
      sky[action]()
      check(advance(10), hour, snow)
    }
  }
})

test('light eases across the horizon and repeated clicks follow the requested stop', () => {
  const { sky, advance } = scene()
  sky.toggleDay()
  let prev = 0, horizon = false
  advance(7, (dt, t, w) => {
    assert.ok(w.hour >= prev && w.hour - prev <= 4.76 * dt + 0.00001)
    if (w.day > 0 && w.day < 1 && w.amber > 0.8) horizon = true
    prev = w.hour
  })
  assert.ok(horizon)
  check(sky.value, 12, 0)
  sky.toggleDay()
  advance(0.5)
  sky.toggleWeather()
  advance(0.1)
  sky.toggleDay()
  check(advance(10), 12, 1)
  sky.toggleWeather()
  advance(0.5)
  sky.toggleWeather()
  check(advance(10), 12, 1)
})

test('snow keeps the sea visible and the same sky through the light transition', () => {
  const { sky, advance } = scene()
  const clear = sky.value
  sky.toggleWeather()
  const night = advance(30)
  assert.equal(night.cover, 1)
  assert.ok(night.fog > clear.fog && night.fog < 0.12)
  assert.ok(night.cloud > clear.cloud && night.cloud < 0.37)
  sky.toggleDay()
  const day = advance(7)
  check(day, 12, 1)
  assert.ok(Math.abs(night.fog - day.fog) < 0.00001)
  assert.ok(Math.abs(night.cloud - day.cloud) < 0.00001)
})

test('snow persists across light changes and thaws gradually on clear or reset', () => {
  for (const leave of ['toggleWeather', 'reset']) {
    const { sky, advance } = scene()
    sky.toggleWeather()
    const early = advance(6)
    assert.ok(early.cover > 0.08 && early.cover < 0.48)
    assert.equal(advance(20).cover, 1)
    sky.toggleDay()
    assert.equal(advance(7).cover, 1)
    check(sky.value, 12, 1)
    sky[leave]()
    assert.ok(advance(0.1).cover > 0.99)
    const thaw = advance(9)
    assert.ok(thaw.cover > 0.39 && thaw.cover < 0.95 && thaw.wet > 0.43)
    check(thaw, leave === 'reset' ? 0 : 12, 0)
    assert.equal(advance(33).cover, 0)
    assert.equal(advance(25).wet, 0)
  }
})

test('wall time and elapsed time cannot select a different sky, but machinery moves', () => {
  const { sky, advance } = scene()
  for (const hour of [0, 12]) {
    for (const snow of [0, 1]) {
      if (snow) sky.toggleWeather()
      advance(35)
      const frames = [100, 202, 340, 3600, 43200, 86400].map(t => sky.sample(t, 1 / 30))
      for (const w of frames) check(w, hour, snow)
      for (const k of ['wind', 'radar', 'travel']) {
        assert.ok(new Set(frames.map(f => f[k])).size > 1, k)
      }
      const angles = new Set(frames.map(f => f.azimuth))
      if (hour === 0) assert.ok(angles.size > 1)
      else assert.deepEqual([...angles], [2.38]) // Parked while the lamp is off.
      if (snow) sky.toggleWeather()
    }
    sky.toggleDay()
  }
})

function storage(t, store) {
  const saved = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: store })
  t.after(() => saved ? Object.defineProperty(globalThis, 'localStorage', saved) : delete globalThis.localStorage)
}

test('save the destination on each gesture, never the animation or the camera', t => {
  const key = 'fog-sea-weather-station/free/preferences', writes = []
  const keys = new Map([['unrelated', 'keep']])
  storage(t, {
    getItem: k => keys.get(k) ?? null,
    setItem(k, v) { keys.set(k, v); writes.push(k) }
  })
  const { sky, advance } = scene()
  assert.equal(writes.length, 0)
  for (const [action, time, weather] of [
    ['toggleDay', 'day', 'clear'], ['toggleWeather', 'day', 'snow'],
    ['toggleDay', 'night', 'snow'], ['toggleWeather', 'night', 'clear'],
    ['toggleWeather', 'night', 'snow'], ['reset', 'night', 'clear']
  ]) {
    const count = writes.length
    sky[action]()
    assert.deepEqual(JSON.parse(keys.get(key)), { version: 1, time, weather })
    const first = scene().sky.value
    check(first, time === 'day' ? 12 : 0, weather === 'snow' ? 1 : 0)
    assert.equal(first.cover, first.snow)
    advance(0.2)
    assert.equal(writes.length, count + 1)
    assert.equal(writes.at(-1), key)
  }
  advance(48)
  assert.equal(writes.length, 6)
  assert.equal(keys.get('unrelated'), 'keep')
})

test('ignore broken, unsupported and out-of-range records, independently per field', t => {
  let value
  storage(t, { getItem: () => value })
  for (const [record, hour = 0, snow = 0] of [
    ['{bad'], [null], [{ version: 2, time: 'day', weather: 'snow' }],
    [{ version: 1, time: 'dusk', weather: 'storm' }],
    [{ version: 1, time: 'day', weather: 'fog' }, 12],
    [{ version: 1, time: 6, weather: 'snow' }, 0, 1],
    [{ version: 1, time: ['day'], weather: ['snow'] }]
  ]) {
    value = typeof record === 'string' ? record : JSON.stringify(record)
    check(scene().sky.value, hour, snow)
  }
})

test('disabled or full storage does not block interaction or reset', t => {
  const unavailable = () => { throw new Error('Storage disabled') }
  storage(t, { getItem: unavailable, setItem: unavailable, removeItem: unavailable })
  const { sky, advance } = scene()
  sky.toggleWeather()
  sky.toggleDay()
  check(advance(15), 12, 1)
  sky.reset()
  check(advance(15), 0, 0)
})

test('no query, debug, network or clock inputs in the runtime', async () => {
  const src = new URL('../src/', import.meta.url)
  for (const name of await readdir(src, { recursive: true })) {
    if (!name.endsWith('.js')) continue
    const code = await readFile(new URL(name, src), 'utf8')
    assert.doesNotMatch(code, /open-meteo|geojs|realweather|geolocation|\bfetch\s*\(|XMLHttpRequest|\bDate\b/i, name)
    assert.doesNotMatch(code, /URLSearchParams|location\.(?!protocol)|sessionStorage|postMessage|key(?:down|up|press)|window\.station/i, name)
    if (name !== 'preferences.js') assert.doesNotMatch(code, /localStorage/i, name)
    for (const [, key] of code.matchAll(/window\.(\w+)\s*=/g)) assert.equal(key, 'wallpaperPropertyListener')
  }
  const sky = almanacClock({ hour: 6, weather: 'storm' })
  check(sky.sample(0, 0, { hour: 18, weather: 'fog' }), 0, 0)
  assert.deepEqual(Object.keys(sky).sort(), ['reset', 'sample', 'toggleDay', 'toggleWeather', 'value'])
})

test('ray hits track the dish and windsock, respect occlusion and ignore holds', () => {
  const { sky, measure, advance } = scene()
  const structures = new T.Group()
  const actions = interaction({ climate: sky, measure, structures, surfacing: assert.fail })
  const cast = (x, y, z, hold = false) => {
    const ray = new T.Raycaster(v(x, y, z + 35), v(0, 0, -1))
    actions.touch(ray, null, hold, true)
  }
  const dish = () => cast(3.06 + 0.912 * Math.sin(sky.value.radar), 16.04, -1.55)
  cast(-8.21, 12.28, 1.03, true)
  cast(3.06, 16.04, -1.55, true)
  check(advance(10), 0, 0)
  const wall = new T.Mesh(new T.BoxGeometry(30, 20, 1), new T.MeshBasicMaterial())
  wall.position.set(0, 12, 12)
  structures.add(wall)
  structures.updateMatrixWorld()
  dish()
  cast(-6.36, 13.21, 0.59)
  check(advance(10), 0, 0)
  structures.remove(wall)
  dish()
  cast(-8.21, 12.28, 1.03)
  check(advance(10), 12, 1)
  cast(-6.36, 13.21, 0.59)
  check(advance(10), 12, 0)
})

test('forwarded drag, double-click, water, pause and resume keep their roles', async t => {
  const host = new EventTarget()
  const canvas = new EventTarget()
  const doc = Object.assign(new EventTarget(), { hidden: false, querySelector: () => canvas })
  const env = { window: host, document: doc, location: { protocol: 'file:' }, innerWidth: 960, innerHeight: 540,
    addEventListener: host.addEventListener.bind(host) }
  for (const [key, value] of Object.entries(env)) {
    const saved = Object.getOwnPropertyDescriptor(globalThis, key)
    globalThis[key] = value
    t.after(() => saved ? Object.defineProperty(globalThis, key, saved) : delete globalThis[key])
  }
  const camera = new T.PerspectiveCamera(34, 16 / 9, 0.3, 350)
  const { sky, measure, advance } = scene()
  let jumps = 0
  const actions = interaction({ climate: sky, measure, structures: new T.Group(), surfacing: () => jumps++ })
  const controls = orbit(canvas, camera, measure, actions)
  const step = s => advance(s, controls.update)
  const pump = wallpaper({ animate: false, draw() {}, controls })
  const mouse = (type, x, y, buttons = 0) => host.dispatchEvent(
    Object.assign(new Event(type), { button: 0, clientX: x, clientY: y, buttons }))
  const tap = (x, y) => { mouse('mousedown', x, y, 1); mouse('mouseup', x, y) }
  const yaw = controls.state.yaw
  step(1)
  mouse('mousedown', 300, 210, 1)
  mouse('mousemove', 415, 265, 0)
  mouse('mouseup', 415, 265)
  step(1)
  assert.ok(Math.abs(controls.state.yaw - yaw) > 0.3)
  tap(180, 410); tap(180, 410)
  step(2)
  assert.ok(Math.abs(controls.state.yaw - yaw) < 0.001)
  tap(180, 410)
  await wait(335)
  assert.ok(Math.abs(step(3).azimuth - conditions(measure()).azimuth) > 0.3)
  assert.ok(Math.abs(Math.sin(step(6).azimuth - conditions(measure()).azimuth)) < 0.001)
  assert.equal(jumps, 0)
  tap(488, 104)
  tap(334, 149)
  await wait(335)
  check(step(10), 12, 1)
  tap(740, 400)
  await wait(335)
  assert.equal(jumps, 1)
  host.wallpaperPropertyListener.setPaused(true)
  assert.ok(pump.stopped())
  tap(334, 149)
  await wait(335)
  host.wallpaperPropertyListener.setPaused(false)
  assert.ok(!pump.stopped())
  check(step(10), 12, 1)
  tap(488, 104); tap(488, 104)
  check(step(10), 0, 0)
  assert.equal(jumps, 1)
})
