import { T, group, box, rod, cylinder, ball, mesh, wire, glow, random, tau, v } from './kit.js'

const steel = 0x364758,
  ink = 0x182937,
  rim = 0x22394a,
  salt = 0xd9dcc9
const red = 0xd64a2b,
  rust = 0x863620,
  brass = 0xeaa04a,
  teal = 0x326170
const bulb = { color: 0xffc469, emit: 1.45 }
const pipe = 0x839192
const r = random(77148)

function pane(p, w, h, cols, light = true) {
  box(p, ink, 0, 0, 0, w + 0.14, h + 0.14, 0.105)
  const step = (w - 0.04) / cols
  for (let i = 0; i < cols; i++) {
    const x = -w / 2 + step * (i + 0.5) + 0.02
    const lit = light && r() > 0.18
    const col = lit
      ? { color: r() < 0.52 ? 0xffa543 : 0xffcd69, emit: 0.79 + r() * 0.49, pulse: 2, kind: -1 }
      : 0x315461
    box(p, col, x, 0, 0.076, step - 0.052, h - 0.065, 0.05)
    if (i > 0) box(p, teal, x - step * 0.5, 0, 0.11, 0.054, h, 0.065)
    if (r() < 0.6) {
      const shade = h * (0.03 + 0.16 * r())
      box(p, steel, x, h * 0.5 - shade * 0.5, 0.108, step, shade, 0.01)
    }
  }
  box(p, rim, 0, h * 0.18, 0.11, w, 0.038, 0.055)
  box(p, steel, 0, -h * 0.5 - 0.065, 0.06, w + 0.25, 0.095, 0.24)
  box(p, teal, 0, h * 0.5 + 0.08, 0.085, w + 0.21, 0.075, 0.28)
  if (light) glow(p, 0xff9b44, 0, 0.02, 0.16, w * 0.85, 2)
}

function house(p) {
  const g = group(p, -2, 4.75, -0.075)
  // Prefabricated siding is recessed between the corner posts.
  box(g, teal, 0, 0.37, 0, 6.21, 0.74, 4.45)
  box(g, 0xc4c9bb, 0, 1.735, 0, 6.19, 2.01, 4.43)
  const profile = new T.Shape()
  profile.moveTo(-2.225, 0)
  profile.lineTo(0, 1.62)
  profile.lineTo(2.225, 0)
  profile.closePath()
  mesh(
    group(g, -3.095, 2.73, 0),
    salt,
    new T.ExtrudeGeometry(profile, { depth: 6.19, bevelEnabled: false })
  ).rotation.y = Math.PI * 0.5
  for (const s of [-1, 1]) {
    const wall = group(g, 0, 0, 2.225 * s)
    if (s < 0) wall.rotation.y = Math.PI
    for (let k = 0; k < 7; k++) {
      box(wall, k % 2 ? 0xb8bfae : 0xd0d2bf, 0, 0.88 + k * 0.283, 0, 6.15, 0.257, 0.031)
    }
    box(wall, steel, 0, 0.13, 0, 6.24, 0.19, 0.14)
    box(wall, rim, 0, 0.7, 0.015, 6.24, 0.092, 0.11)
    for (const x of [-3.055, 3.055]) box(wall, steel, x, 1.35, 0, 0.15, 2.7, 0.16)
    if (s === 1) {
      pane(group(wall, -0.925, 1.64, 0.06), 3.48, 1.17, 5)
      const porch = group(wall, 1.79, 0, 0.11)
      box(porch, rim, 0, 1.11, 0, 1.17, 2.24, 0.19)
      box(porch, red, 0, 1.055, 0.08, 0.975, 2.11, 0.13)
      box(porch, rust, 0, 0.57, 0.155, 0.77, 0.85, 0.02)
      pane(group(porch, 0, 1.52, 0.16), 0.59, 0.54, 1)
      rod(porch, brass, [0.335, 0.9, 0.2], [0.335, 1.15, 0.2], 0.043)
      box(porch, ink, 0, 2.29, 0.15, 1.48, 0.085, 0.93)
      box(porch, bulb, 0, 2.206, 0.245, 0.51, 0.081, 0.18)
      glow(porch, 0xffaa44, 0, 2.14, 0.32, 1.8)
      for (const j of [-1, 1]) rod(porch, steel, [0.65 * j, 1.85, 0.05], [0.65 * j, 2.28, 0.52], 0.032)
    } else {
      pane(group(wall, 1.65, 1.62, 0.06), 1.94, 0.98, 3, false)
      pane(group(wall, -1.28, 1.62, 0.06), 2.25, 1.12, 3)
      for (let i = 0; i < 3; i++) box(wall, steel, 0, 0.28 + 0.104 * i, 0.15, 6.1, 0.045, 0.13)
    }
    const end = group(g, s * 3.095, 0, 0)
    end.rotation.y = s * Math.PI * 0.5
    box(end, teal, 0, 0.69, 0, 4.45, 0.096, 0.13)
    box(end, rim, 0, 0.14, 0, 4.45, 0.22, 0.17)
    pane(group(end, s > 0 ? -1.23 : 1.4, 1.61, 0.05), 1.27, 1.03, 2, s > 0)
    box(end, rim, 0, 3.125, 0.035, 1.08, 0.53, 0.08)
    for (let i = 0; i < 5; ++i) box(end, pipe, 0, 2.93 + i * 0.095, 0.11, 1.04, 0.047, 0.085)
    for (const u of [-0.74, 0.74]) rod(end, steel, [0, 4.15, 0.095], [u * 2.8, 2.71, 0.095], 0.058)
    const slant = Math.atan(1.62 / 2.225)
    const roof = group(g, 0, 3.421, s * 1.278)
    roof.scale.x = 0.943
    roof.rotation.x = slant * s
    box(roof, rust, 0, -0.027, 0, 6.97, 0.17, 3.18)
    const shades = [0xc24427, 0xca4527, 0xd04d2d, 0xb33925]
    for (let i = 0; i < 23; ++i) {
      const x = (i - 11) * 0.301
      box(roof, shades[Math.floor(r() * 4)], x, 0.063, 0, 0.302, 0.048, 3.15)
      box(roof, 0xef6539, x - 0.135, 0.106, 0, 0.039, 0.072, 3.18)
    }
    box(roof, 0x682e25, 0, -0.075, s * 1.583, 7.04, 0.22, 0.12)
    box(roof, red, 0, 0.071, s * 1.59, 7.01, 0.072, 0.113)
    for (let j = -3; j <= 3; j++) box(roof, steel, j, -0.095, s * 1.62, 0.08, 0.132, 0.11)
    rod(g, steel, [-2.915, 0.04, 2.39 * s], [-2.915, 2.59, 2.39 * s], 0.078, 8)
  }
  rod(g, 0xef6734, [-3.324, 4.443, 0], [3.324, 4.443, 0], 0.129, 8)
  // Paired exhaust flues, band clamps, a service hatch and a shaded vent.
  for (let i = 0; i < 2; ++i) {
    const f = group(g, -1.78 + i * 0.57, 4.0, -0.39)
    const top = i === 0 ? 1.52 : 1.05
    box(f, rim, 0, -0.06, 0, 0.54, 0.51, 0.62)
    cylinder(f, i ? pipe : 0xe8debf, 0, top * 0.5, 0, 0.152, 0.152, top)
    for (let y of [0.3, top - 0.21]) cylinder(f, ink, 0, y, 0, 0.185, 0.185, 0.103)
    cylinder(f, steel, 0, top, 0, 0.164, 0.285, 0.133)
  }
  const vent = group(g, 1.67, 3.735, 1.08)
  vent.rotation.x = 0.629
  box(vent, rust, 0, 0, 0, 1.17, 0.14, 0.86)
  box(vent, ink, 0, 0.093, 0, 1.03, 0.066, 0.72)
  for (let j = 0; j < 5; j++) box(vent, 0x7d5143, 0, 0.155, -0.28 + j * 0.14, 0.95, 0.045, 0.074)
  for (let i = 0; i < 2; i++) {
    const f = group(g, -2.12 + i * 1.35, 0, -2.925)
    box(f, steel, 0, 0.5, 0, 1.21, 0.87, 0.82)
    box(f, salt, 0, 0.95, 0, 1.24, 0.12, 0.87)
    for (let j = 0; j < 5; j++) box(f, ink, 0, 0.28 + j * 0.128, -0.42, 1.055, 0.062, 0.12)
  }
}

const radial = (g, n, i, R, y = 0) => {
  const a = (i * tau) / n
  const f = group(g, Math.sin(a) * R, y, Math.cos(a) * R)
  f.rotation.y = a
  return f
}
function tower(p) {
  const g = group(p, 3.06, 0, -1.55)
  const drum = (col, lo, hi, r0, r1 = r0, n = 12) => {
    const m = cylinder(g, col, 0, (lo + hi) / 2, 0, r1, r0, hi - lo, n)
    m.rotation.y = Math.PI / n
  }
  drum(steel, 4.74, 5.13, 1.83, 1.68)
  drum(teal, 5.13, 5.73, 1.68, 1.63)
  drum(salt, 5.73, 7.37, 1.63, 1.53)
  drum(red, 7.37, 9.23, 1.53, 1.414)
  drum(salt, 9.23, 10.85, 1.414, 1.34)
  for (let [h, R] of [
    [5.18, 1.72],
    [7.36, 1.56],
    [9.22, 1.46],
    [10.53, 1.4]
  ])
    drum(h === 7.36 ? rust : steel, h, h + 0.078, R)
  for (let i = 0; i < 12; i++) {
    const rib = radial(g, 12, i + 0.5, 1.52, 7.88)
    rib.rotation.x = -0.062
    box(rib, i % 2 ? 0x889997 : 0xbfbda7, 0, 0, 0, 0.049, 5.45, 0.056)
    const brace = radial(g, 12, i, 1.31)
    rod(brace, rim, [0, 9.8, 0], [0, 10.81, 0.87], 0.078)
    if (i === 0 || i === 3 || i === 6 || i === 8) {
      const f = radial(g, 12, i, 1.43, 8.31)
      cylinder(f, ink, 0, 0, 0.04, 0.358, 0.358, 0.12, 12).rotation.x = Math.PI / 2
      cylinder(f, brass, 0, 0, 0.1, 0.278, 0.278, 0.067, 12).rotation.x = Math.PI / 2
      cylinder(f, bulb, 0, 0, 0.14, 0.207, 0.207, 0.06, 12).rotation.x = Math.PI / 2
      box(f, rim, 0, 0, 0.19, 0.435, 0.04, 0.04)
      glow(f, 0xffa656, 0, 0, 0.25, 1.12)
    }
  }
  const door = radial(g, 12, 0, 1.58)
  box(door, steel, 0, 5.89, 0.015, 1.02, 2.28, 0.2)
  box(door, 0x346275, 0, 5.83, 0.124, 0.87, 2.14, 0.09)
  pane(group(door, 0, 6.36, 0.18), 0.54, 0.55, 1)
  box(door, brass, 0.29, 5.6, 0.22, 0.15, 0.06, 0.1)
  box(door, ink, 0, 7.04, 0.27, 1.23, 0.105, 0.7)
  // A cage ladder is fixed to the sea-facing side of the tapered drum.
  const cage = radial(g, 12, 2, 1.8)
  for (const x of [-0.29, 0.29]) box(cage, brass, x, 8.31, 0.12, 0.06, 7.06, 0.074)
  for (let i = 0; i < 20; i++)
    rod(cage, steel, [-0.29, 4.98 + i * 0.316, 0.12], [0.29, 4.98 + i * 0.316, 0.12], 0.033)
  for (let i = 0; i < 5; i++) {
    const y = 7 + i * 0.78
    const pts = []
    for (let k = 0; k <= 6; k++)
      pts.push([0.391 * Math.cos((k * Math.PI) / 6), y, 0.1 + 0.53 * Math.sin((k * Math.PI) / 6)])
    wire(cage, 0xf5aa4d, pts, 0.028)
    for (const x of [-0.29, 0.29]) rod(cage, steel, [x, y, -0.5], [x, y, 0.1], 0.035)
  }
  for (let k = 1; k < 6; k += 2)
    box(
      cage,
      steel,
      0.391 * Math.cos((k * Math.PI) / 6),
      8.55,
      0.1 + 0.53 * Math.sin((k * Math.PI) / 6),
      0.039,
      3.21,
      0.039
    )
  drum(rim, 10.58, 10.79, 1.38, 2.33, 16)
  drum(0x7d9997, 10.79, 10.96, 2.395, 2.395, 16)
  drum(steel, 10.96, 11.07, 2.41, 2.41, 16)
  drum(0xa42e1d, 11.07, 11.45, 1.817)
  drum(ink, 11.45, 12.88, 1.734)
  for (let i = 0; i < 12; i++) {
    const win = radial(g, 12, i, 1.697, 12.09)
    const glass =
      i === 8 || i === 11
        ? 0x416074
        : { color: i % 3 === 1 ? 0xffcd79 : 0xff9639, emit: i % 4 === 0 ? 0.76 : 1.06, pulse: 2, kind: -2 }
    box(win, glass, 0, 0, 0, 0.885, 1.105, 0.047)
    box(win, ink, 0.44, 0, 0.026, 0.079, 1.32, 0.105)
    box(win, steel, 0, 0.272, 0.053, 0.9, 0.048, 0.083)
    if (i % 2 === 0) box(win, steel, -0.122, 0, 0.048, 0.033, 1.09, 0.08)
    for (const y of [-0.525, 0.532]) box(win, rim, 0, y, 0.071, 0.91, 0.091, 0.112)
    if (typeof glass === 'object') glow(win, 0xff963c, 0, 0.04, 0.14, 1.93, 2)
  }
  for (let i = 0; i < 16; i++) {
    const post = radial(g, 16, i, 2.31)
    box(post, steel, 0, 11.54, 0, 0.057, 0.97, 0.057)
    if (i !== 2)
      for (const y of [11.5, 12.01]) {
        const s = radial(g, 16, i + 0.5, 2.31 * Math.cos(Math.PI / 16), y)
        box(s, y > 12 ? 0xe5c089 : steel, 0, 0, 0, 0.924, 0.052, 0.05)
      }
  }
  drum(ink, 12.72, 12.91, 2.12, 2.12, 16)
  drum(red, 12.91, 13.25, 2.16, 1.96, 16)
  drum(0xfa6338, 13.25, 13.34, 1.975, 1.975, 16)
  drum(rim, 13.34, 13.56, 1.96, 1.96, 16)
  const beam = group(g, 0, 12.18, 0)
  beam.userData.dynamic = true
  box(beam, steel, 0, 0.563, 2.16, 0.26, 0.156, 1.08)
  for (const side of [-1, 1]) {
    rod(beam, rim, [side * 0.09, 0.55, 2.46], [side * 0.411, 0.462, 2.58], 0.061)
    rod(beam, rim, [side * 0.411, 0.462, 2.58], [side * 0.411, 0, 2.58], 0.067)
    rod(beam, brass, [side * 0.34, 0, 2.58], [side * 0.477, 0, 2.58], 0.092)
  }
  const lamp = group(beam, 0, 0, 2.58)
  lamp.userData.dynamic = true
  rod(lamp, rim, [0, 0, -0.47], [0, 0, 0.2], 0.37, 12)
  rod(lamp, brass, [0, 0, 0.15], [0, 0, 0.245], 0.391, 12)
  rod(lamp, { color: 0xffe5a0, emit: 2, pulse: 3 }, [0, 0, 0.25], [0, 0, 0.29], 0.313, 12)
  glow(lamp, 0xffb960, 0, 0, 0.43, 3.9, 3)
  return { beam, lamp }
}
function service(p) {
  const f = group(p, 0, 4.75, 0)
  // An insulated connection box, its trunking and a service pipe on the west end.
  const service = group(f, -5.134, 0, -1.13)
  service.rotation.y = -Math.PI * 0.5
  box(service, rim, 0, 1.33, 0.1, 0.77, 1.02, 0.28)
  box(service, 0x899b97, 0, 1.35, 0.24, 0.68, 0.91, 0.08)
  box(service, brass, 0, 1.62, 0.29, 0.38, 0.113, 0.02)
  for (let i = 0; i < 3; ++i) box(service, steel, 0, 1.13 - i * 0.071, 0.293, 0.47, 0.033, 0.034)
  for (const x of [-0.24, 0, 0.239]) {
    rod(service, ink, [x, 0.27, 0.088], [x, 0.97, 0.13], 0.047)
    box(service, steel, x, 0.778, 0.125, 0.132, 0.182, 0.11)
  }
  wire(
    service,
    pipe,
    [
      [-0.56, 2.43, 0.11],
      [-0.52, 0.625, 0.11],
      [-0.41, 0.449, 0.12],
      [1.8, 0.45, 0.12]
    ],
    0.061
  )
  // The equipment case and tie-downs leave the ladder and stair gate clear.
  const caseBox = group(f, 1.54, 0, 0.283)
  caseBox.rotation.y = 0.08
  box(caseBox, rim, 0, 0.355, 0, 0.714, 0.66, 0.807)
  box(caseBox, 0xbb5a29, 0, 0.38, 0, 0.739, 0.562, 0.85)
  box(caseBox, brass, 0, 0.685, 0, 0.79, 0.128, 0.89)
  for (const x of [-0.247, 0.247]) {
    box(caseBox, ink, x, 0.39, 0, 0.062, 0.741, 0.897)
    box(caseBox, pipe, x, 0.509, 0.462, 0.093, 0.134, 0.036)
  }
  box(caseBox, steel, 0, 0.41, 0.438, 0.238, 0.07, 0.052)
  const base = group(f, 4.494, 0, 1.055)
  cylinder(base, steel, 0, 0.387, 0, 0.286, 0.286, 0.76)
  for (const y of [0.107, 0.537, 0.76]) cylinder(base, rim, 0, y, 0, 0.3, 0.3, 0.073)
  cylinder(base, 0xbf5831, 0, 0.315, 0, 0.298, 0.298, 0.337)
  box(base, pipe, 0, 0.799, 0, 0.316, 0.047, 0.061)
  // Back-wall downpipe, cable tray and a pair of ceramic insulators.
  const end = group(f, 0.27, 0, -2.378)
  wire(
    end,
    teal,
    [
      [-0.05, 0.064, 0],
      [-0.05, 1.894, 0],
      [0.05, 2.11, 0],
      [0.68, 2.29, -0.09]
    ],
    0.068
  )
  for (let i = 0; i < 4; i++) box(end, rim, 0, 0.26 + i * 0.614, 0, 0.21, 0.054, 0.178)
  for (const x of [-1.63, -1.37]) {
    box(end, steel, x, 1.53, 0, 0.16, 0.523, 0.181)
    for (let j = 0; j < 3; j++) cylinder(end, salt, x, 1.817 + j * 0.068, 0, 0.106, 0.106, 0.046)
    wire(
      end,
      ink,
      [
        [x, 1.936, 0],
        [x, 1.185, -0.261],
        [x + 0.01, 0.654, -0.196],
        [x, 0.128, 0]
      ],
      0.026
    )
  }
  // Shadow shapes behind the observation-room glazing.
  const sill = group(f, -2.887, 1.062, 2.404)
  for (const [x, h, width] of [
    [-0.88, 0.196, 0.37],
    [-0.92, 0.26, 0.21],
    [0.47, 0.135, 0.364],
    [0.85, 0.233, 0.086],
    [1.3, 0.153, 0.162]
  ]) {
    box(sill, 0x623f30, x, h * 0.5, 0, width, h, 0.025)
  }
  for (const x of [-1.12, -0.37, 0.476, 0.99]) box(sill, rim, x, -0.278, -0.034, 0.077, 0.312, 0.161)
}
export function station(root) {
  house(root)
  service(root)
  const { beam, lamp } = tower(root)
  // Two catenaries carry the instrument lines over the roof.
  for (let i = 0; i < 2; i++) {
    const a = v(-5.6, 11.03 + i * 0.28, 0.52),
      b = v(1.44, 10.74 + i * 0.26, -1.48)
    const pts = []
    for (let j = 0; j <= 14; j++) {
      const u = j / 14,
        point = a.clone().lerp(b, u)
      point.y -= u * (1 - u) * (3.72 - i * 0.91)
      pts.push(point.toArray())
    }
    wire(root, ink, pts, i ? 0.026 : 0.036)
  }
  return (_t, w) => {
    beam.rotation.y = w.azimuth
    lamp.rotation.x = w.dip
  }
}
