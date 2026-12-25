// Wallpaper Engine can forward mousemove with buttons=0 during a left drag.
// Keep the actual down/up pair as the source of truth. Pointer capture and
// inferred pointer releases are unreliable on a forwarded desktop surface.
export function leftButton(canvas, { point, reset, drag, endDrag, stop }) {
  const slop = 4,
    holdMs = 420,
    doubleMs = 300
  let down = null,
    tap = null,
    blocked = false

  function discardTap() {
    if (tap) clearTimeout(tap.timer)
    tap = null
  }
  function commit() {
    if (!tap) return
    const { x, y, mouse } = tap
    discardTap()
    point(x, y, false, mouse)
  }
  function cancel() {
    discardTap()
    down = null
    stop()
  }
  function press(e) {
    if (blocked || (!e.pointerType && e.sourceCapabilities?.firesTouchEvents)) return
    if (e.button !== 0 || e.buttons & ~1) {
      if (down) cancel()
      return
    }
    const t = performance.now(),
      x = e.clientX,
      y = e.clientY
    const second = !!tap && t - tap.t < doubleMs && Math.hypot(x - tap.x, y - tap.y) < 12
    if (second) discardTap()
    else commit()
    stop()
    const mouse = !e.pointerType || e.pointerType === 'mouse'
    down = { second, x, y, mouse, start: t, moved: t, dragging: false }
  }
  function track(p, x, y, now) {
    const dx = x - p.x,
      dy = y - p.y
    if (!dx && !dy) return
    if (!p.dragging && Math.hypot(dx, dy) < slop) return
    p.dragging = true
    drag(dx, dy, Math.min(0.046, Math.max(0.009, (now - p.moved) * 0.001)))
    p.x = x
    p.y = y
    p.moved = now
  }
  function move(e) {
    if (!down || (!e.pointerType && e.sourceCapabilities?.firesTouchEvents)) return
    if (e.buttons & ~1) return cancel()
    track(down, e.clientX, e.clientY, performance.now())
  }
  function release(e) {
    const p = down
    if (!p || (!e.pointerType && e.sourceCapabilities?.firesTouchEvents)) return
    if (e.button !== 0 || e.buttons & ~1) return cancel()
    const now = performance.now()
    // Some hosts coalesce the whole motion into the final release. Include
    // that distance without adding velocity from a single late coordinate.
    const coast = p.dragging && now - p.moved < 76 && p.x === e.clientX && p.y === e.clientY
    track(p, e.clientX, e.clientY, now)
    down = null
    if (p.dragging) endDrag(coast)
    else if (now - p.start >= holdMs) point(p.x, p.y, true, p.mouse)
    else if (p.second) reset()
    else tap = { x: p.x, y: p.y, mouse: p.mouse, t: now, timer: setTimeout(commit, doubleMs) }
  }

  // Window capture sees forwarded mouse events even when the host targets
  // the document or body. A move by itself can never begin an orbit.
  addEventListener('mousedown', press, true)
  addEventListener('mousemove', move, true)
  addEventListener('mouseup', release, true)
  // Touch and pen use pointer capture. Mouse input stays on the host path.
  canvas.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.pointerType === 'mouse' || !e.pointerType) return
    e.preventDefault()
    canvas.setPointerCapture(e.pointerId)
    press(e)
  })
  for (const [event, handle] of [['pointermove', move], ['pointerup', release]]) {
    canvas.addEventListener(event, (e) => {
      if (e.isPrimary && e.pointerType && e.pointerType !== 'mouse') handle(e)
    })
  }
  addEventListener(
    'pointercancel',
    (e) => {
      if (e.isPrimary && down) cancel()
    },
    true
  )
  addEventListener('blur', cancel)
  addEventListener('pagehide', cancel)
  document.addEventListener('mouseleave', (e) => {
    if (down && (e.clientX <= 0 || e.clientY <= 0 || e.clientX >= innerWidth - 1 || e.clientY >= innerHeight - 1))
      cancel()
  })
  return {
    held: () => !!down,
    pause(value) {
      blocked = value
      if (value) cancel()
    }
  }
}
