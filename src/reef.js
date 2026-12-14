import { T, v, random, tau, rgb, mesh } from './kit.js'

// The water looks up the very same cliffs that are rendered. Rasterise the
// highest rock triangle at each sample, then sweep a chamfer distance to shore.
const size = 512,
  span = 64,
  metre = size / span,
  centre = size / 2 - 0.5
function bathymetry(tris) {
  const heights = new Float32Array(size * size).fill(-2)
  for (let k = 0; k < tris.length; k += 9) {
    const ax = tris[k] * metre + centre,
      az = tris[k + 2] * metre + centre
    const bx = tris[k + 3] * metre + centre,
      bz = tris[k + 5] * metre + centre
    const cx = tris[k + 6] * metre + centre,
      cz = tris[k + 8] * metre + centre
    const det = (bx - ax) * (cz - az) - (cx - ax) * (bz - az)
    if (Math.abs(det) < 1e-6) continue
    const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx))),
      x1 = Math.min(size - 1, Math.max(ax, bx, cx))
    const z0 = Math.max(0, Math.ceil(Math.min(az, bz, cz))),
      z1 = Math.min(size - 1, Math.max(az, bz, cz))
    for (let j = z0; j <= z1; j++)
      for (let i = x0; i <= x1; i++) {
        const u = ((i - ax) * (cz - az) - (j - az) * (cx - ax)) / det
        const w = ((j - az) * (bx - ax) - (i - ax) * (bz - az)) / det
        if (u < 0 || w < 0 || u + w > 1) continue
        const l = j * size + i
        heights[l] = Math.max(heights[l], tris[k + 1] * (1 - u - w) + tris[k + 4] * u + tris[k + 7] * w)
      }
  }
  const a = new Float32Array(heights.length),
    b = new Float32Array(heights.length)
  heights.forEach((h, i) => {
    a[i] = h < 0 ? 1e5 : 0
    b[i] = h < 0 ? 0 : 1e5
  })
  for (const d of [a, b]) {
    for (const s of [1, -1]) {
      for (let j = 1; j < size - 1; j++)
        for (let k = 1; k < size - 1; k++) {
          const i = s > 0 ? j * size + k : d.length - 1 - j * size - k
          d[i] = Math.min(
            d[i],
            d[i - s] + 1,
            d[i - size * s] + 1,
            d[i - size * s - 1] + Math.SQRT2,
            d[i - size * s + 1] + Math.SQRT2
          )
        }
    }
  }
  const data = new Uint8Array(size * size * 4),
    edge = []
  const byte = (n) => Math.min(255, Math.max(0, Math.round(255 * n)))
  for (let i = 0; i < heights.length; i++) {
    const d = (a[i] - b[i]) / metre
    data[i * 4] = byte((d + 2) / 16)
    data[i * 4 + 1] = byte((heights[i] + 2) / 6)
    const dx = a[i + 2] - a[i - 2],
      dz = a[i + size * 2] - a[i - size * 2]
    const length = Math.max(0.01, Math.hypot(dx, dz))
    data[i * 4 + 2] = byte((dx / length) * 0.5 + 0.5)
    data[i * 4 + 3] = byte((dz / length) * 0.5 + 0.5)
    if (a[i] === 1)
      edge.push([((i % size) - centre) / metre, (Math.floor(i / size) - centre) / metre, dx / length, dz / length])
  }
  const map = new T.DataTexture(data, size, size, T.RGBAFormat)
  map.minFilter = map.magFilter = T.LinearFilter
  map.needsUpdate = true
  return { map, edge }
}

export function reef(root) {
  const rand = random(831)
  const positions = [],
    colors = []
  function face(a, b, c, col) {
    for (const p of [a, b, c]) {
      positions.push(p.x, p.y, p.z)
      colors.push(...col)
    }
  }
  // Slanted jointing, bevelled shoulders and a common dip to the bedding.
  // Offset each ring to keep the exposed edge angular and broken.
  function crag(x, z, rx, rz, top, angle = 0) {
    const n = 5 + Math.floor(rand() * 4),
      phase = rand() * tau
    const tilt = 0.19 + rand() * 0.24,
      lean = -0.16 + rand() * 0.29,
      dip = 0.12 + rand() * 0.27
    const a0 = Math.cos(angle),
      a1 = Math.sin(angle),
      layer = 0.12 + rand() * 0.28
    const value = 0.78 + rand() * 0.46
    const rings = [[], [], [], []]
    const cap = (x, y, z) => (Math.abs(x) < 4.78 && z > 3.45 ? Math.min(y, 1.18) : Math.min(3.44, y))
    const peak = v(x + tilt * top, cap(x, top, z), z + lean * top)
    for (let i = 0; i < n; i++) {
      const a = phase + ((i + rand() * 0.52) * tau) / n
      const u = rx * Math.cos(a) * (0.75 + rand() * 0.43),
        w = rz * Math.sin(a) * (0.78 + rand() * 0.39)
      const dx = u * a0 - w * a1,
        dz = u * a1 + w * a0
      const y = top + dx * dip + dz * 0.1 - (0.06 + rand() * 0.2) * rz
      const shoulder = 0.46 + rand() * 0.435
      const row = [
        [-1.76, 1.42],
        [y - (0.37 + rand() * 0.34) * (top + 1.15), 1.06],
        [y - layer * rx, 0.9],
        [y, shoulder]
      ]
      for (let j = 0; j < 4; j++) {
        let [h, s] = row[j]
        const px = x + dx * s + tilt * h,
          pz = z + dz * s + lean * h
        rings[j].push(v(px, cap(px, h, pz), pz))
      }
    }
    for (let i = 0; i < n; i++) {
      const b = (i + 1) % n
      const base = rgb(rand() < 0.23 ? 0x404851 : 0x394255).map((a) => a * value * (0.85 + 0.26 * rand()))
      for (let row = 0; row < 3; row++) {
        const l = rings[row],
          h = rings[row + 1]
        const stone = base.map((x) => x * (0.89 + row * 0.08))
        face(l[i], h[i], l[b], stone)
        face(
          l[b],
          h[i],
          h[b],
          stone.map((x) => x * (0.94 + rand() * 0.12))
        )
      }
      face(
        rings[3][i],
        peak,
        rings[3][b],
        base.map((x) => x * 1.2)
      )
    }
  }
  crag(-1, -0.7, 4.7, 3.4, 2.66)
  crag(2.2, -1.27, 3.99, 3.6, 2.55)
  crag(-3.98, 0.24, 2.25, 2.96, 2.65)
  for (let i = 0; i < 29; i++) {
    const a = i * 2.399
    crag(5.15 * Math.cos(a), 3.27 * Math.sin(a), 1.1 + rand(), 0.74 + rand() * 1.24, 1.13 + rand() * 1.87, -0.63)
  }
  // Reef is broken in three seams with separate, increasingly submerged tips.
  const seams = [
    [-6.82, 0.72, 2.45, 1.92, 2.54],
    [-7.72, 3.41, 2.74, 1.34, 2.19],
    [-9.85, 3.96, 1.94, 1.39, 1.46],
    [-11.86, 4.55, 1.28, 0.87, 0.82],
    [-6.21, 5.37, 1.89, 1.25, 1.58],
    [-7.36, 7.21, 1.28, 0.82, 0.65],
    [6.35, 0.6, 1.91, 1.45, 2.34],
    [5.83, 3.65, 1.66, 1.27, 1.8],
    [8.29, -2.23, 2.73, 1.45, 2.45],
    [10.04, -4.84, 1.78, 1.2, 1.64],
    [12.45, -5.37, 1.4, 1.04, 1.12],
    [14.48, -6.25, 0.8, 0.67, 0.4],
    [6.41, -6.1, 1.95, 1.26, 1.13],
    [-3.7, -4.61, 2.34, 1.42, 1.81],
    [-6.6, -5.55, 1.63, 1.29, 1.26],
    [-8.87, -5.76, 0.76, 0.66, 0.43],
    [-3.17, 6.89, 1.33, 1.04, 0.91],
    [-4.38, 8.18, 0.87, 1.04, 0.78],
    [5.78, 7.93, 1.55, 1.36, 1.23],
    [7.12, 8.56, 0.75, 0.71, 0.49],
    [10.89, 4.75, 0.91, 0.7, 0.52],
    [-16.18, 7.86, 1.08, 0.81, 0.8],
    [2.88, -10.75, 1.58, 1.21, 0.89],
    [5.34, -12.79, 1.12, 0.84, 0.57],
    [15.87, 17.74, 1.8, 1.26, 1.31],
    [17.37, 16.93, 1.24, 0.92, 1.05],
    [-9.67, 18.29, 1.7, 1.02, 1.09]
  ]
  for (const [x, z, rx, rz, h] of seams) {
    crag(x, z, rx, rz, h, -0.72)
    for (let i = 0; i < 7; i++) {
      const a = i * 2.396 + rand() * 0.4
      const k = 0.23 + rand() * 0.38
      crag(
        x + Math.cos(a) * rx * 1.25,
        z + Math.sin(a) * rz * 1.14,
        rx * k,
        rz * k,
        h * (0.19 + rand() * 0.68),
        -0.54 + rand() * 0.3
      )
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  mesh(root, { color: 0xffffff, kind: 1 }, geo)
  return bathymetry(positions)
}
