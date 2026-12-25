import { T, random, tau } from './kit.js'

// One connected sheet bridges the roof seams. Each sample has a rest
// elevation embedded in the iron and a local snow depth. Lifting the sheet
// exposes first the drifts and finally a rolled edge along the leeward eave.
export function snowpack(material) {
  const start = [],
    depth = [],
    ids = []
  const rng = random(7335),
    smooth = T.MathUtils.smoothstep
  const vertex = (x, y, z, raise) => {
    start.push(x, y, z)
    depth.push(raise)
  }
  const nx = 78,
    nz = 62
  const grade = 1.62 / 2.225
  for (let k = 0; k <= nz; k++) {
    const z = 5.204 * (k / nz - 0.5),
      slope = Math.abs(z)
    for (let j = 0; j <= nx; j++) {
      const x = (j / nx - 0.5) * 6.502
      const edge = smooth(Math.abs(x), 3.04, 3.26)
      const eave = smooth(slope, 2.477, 2.593)
      const lip = smooth(slope, 1.886, 2.433)
      const warmth = 1 - smooth(Math.hypot(x + 1.554, z + 0.39), 0.323, 1.037)
      const gust =
        0.043 * Math.sin(x * 2.45 + z * 1.41) +
        0.035 * Math.sin(1.63 * x - z * 4.09) +
        0.016 * Math.sin(6.571 * x + z * 6.29)
      const slopeY = 8.171 + 0.087 * Math.sqrt(1 + grade ** 2) + grade * (1.278 - slope)
      const ice =
        0.186 +
        0.071 * lip +
        0.078 * smooth(-x, 1.01, 2.91) +
        0.039 * (z / 2) -
        0.178 * warmth +
        gust +
        (0.032 * rng() - 0.019)
      vertex(x - 2, slopeY - 0.057, z - 0.075, Math.max(0, ice * (1 - edge) * (1 - eave)))
      if (j < nx && k < nz) {
        const a = k * (nx + 1) + j,
          b = a + nx + 1
        ids.push(a, b, a + 1, a + 1, b, b + 1)
      }
    }
  }
  // Fine pendant drops under the two cold gutters, with a few clustered
  // longer icicles. Their tips recede into the flashing during thaw.
  for (const sign of [-1, 1]) {
    for (let j = 0; j < 43; j++) {
      const x = -5.18 + 6.356 * rng(),
        z = -0.075 + 2.544 * sign
      const droop = 0.082 + 0.326 * rng() ** 2 + 0.146 * smooth(-x, 3.6, 5)
      const radius = 0.017 + 0.021 * rng() + 0.021 * droop
      const at = depth.length
      vertex(x, 7.205, z + sign * 0.026, -droop)
      for (let i = 0; i < 5; i++) {
        const a = (tau * i) / 5
        vertex(x + radius * Math.cos(a), 7.232, z + radius * Math.sin(a), 0.035)
        ids.push(at, at + i + 1, at + 1 + ((i + 1) % 5))
      }
    }
  }
  const geo = new T.BufferGeometry()
  const pos = new T.Float32BufferAttribute(start, 3).setUsage(T.DynamicDrawUsage)
  const finish = new T.Float32BufferAttribute(new Float32Array(start.length), 3)
  for (let i = 0; i < pos.count; i++) finish.setZ(i, 2)
  geo.setIndex(ids)
  geo.setAttribute('position', pos)
  geo.setAttribute('finish', finish)
  geo.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(start.length).fill(1), 3))
  const mesh = new T.Mesh(geo, material)
  mesh.frustumCulled = false
  let previous = -1
  const update = (amount) => {
    mesh.visible = amount > 0.085
    if (!mesh.visible || Math.abs(previous - amount) < 0.00061) return
    for (let i = 0; i < pos.count; i++) {
      const s = depth[i] < 0 ? smooth(amount, 0.363, 1) : smooth(amount, 0.018, 0.986)
      pos.setY(i, start[3 * i + 1] + s * depth[i])
    }
    pos.needsUpdate = true
    geo.computeVertexNormals()
    previous = amount
  }
  return { mesh, update }
}
