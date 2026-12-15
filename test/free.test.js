import test from 'node:test'
import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
import { setTimeout as wait } from 'node:timers/promises'
import { T } from '../src/kit.js'
import { conditions } from '../src/climate.js'
import { orbit } from '../src/orbit.js'
import { wallpaper } from '../src/wallpaper.js'

test('one fog bank through every sweep, with moving wind, radar and light', () => {
  const frames = [0, 2, 34.1, 104.7, 3600, 43200, 86400].map(conditions)
  assert.ok(frames.every(f => f.mist === frames[0].mist && f.mist > 0))
  for (const k of ['wind', 'radar', 'azimuth']) {
    assert.ok(new Set(frames.map(f => f[k])).size > 1, k)
  }
})

test('runtime has no time, weather, location or network inputs', async () => {
  const src = new URL('../src/', import.meta.url)
  const files = (await readdir(src)).filter(name => name.endsWith('.js'))
  for (const name of files) {
    const code = await readFile(new URL(name, src), 'utf8')
    assert.doesNotMatch(code, /open-meteo|geojs|realweather|geolocation|\bfetch\s*\(|XMLHttpRequest|\bDate\b/i, name)
    for (const [, key] of code.matchAll(/options\.(?:get|has)\(['"]([^'"]+)['"]\)/g))
      assert.ok(['test', 'live', 'aa'].includes(key), key)
  }
})

test('mouse drag survives host forwarding, the lamp tracks open water, double-click resets', async t => {
  const host = new EventTarget()
  const canvas = new EventTarget()
  const doc = Object.assign(new EventTarget(), { hidden: false, querySelector: () => canvas })
  const env = { window: host, document: doc, innerWidth: 960, innerHeight: 540,
    addEventListener: host.addEventListener.bind(host) }
  for (const [key, value] of Object.entries(env)) {
    const saved = Object.getOwnPropertyDescriptor(globalThis, key)
    globalThis[key] = value
    t.after(() => saved ? Object.defineProperty(globalThis, key, saved) : delete globalThis[key])
  }
  const camera = new T.PerspectiveCamera(34, 16 / 9, 0.3, 350)
  let time = 0
  const controls = orbit(canvas, camera, () => time, new T.Group())
  const pump = wallpaper({ animate: false, draw() {}, controls })
  const mouse = (type, x, y, buttons = 0) => host.dispatchEvent(
    Object.assign(new Event(type), { button: 0, clientX: x, clientY: y, buttons }))
  const tap = () => { mouse('mousedown', 180, 410, 1); mouse('mouseup', 180, 410) }
  const advance = seconds => {
    let frame
    for (let i = 0; i < seconds * 30; i++) {
      time += 1 / 30
      frame = conditions(time)
      controls.update(1 / 30, time, frame)
    }
    return frame
  }
  const yaw = controls.state.yaw
  advance(1)
  mouse('mousedown', 300, 210, 1)
  mouse('mousemove', 415, 265, 0)
  mouse('mouseup', 415, 265)
  advance(1)
  assert.ok(Math.abs(controls.state.yaw - yaw) > 0.3)
  tap(); tap()
  advance(2)
  assert.ok(Math.abs(controls.state.yaw - yaw) < 0.001)
  tap()
  await wait(335)
  assert.ok(Math.abs(advance(3).azimuth - conditions(time).azimuth) > 0.3)
  assert.ok(Math.abs(Math.sin(advance(6).azimuth - conditions(time).azimuth)) < 0.001)
  host.wallpaperPropertyListener.setPaused(true)
  assert.ok(pump.state().paused)
  host.wallpaperPropertyListener.setPaused(false)
  assert.ok(!pump.state().paused)
})
