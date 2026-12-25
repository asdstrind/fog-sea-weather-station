// One frame pump for both Wallpaper Engine's Chromium host and a local file.
// Use the host's dynamic FPS limit. The absolute deadline preserves cadence
// when the refresh rate is not an integer multiple of the chosen frame rate.
export function wallpaper({ animate, draw, controls }) {
  let fps = 30,
    paused = false,
    hidden = document.hidden,
    lost = false
  let running = false,
    ticket = null,
    due = 0,
    last = null
  const blocked = () => paused || hidden || lost
  function tick(now) {
    ticket = null
    if (!running) return
    const period = 1000 / fps
    if (now + 0.4 >= due) {
      const dt = last == null ? 0 : Math.max(0, Math.min(Math.max(0.12, 1.2 / fps), (now - last) * 0.001))
      last = now
      due = !due || now - due > period ? now + period : due + period
      draw(dt)
    }
    if (running) ticket = requestAnimationFrame(tick)
  }
  function sync() {
    const stop = blocked()
    controls.pause(stop)
    if (running === (animate && !stop)) return
    running = !stop && animate
    last = null
    due = 0
    if (ticket !== null) cancelAnimationFrame(ticket)
    ticket = null
    if (running) {
      ticket = requestAnimationFrame(tick)
    }
  }
  // The downloadable wallpaper runs from disk. Pages needs no host API.
  if (location.protocol === 'file:') window.wallpaperPropertyListener = {
    applyGeneralProperties(properties) {
      const limit = Number(properties?.fps)
      if (Number.isFinite(limit) && limit > 0) {
        fps = Math.max(1, Math.min(360, limit))
        due = 0
      }
    },
    setPaused(value) {
      paused = !!value
      sync()
    }
  }
  document.addEventListener('visibilitychange', () => {
    hidden = document.hidden
    sync()
  })
  const canvas = document.querySelector('canvas')
  canvas.addEventListener('webglcontextlost', () => {
    lost = true
    sync()
  })
  canvas.addEventListener('webglcontextrestored', () => {
    lost = false
    sync()
  })
  sync()
  return {
    stopped: blocked,
    state: () => ({ fps, paused, hidden, lost, running })
  }
}
