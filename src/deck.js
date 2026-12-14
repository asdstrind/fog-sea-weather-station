// Tidal works. All heights are metres above mean water, measured at the walking surface.
import { T, group, box, rod, cylinder, mesh, wire, glow } from './kit.js'

const TOP = 4.75,
  PIER = 1.86
const steel = 0x385056,
  iron = 0x24373e,
  oxide = 0x864739
const ochre = 0xd79039,
  vermilion = 0xcf4e29,
  rubber = 0x1d252b
const tau = Math.PI * 2
const perimeter = [
  [-6.65, -3.31],
  [-6.11, -3.85],
  [5, -3.85],
  [5.85, -3],
  [5.85, 2.65],
  [4.9, 3.6],
  [-3.62, 3.6],
  [-5.2, 3.6],
  [-5.86, 3.6],
  [-6.65, 2.81]
]

// Local X follows the beam, local Z stays horizontal, even on the inclined stringers.
function beam(p, c, a, b, h, w) {
  const [x, y, z] = b.map((v, i) => v - a[i])
  const member = box(p, c, a[0] + x / 2, a[1] + y / 2, a[2] + z / 2, Math.hypot(x, y, z), h, w)
  member.rotation.set(0, -Math.atan2(z, x), Math.atan2(y, Math.hypot(x, z)), 'YXZ')
  return member
}

function substructure(p) {
  // Paired rows of salt-stained concrete piers carrying flanged steel girders.
  const xs = [-5.66, -2.16, 1.24, 4.99]
  const z0 = -2.86,
    z1 = 2.89
  for (const x of xs) {
    for (const z of [z0, z1]) {
      const s = group(p, x, 0, z)
      cylinder(s, 0x697373, 0, 1.11, 0, 0.37, 0.51, 3.68, 8)
      cylinder(s, 0x394e52, 0, 0.05, 0, 0.47, 0.52, 1.59, 8)
      cylinder(s, 0x526065, 0, 1.1, 0, 0.462, 0.468, 0.12, 8)
      box(s, 0x99998a, 0, 2.94, 0, 0.85, 0.25, 0.85)
      box(s, oxide, 0, 3.11, 0, 0.71, 0.11, 0.71)
      box(s, iron, 0, 3.56, 0, 0.39, 0.83, 0.39)
      box(s, steel, 0, 3.94, 0, 0.7, 0.1, 0.7)
      for (const sign of [-1, 1]) {
        const dz = z > 0 ? 0.28 : -0.28
        beam(s, steel, [0, 3.3, dz], [sign * 0.89, 4.12, dz], 0.14, 0.12)
      }
    }
    box(p, iron, x, 4.18, -0.12, 0.3, 0.38, 7.1)
    box(p, steel, x, 4.01, -0.12, 0.43, 0.07, 7.1)
    if (x === xs[0] || x === xs[3]) {
      const m = x + Math.sign(x) * 0.25
      for (const d of [-1, 1]) {
        beam(p, steel, [m, 0.79, d * 2.8], [m, 4.18, -d * 2.8], 0.21, 0.14)
      }
      rod(p, oxide, [m, 1.41, z0], [m, 1.41, z1], 0.09)
    }
  }
  for (const z of [z0, z1]) {
    box(p, steel, -0.4, 4.32, z, 12.25, 0.32, 0.51)
    for (let i = 1; i < xs.length; i++) {
      const a = xs[i - 1],
        b = xs[i],
        f = z + Math.sign(z) * 0.22
      beam(p, iron, [a, 1.28, f], [b, 4.14, f], 0.18, 0.15)
      beam(p, steel, [a, 4.14, f + 0.14], [b, 1.28, f + 0.14], 0.18, 0.15)
      box(p, steel, (a + b) / 2, 2.71, f + 0.07, 0.37, 0.34, 0.23)
    }
  }
  // Utility conduits visible under the outer edge.
  for (const y of [3.73, 3.88]) rod(p, y < 3.8 ? oxide : steel, [5.37, y, -3], [5.37, y, 3], 0.063)
  wire(
    p,
    iron,
    [
      [1.51, 4.25, 3.34],
      [2.38, 3.46, 3.34],
      [3.5, 3.29, 3.34],
      [4.87, 4.12, 3.34]
    ],
    0.047
  )
}

function floor(p) {
  const shape = new T.Shape(perimeter.map(([x, z]) => new T.Vector2(x, -z)))
  const plate = new T.ExtrudeGeometry(shape, { depth: 0.22, bevelEnabled: false })
  plate.rotateX(-Math.PI / 2).translate(0, TOP - 0.22, 0)
  mesh(p, 0x7e8882, plate)
  for (let i = 0; i < perimeter.length; i++) {
    const [a, b] = perimeter[i],
      [x, z] = perimeter[(i + 1) % perimeter.length]
    const rib = (color, y, h, w) => beam(p, color, [a, y, b], [x, y, z], h, w)
    rib(i % 4 === 1 ? 0x694c42 : steel, 4.44, 0.4, 0.19)
    rib(iron, 4.24, 0.075, 0.27)
    rib(0x939181, 4.71, 0.075, 0.25)
    if (i !== 6) rib(0x704737, 4.806, 0.12, 0.106)
  }
  for (const x of [-4.6, -3.0, -1.4, 0.2, 1.8, 3.4, 5.0]) {
    box(p, steel, x, TOP, 2.84, 0.025, 0.006, 1.18)
  }
  // Projecting gallery: the stair enters from the side, leaving a clear gate aft.
  box(p, 0x707973, -4.41, TOP - 0.13, 4.31, 1.58, 0.26, 1.42)
  box(p, oxide, -4.41, TOP - 0.21, 4.98, 1.58, 0.25, 0.13)
  for (const x of [-5.06, -3.76]) {
    box(p, iron, x, 4.39, 4.22, 0.18, 0.21, 1.62)
    beam(p, steel, [x, 3.08, 3.06], [x, 4.35, 4.92], 0.16, 0.15)
  }
}

function stair(p) {
  const start = -3.62,
    end = 0.66,
    n = 16
  const run = (end - start) / n,
    rise = (TOP - PIER) / n
  // Two hooded step lights on the inner posts throw a pool down the run.
  for (const [x, y] of [
    [-1.48, 3.996],
    [0.66, 2.551]
  ]) {
    box(p, iron, x, y + 0.044, 3.827, 0.319, 0.182, 0.21)
    box(p, steel, x, y + 0.143, 3.835, 0.356, 0.043, 0.236)
    box(p, { color: 0xffc887, emit: 1.27 }, x, y - 0.057, 3.861, 0.243, 0.068, 0.163)
    glow(p, 0xffb05e, x, y - 0.093, 3.947, 0.883)
  }
  for (const z of [3.76, 4.94]) {
    beam(p, steel, [start - 0.04, TOP - 0.12, z], [end + 0.04, PIER - 0.12, z], 0.22, 0.1)
    beam(p, iron, [start - 0.04, TOP - 0.21, z], [end + 0.04, PIER - 0.21, z], 0.05, 0.15)
  }
  for (let i = 0; i < n; i++) {
    const x = start + (i + 0.5) * run,
      y = TOP - (i + 1) * rise
    box(p, i % 3 ? 0x7d8581 : 0x657675, x, y - 0.041, 4.35, run + 0.012, 0.082, 1.29)
    box(p, i === 0 || i === n - 1 ? ochre : 0xb4ae8a, x + 0.112, y - 0.024, 4.35, 0.05, 0.052, 1.32)
  }
}

function railing(p) {
  const seen = new Set()
  function run(a, b, n, hand = ochre) {
    for (let j = 0; j <= n; j++) {
      const [x, y, z] = a.map((v, k) => v + ((b[k] - v) * j) / n)
      const id = [x, y, z].map((v) => v.toFixed(2)).join(',')
      if (seen.has(id)) continue
      seen.add(id)
      box(p, steel, x, y + 0.45, z, 0.069, 0.99, 0.069)
      box(p, iron, x, y + 0.075, z, 0.136, 0.18, 0.136)
    }
    const up = ([x, y, z], h) => [x, y + h, z]
    rod(p, hand, up(a, 0.95), up(b, 0.95), 0.044)
    rod(p, 0x667470, up(a, 0.47), up(b, 0.47), 0.027)
  }
  for (let i = 0; i < perimeter.length; i++) {
    if (i === 6) continue // gateway to the top landing
    const [x, z] = perimeter[i],
      [a, b] = perimeter[(i + 1) % perimeter.length]
    run([x, TOP, z], [a, TOP, b], Math.ceil(Math.hypot(a - x, b - z) / 1.84), i < 3 ? 0x99774e : ochre)
  }
  run([-5.2, TOP, 3.6], [-5.2, TOP, 4.97], 1)
  run([-5.2, TOP, 4.97], [-3.62, TOP, 4.97], 1)
  run([-3.62, TOP, 4.97], [0.66, PIER, 4.97], 4)
  run([-3.62, TOP, 3.6], [-3.62, TOP, 3.74], 1)
  run([-3.62, TOP, 3.74], [0.66, PIER, 3.74], 4, 0xad783c)
  run([0.66, PIER, 3.74], [2.77, PIER, 3.74], 2)
  run([2.77, PIER, 3.74], [2.77, PIER, 6.44], 2)
  run([0.66, PIER, 4.97], [0.66, PIER, 6.44], 1)
}

function tyre(p, x, z, angle) {
  const g = group(p, x, 1.12, z)
  g.rotation.y = angle
  mesh(g, rubber, new T.TorusGeometry(0.342, 0.118, 7, 16))
  mesh(g, 0x2d3232, new T.TorusGeometry(0.348, 0.026, 5, 16)).position.z = 0.101
  for (const d of [-1, 1]) {
    rod(g, 0x514f44, [d * 0.17, 0.31, 0.043], [d * 0.25, 0.73, -0.21], 0.037)
  }
}

function pier(p) {
  const xMid = 1.74
  for (const z of [4.09, 6.44, 9.03]) {
    for (const x of [0.89, 2.59]) {
      cylinder(p, iron, x, 0.13, z, 0.152, 0.192, 2.98, 9)
      cylinder(p, oxide, x, 1.23, z, 0.181, 0.181, 0.21, 9)
      cylinder(p, 0x526058, x, 0.68, z, 0.181, 0.188, 0.13, 9)
      if (z < 9) beam(p, steel, [x, 0.34, z], [x, 1.49, z + 2.32], 0.12, 0.13)
    }
    box(p, steel, xMid, 1.39, z, 2.37, 0.23, 0.22)
    beam(p, iron, [0.89, 0.17, z], [2.59, 1.47, z], 0.14, 0.12)
  }
  for (const x of [0.75, 2.73, 1.74]) box(p, steel, x, 1.59, 6.54, 0.18, 0.29, 5.72)
  const timber = [0x866d55, 0x997c5f, 0x907760, 0x735e4e, 0x8c7962, 0xa08d70, 0x756551]
  const length = (9.4 - 3.68) / 28
  for (let i = 0; i < 28; i++) {
    const width = 2.16 + 0.031 * Math.sin(i * 9.4)
    box(
      p,
      timber[(i * 5 + Math.floor(i / 3)) % 7],
      xMid,
      PIER - 0.065,
      3.68 + length * (i + 0.5),
      width,
      0.13,
      length - 0.012
    )
  }
  box(p, oxide, xMid, 1.62, 9.35, 2.18, 0.26, 0.13)
  for (const [x, z] of [
    [0.86, 8.86],
    [2.58, 7.15]
  ]) {
    box(p, iron, x, 1.89, z, 0.3, 0.07, 0.48)
    for (const dz of [-0.115, 0.115]) {
      cylinder(p, iron, x, 2.02, z + dz, 0.074, 0.101, 0.23, 8)
      cylinder(p, 0xad8a55, x, 2.14, z + dz, 0.109, 0.112, 0.055, 8)
    }
  }
  for (const z of [5.08, 7.89]) tyre(p, 2.965, z, Math.PI / 2)
  tyre(p, 1.24, 9.565, 0)
  tyre(p, 0.53, 7.22, -Math.PI / 2)
  // Tide ladder with continuous handles curling over the seaward edge.
  for (const x of [1.78, 2.24]) {
    wire(
      p,
      ochre,
      [
        [x, 1.85, 9.17],
        [x, 2.18, 9.18],
        [x, 2.25, 9.36],
        [x, 2.14, 9.57],
        [x, 1.83, 9.58],
        [x, 1.24, 9.58],
        [x, -0.62, 9.58]
      ],
      0.044
    )
  }
  for (let j = 0; j < 7; j++) rod(p, 0x988356, [1.78, 1.72 - j * 0.32, 9.58], [2.24, 1.72 - j * 0.32, 9.58], 0.029)
  for (let i = 0; i < 3; i++) {
    const coil = mesh(p, 0xada077, new T.TorusGeometry(0.18 + i * 0.045, 0.025, 5, 16))
    coil.rotation.x = Math.PI / 2
    coil.position.set(1.03, 1.89, 7.27)
  }
}

function ring(p, x, y, z, angle) {
  const g = group(p, x, y, z)
  g.rotation.y = angle
  mesh(g, vermilion, new T.TorusGeometry(0.335, 0.091, 7, 20))
  for (let i = 0; i < 4; i++) {
    mesh(g, 0xf6e9c9, new T.TorusGeometry(0.335, 0.096, 7, 3, 0.39)).rotation.z = ((i + 0.5) * tau) / 4 - 0.2
  }
  box(g, iron, 0, 0.32, -0.1, 0.16, 0.3, 0.08)
}

function lamp(p, x, y, z, base) {
  const g = group(p, x, y, z)
  const h = y - base
  cylinder(g, steel, 0, -h / 2, 0, 0.061, 0.091, h, 8)
  cylinder(g, iron, 0, 0.169, 0, 0.102, 0.205, 0.097, 8)
  cylinder(g, iron, 0, -0.148, 0, 0.17, 0.125, 0.08, 8)
  cylinder(g, { color: 0xffc061, emit: 1.7 }, 0, 0, 0, 0.119, 0.119, 0.258, 8)
  for (const sign of [-1, 1]) box(g, iron, 0.119 * sign, 0, 0, 0.021, 0.26, 0.034)
  glow(g, 0xffaf55, 0, 0, 0, 1.67)
}

function davit(p) {
  // Hoist slewed out over the water. A single steel line ends in an unloaded hook.
  const g = group(p, 5.12, TOP, 0.32)
  g.rotation.y = 0.206
  cylinder(g, iron, 0, 0.068, 0, 0.42, 0.45, 0.13)
  cylinder(g, oxide, 0, 0.57, 0, 0.21, 0.3, 0.91)
  cylinder(g, steel, 0, 1.06, 0, 0.32, 0.32, 0.18)
  box(g, oxide, -0.05, 1.39, 0, 0.52, 0.59, 0.52)
  rod(g, iron, [0, 1.43, -0.337], [0, 1.43, 0.337], 0.134, 10)
  const tip = [3.17, 2.84, 0]
  beam(g, 0xb95a30, [0, 1.44, 0], tip, 0.216, 0.212)
  beam(g, ochre, [2.78, 2.668, 0], tip, 0.221, 0.217)
  rod(g, iron, [0.36, 1.61, 0], [0.72, 2.47, 0], 0.058)
  rod(g, iron, [-0.22, 1.48, 0], [0.72, 2.47, 0], 0.055)
  rod(g, iron, [0.72, 2.47, 0], tip, 0.021)
  rod(g, iron, [3.17, 2.84, -0.154], [3.17, 2.84, 0.154], 0.151, 10)
  rod(g, iron, [3.29, 2.82, 0], [3.29, 0.97, 0], 0.024)
  box(g, ochre, 3.29, 0.91, 0, 0.161, 0.211, 0.141)
  wire(
    g,
    iron,
    [
      [3.29, 0.86, 0],
      [3.29, 0.75, 0],
      [3.38, 0.62, 0],
      [3.29, 0.53, 0],
      [3.17, 0.56, 0],
      [3.15, 0.66, 0]
    ],
    0.039
  )
}

export function deck(root) {
  const p = group(root)
  substructure(p)
  floor(p)
  stair(p)
  railing(p)
  pier(p)
  davit(p)
  ring(p, 3.19, 5.28, 3.73, 0)
  ring(p, -5.04, 5.28, -3.98, Math.PI)
  lamp(p, -4.92, 6.5, 4.75, TOP)
  lamp(p, 5.57, 6.31, 2.62, TOP)
  lamp(p, 2.57, 3.42, 9.11, PIER)
}
