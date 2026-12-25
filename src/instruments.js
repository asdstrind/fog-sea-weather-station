// All dimensions are metres. The scanner slews about +Y, with its boresight
// pointing along +Z before elevation. The rig and wind instruments share time.
import { T, group, box, rod, cylinder, ball, mesh, wire, glow } from './kit.js'

const tau = Math.PI * 2
const graphite = 0x263c46,
  steel = 0x526e74,
  zinc = 0x91a49d
const red = 0xc64427,
  ochre = 0xe57439,
  enamel = 0xeee4cc
const dynamic = (object) => {
  object.userData.dynamic = true
  return object
}
const polar = (r, a, z) => [r * Math.cos(a), r * Math.sin(a), z]

// Revolve an ordered [radius, z] profile around the optical axis. A sector
// has its own edge vertices so each reflector panel can catch a separate rim.
function turned(profile, cuts, start = 0, arc = tau) {
  const p = [],
    f = [],
    stride = cuts + 1
  profile.forEach(([r, z], j) => {
    for (let i = 0; i <= cuts; ++i) {
      p.push(...polar(r, start + (i * arc) / cuts, z))
      if (i === cuts || j === profile.length - 1) continue
      const a = j * stride + i,
        b = a + stride
      f.push(a, b, a + 1, b, b + 1, a + 1)
    }
  })
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setIndex(f)
  g.computeVertexNormals()
  return g
}

function reflector(pan) {
  const bowl = group(pan, 0, 2.2, 0.34)
  bowl.rotation.x = (-27 * Math.PI) / 180
  const focus = 2.08,
    sag = (r) => (r * r) / (4 * focus)
  const panels = 16,
    step = tau / panels
  const shell = [0.17, 0.38, 0.69, 1.02, 1.35, 1.64, 1.93, 2.18, 2.39]
  const whites = [0xebe9d8, 0xe4e3d3, 0xf1edd9, 0xe6e8dc, 0xd4dcd2]
  for (let i = 0; i < panels; i++) {
    const a = i * step,
      gap = 0.012
    mesh(
      bowl,
      whites[(i * 7 + (i >> 2)) % whites.length],
      turned(
        shell.map((r) => [r, sag(r)]),
        4,
        a + gap / 2,
        step - gap
      )
    )
    // Outer roll with a few conspicuous red lead-in marks on the lip.
    const trim = i % 8 === 3 || i % 8 === 4 ? red : 0xcbd3c9
    mesh(
      bowl,
      trim,
      turned(
        [
          [2.35, 0.65],
          [2.398, 0.746],
          [2.46, 0.75],
          [2.46, 0.614],
          [2.36, 0.552]
        ],
        4,
        a,
        step
      )
    )
  }

  // The backing sheet continues behind the seams. Two deep ring frames
  // and welded triangular ribs stay visible as the dish turns away.
  mesh(bowl, 0xacbbb7, turned(shell.map((r) => [r, sag(r) - 0.07]).reverse(), 64))
  mesh(
    bowl,
    0x778f91,
    turned(
      [
        [1.54, 0.226],
        [1.54, -0.04],
        [1.413, -0.065],
        [1.413, 0.18]
      ],
      48
    )
  )
  mesh(
    bowl,
    steel,
    turned(
      [
        [2.39, 0.64],
        [2.39, 0.5],
        [2.294, 0.48],
        [2.294, 0.57]
      ],
      48
    )
  )
  for (let i = 0; i < 12; i++) {
    const a = (i * tau) / 12,
      b = a + tau / 12
    const root = polar(0.38, a, -0.44),
      mid = polar(1.47, a, -0.035)
    const end = polar(2.36, a, 0.521)
    rod(bowl, zinc, root, mid, 0.068)
    rod(bowl, 0xdfdfcc, mid, end, 0.054)
    rod(bowl, steel, root, polar(1.47, b, -0.018), 0.036, 5)
    rod(bowl, zinc, mid, polar(1.51, a, 0.212), 0.051)
    if (i % 3 === 0) rod(bowl, red, polar(2.31, a, 0.5), end, 0.091)
  }
  function axial(c, z, rFront, rBack, length, sides = 16) {
    cylinder(bowl, c, 0, 0, z, rFront, rBack, length, sides).rotation.x = Math.PI / 2
  }
  axial(graphite, -0.319, 0.565, 0.436, 0.56)
  axial(zinc, -0.564, 0.455, 0.455, 0.125)
  axial(steel, -0.67, 0.363, 0.305, 0.144)
  axial(0x789092, -0.012, 0.26, 0.26, 0.093)
  axial(enamel, 0.046, 0.151, 0.205, 0.088)

  // Tripod ends on the feed housing. The horn mouth is at the focal plane.
  for (let i = 0; i < 3; i++) {
    const a = (i * tau) / 3 - Math.PI / 2,
      p = polar(2.205, a, sag(2.205))
    rod(bowl, steel, p, polar(2.205, a, p[2] + 0.105), 0.116, 8)
    rod(bowl, graphite, p, polar(0.146, a, focus + 0.15), 0.047)
    rod(bowl, zinc, polar(2.19, a, p[2] + 0.043), polar(1.93, a, p[2] + 0.25), 0.065)
  }
  axial(graphite, focus + 0.088, 0.139, 0.25, 0.176)
  axial(enamel, focus + 0.185, 0.19, 0.19, 0.073)
  axial(red, focus + 0.353, 0.151, 0.177, 0.276)
  axial(ochre, focus + 0.494, 0.109, 0.141, 0.052)
}

function scanner(root) {
  const base = group(root, 3.06, 13.55, -1.55)
  cylinder(base, graphite, 0, 0.085, 0, 1.04, 1.2, 0.17, 24)
  cylinder(base, zinc, 0, 0.217, 0, 0.841, 0.968, 0.128, 24)
  cylinder(base, graphite, 0, 0.321, 0, 0.768, 0.768, 0.108, 24)
  for (let i = 0; i < 14; i++) {
    const a = (i * tau) / 14
    cylinder(base, steel, 1.004 * Math.cos(a), 0.175, 1.004 * Math.sin(a), 0.048, 0.054, 0.09, 6)
  }
  const pan = dynamic(group(base))
  cylinder(pan, red, 0, 0.414, 0, 0.924, 0.924, 0.107, 24)
  cylinder(pan, 0xadb9b1, 0, 0.523, 0, 0.945, 0.945, 0.128, 24)
  box(pan, steel, 0, 0.687, -0.021, 1.62, 0.206, 0.866)
  for (const s of [-1, 1]) {
    const x = 0.658 * s
    box(pan, 0xd0d4c3, x, 1.345, -0.052, 0.25, 1.478, 0.379)
    rod(pan, zinc, [x, 0.65, -0.47], [x, 1.93, -0.065], 0.118, 5)
    rod(pan, zinc, [x, 0.65, 0.389], [x, 1.69, 0.035], 0.108, 5)
    rod(pan, graphite, [0.28 * s, 2.018, -0.016], [0.862 * s, 2.018, -0.016], 0.265, 16)
    rod(pan, red, [0.86 * s, 2.018, -0.016], [0.924 * s, 2.018, -0.016], 0.203, 12)
    rod(pan, zinc, [0.922 * s, 2.018, -0.016], [0.956 * s, 2.018, -0.016], 0.103, 10)
    wire(
      pan,
      graphite,
      [
        [0.29 * s, 1.94, -0.226],
        [0.403 * s, 1.74, -0.412],
        [0.363 * s, 1.32, -0.5],
        [0.238 * s, 0.896, -0.34]
      ],
      0.042
    )
  }
  box(pan, graphite, 0, 0.9, -0.23, 0.76, 0.429, 0.398)
  box(pan, 0xc7ccc1, 0, 0.9, -0.457, 0.64, 0.349, 0.082)
  for (const y of [0.845, 0.925, 1.005]) box(pan, steel, 0.067, y, -0.51, 0.38, 0.038, 0.032)
  reflector(pan)
  return pan
}

function lattice(root) {
  const frame = group(root, -5.78, 4.75, 0.57)
  const bays = 9,
    top = 8.8
  const corner = (i, j) => {
    const r = 0.47 - (0.292 * j) / bays
    return [(i & 2 ? 1 : -1) * r, (top * j) / bays, (i === 1 || i === 2 ? 1 : -1) * r]
  }
  for (let i = 0; i < 4; i++) {
    const [x, , z] = corner(i, 0),
      n = (i + 1) % 4
    box(frame, graphite, x, 0.062, z, 0.247, 0.124, 0.247)
    cylinder(frame, zinc, x, 0.17, z, 0.092, 0.115, 0.156, 8)
    for (let j = 0; j < bays; j++) {
      const c = (j >> 1) % 2 ? enamel : red
      const a = corner(i, j),
        b = corner(i, j + 1)
      const d = corner(n, j + 1),
        e = corner(n, j)
      rod(frame, c, a, b, 0.068 - j * 0.0026)
      rod(frame, c, b, d, 0.046 - j * 0.0012)
      if ((j + i) % 2 || j < 2) rod(frame, c, e, b, 0.032, 5)
      if (!((j + i) % 2) || j < 2) rod(frame, c, a, d, 0.032, 5)
    }
  }
  rod(frame, graphite, [0.18, 0, -0.19], [0.076, 8.8, -0.031], 0.036)
  rod(frame, steel, [-0.439, 1.29, 0.427], [0.439, 1.29, 0.427], 0.051)
  wire(
    frame,
    graphite,
    [
      [0.17, 0.31, -0.171],
      [0.151, 0.557, 0.177],
      [0.051, 0.694, 0.372],
      [0.051, 0.938, 0.372]
    ],
    0.039
  )
  box(frame, steel, -0.06, 1.29, 0.441, 0.501, 0.773, 0.249)
  box(frame, 0xc0cdc4, -0.06, 1.29, 0.567, 0.457, 0.689, 0.051)
  rod(frame, steel, [0.258, 6.25, -0.258], [0.258, 6.25, 0.258], 0.066)
  box(frame, graphite, 0.22, 6.25, -0.05, 0.188, 0.219, 0.191)
  for (const z of [-3.72, 2.43]) {
    const end = [-0.47, 0.127, z]
    box(frame, steel, end[0], 0.075, z, 0.203, 0.149, 0.289)
    rod(frame, graphite, [-0.269, 6.14, Math.sign(z) * 0.269], end, 0.032, 6)
    rod(frame, zinc, end, [-0.457, 0.464, z * 0.96], 0.039)
  }
  // White stacked radiation shield on the outside of a small cantilever.
  rod(frame, steel, [-0.32, 4.412, -0.322], [-0.32, 4.412, 0.322], 0.053)
  rod(frame, steel, [-0.32, 4.412, 0], [-1.127, 4.412, 0], 0.073)
  rod(frame, steel, [-0.36, 3.88, 0], [-0.976, 4.412, 0], 0.039)
  cylinder(frame, graphite, -1.035, 4.676, 0, 0.115, 0.115, 0.536, 8)
  for (let i = 0; i < 5; i++) {
    cylinder(frame, enamel, -1.035, 4.542 + i * 0.105, 0, 0.164, 0.222, 0.064)
  }
  box(frame, graphite, 0, 8.845, 0, 0.562, 0.149, 0.562)
  box(frame, steel, 0, 8.944, 0, 2.193, 0.102, 0.136)
  for (const s of [-1, 1]) rod(frame, zinc, [s * 0.192, 8.343, 0], [s * 0.884, 8.948, 0], 0.041)
  cylinder(frame, graphite, -0.986, 9.077, 0, 0.145, 0.113, 0.176, 8)
  ball(frame, { color: 0xff3720, emit: 1.7, pulse: 1 }, -0.986, 9.251, 0, 0.112, 0.162, 0.112)
  glow(frame, 0xff371a, -0.986, 9.275, 0, 1.83, 1)
  cylinder(frame, enamel, 0.996, 9.168, 0, 0.061, 0.086, 0.38, 8)
  cylinder(frame, graphite, 0.996, 9.796, 0, 0.014, 0.027, 1.055, 6)
  // Receiver pilot light on the shorter antenna. Dark when disconnected.
  cylinder(frame, graphite, 0.996, 9.51, 0, 0.136, 0.145, 0.172, 8)
  ball(frame, { color: 0x79ffe1, emit: 1.85, pulse: 4 }, 0.996, 9.66, 0, 0.115, 0.151, 0.115)
  glow(frame, 0x31fdd1, 0.996, 9.67, 0, 2.12, 4)
  return frame
}

function anemometer(frame) {
  cylinder(frame, zinc, 0, 9.271, 0, 0.081, 0.136, 0.657)
  cylinder(frame, red, 0, 9.658, 0, 0.089, 0.13, 0.246)
  const cups = dynamic(group(frame, 0, 9.937, 0))
  cylinder(cups, graphite, 0, 0, 0, 0.096, 0.078, 0.367, 8)
  for (let i = 0; i < 3; i++) {
    const arm = group(cups)
    arm.rotation.y = (i * tau) / 3
    rod(arm, graphite, [0.071, 0, 0], [0.47, 0, 0], 0.033, 5)
    const cup = mesh(arm, graphite, new T.SphereGeometry(0.158, 8, 5, Math.PI, Math.PI))
    cup.position.set(0.517, 0, 0)
    rod(arm, steel, [0.517, 0, -0.018], [0.517, 0, 0.004], 0.157, 10)
  }
  return cups
}

// Draw five fabric bands in one buffer. Neighbouring bands have separate
// colours but use the exact same positions and normals at each stitched edge.
function windSock(frame) {
  const pivot = dynamic(group(frame, -0.586, 8.03, 0))
  rod(frame, steel, [-0.192, 7.76, 0], [-0.624, 7.76, 0], 0.071)
  cylinder(frame, zinc, -0.586, 8.018, 0, 0.037, 0.063, 0.58, 6)
  const throat = group(pivot, -0.408, 0, 0)
  for (let i = 0; i < 3; i++) {
    const a = (tau * i) / 3
    rod(pivot, graphite, [0, 0, 0], [-0.408, 0.336 * Math.cos(a), 0.336 * Math.sin(a)], 0.021, 5)
  }
  const ring = mesh(throat, graphite, new T.TorusGeometry(0.331, 0.025, 5, 16))
  ring.rotation.y = Math.PI / 2

  const bands = 5,
    spans = 4,
    sides = 12,
    segments = bands * spans
  const geo = new T.BufferGeometry()
  const vertices = bands * (spans + 1) * sides
  const positions = new T.BufferAttribute(new Float32Array(vertices * 3), 3).setUsage(T.DynamicDrawUsage)
  const normals = new T.BufferAttribute(new Float32Array(vertices * 3), 3).setUsage(T.DynamicDrawUsage)
  const colors = new T.BufferAttribute(new Float32Array(vertices * 3), 3)
  const ids = []
  for (let band = 0; band < bands; ++band) {
    const base = band * (spans + 1) * sides
    for (let j = 0; j <= spans; j++) {
      for (let i = 0; i < sides; i++) {
        const k = base + j * sides + i,
          next = base + j * sides + ((i + 1) % sides)
        if (band % 2) colors.setXYZ(k, 1, 0.922, 0.781)
        else colors.setXYZ(k, 1, 0.272, 0.097)
        if (j < spans) ids.push(k, k + sides, next, next, k + sides, next + sides)
      }
    }
  }
  geo.setAttribute('position', positions)
  geo.setAttribute('normal', normals)
  geo.setAttribute('color', colors)
  geo.setIndex(ids)
  geo.boundingSphere = new T.Sphere(new T.Vector3(-1.03, 0, 0), 1.95)
  const cloth = dynamic(mesh(throat, { color: 0xffffff, kind: -0.25 }, geo))
  cloth.userData.deform = true
  const along = new T.Vector3(),
    up = new T.Vector3(),
    side = new T.Vector3()
  const centre = new T.Vector3(),
    normal = new T.Vector3()
  return ({ wind, travel }) => {
    pivot.rotation.y = 0.248 + 0.083 * Math.sin(travel * 0.92) + 0.036 * Math.sin(travel * 1.89)
    centre.set(0, 0, 0)
    for (let j = 0; j <= segments; j++) {
      // Preserve arc length while gusts propagate from the hoop to the tail.
      const u = j / segments,
        phase = travel * 6.8 - u * 6.1
      const bend = (-0.46 * u) / (wind * wind + 0.23) + 0.114 * u * Math.sin(phase)
      along.set(-1, bend, u * (0.19 * Math.cos(phase * 0.83) + 0.113 * Math.sin(phase * 1.56))).normalize()
      if (j > 0) centre.addScaledVector(along, 2.1 / segments)
      up.set(along.y, -along.x, 0).normalize()
      side.crossVectors(up, along)
      const r = 0.332 - 0.176 * u,
        start = (j + Math.min(bands - 1, Math.floor(j / spans))) * sides
      for (let i = 0; i < sides; i++) {
        const a = (tau * i) / sides
        normal.copy(up).multiplyScalar(Math.cos(a)).addScaledVector(side, Math.sin(a))
        const width = r * (1 + 0.105 * u * Math.sin(3 * a + phase * 1.2))
        positions.setXYZ(
          start + i,
          centre.x + width * normal.x,
          centre.y + width * normal.y,
          centre.z + width * normal.z
        )
        normal.addScaledVector(along, 0.084).normalize()
        normals.setXYZ(start + i, normal.x, normal.y, normal.z)
        if (j > 0 && j < segments && j % spans === 0) {
          positions.copyAt(start + i - sides, positions, start + i)
          normals.copyAt(start + i - sides, normals, start + i)
        }
      }
    }
    positions.needsUpdate = normals.needsUpdate = true
  }
}

export function instruments(root) {
  const radar = scanner(root),
    tower = lattice(root)
  const cups = anemometer(tower),
    sock = windSock(tower)
  sock({ wind: 1, travel: 0 })
  return (_time, weather) => {
    radar.rotation.y = weather.radar
    cups.rotation.y = weather.travel * 4.6
    sock(weather)
  }
}
