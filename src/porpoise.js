import { T, rgb, tau } from './kit.js'

// Local metres. X runs from flukes to rostrum, Y is up, Z spans the flukes.
// Each station gives X, crown, belly, half breadth, then two colour contours.
// The contours pinch together by the eye and follow the lip along the beak.
const sections = [
  [-1.387, 0.016, -0.017, 0.038, 0.007, -0.008],
  [-1.305, 0.067, -0.065, 0.077, 0.033, -0.012],
  [-1.223, 0.097, -0.102, 0.073, 0.035, -0.025],
  [-1.125, 0.113, -0.121, 0.065, 0.031, -0.046],
  [-0.965, 0.136, -0.145, 0.085, 0.025, -0.081],
  [-0.777, 0.178, -0.174, 0.127, 0.006, -0.106],
  [-0.56, 0.236, -0.209, 0.18, -0.014, -0.138],
  [-0.365, 0.299, -0.242, 0.232, -0.036, -0.176],
  [-0.21, 0.333, -0.274, 0.265, -0.018, -0.202],
  [0.0, 0.366, -0.306, 0.306, 0.066, -0.211],
  [0.225, 0.375, -0.334, 0.33, 0.143, -0.183],
  [0.419, 0.359, -0.335, 0.327, 0.16, -0.154],
  [0.585, 0.339, -0.311, 0.319, 0.125, -0.143],
  [0.715, 0.315, -0.288, 0.302, 0.09, -0.125],
  [0.828, 0.3, -0.26, 0.276, 0.039, -0.106],
  [0.939, 0.286, -0.232, 0.253, -0.019, -0.071],
  [1.029, 0.264, -0.211, 0.228, -0.054, -0.078],
  [1.11, 0.217, -0.188, 0.19, -0.073, -0.097],
  [1.176, 0.143, -0.16, 0.15, -0.082, -0.106],
  [1.219, 0.058, -0.138, 0.124, -0.088, -0.11],
  [1.251, 0.003, -0.129, 0.105, -0.089, -0.108],
  [1.288, -0.008, -0.124, 0.098, -0.087, -0.105],
  [1.406, -0.012, -0.109, 0.082, -0.069, -0.086],
  [1.49, -0.011, -0.093, 0.066, -0.055, -0.07],
  [1.527, -0.016, -0.084, 0.046, -0.049, -0.062],
  [1.546, -0.03, -0.064, 0.025, -0.045, -0.055]
]

// Hydrofoils run root to tip. Columns are span, leading edge, trailing edge,
// half thickness and (for paired fins) the height of the chord.
const dorsal = [
  [0.252, 0.166, -0.453, 0.089],
  [0.332, 0.112, -0.318, 0.079],
  [0.434, 0.035, -0.265, 0.054],
  [0.537, -0.054, -0.259, 0.042],
  [0.63, -0.15, -0.28, 0.029],
  [0.695, -0.258, -0.318, 0.018],
  [0.73, -0.343, -0.387, 0.009],
  [0.736, -0.385, -0.398, 0.003]
]
const fluke = [
  [0.0, -1.184, -1.405, 0.045, 0.0],
  [0.061, -1.145, -1.495, 0.049, 0.0],
  [0.164, -1.163, -1.478, 0.044, 0.0],
  [0.26, -1.208, -1.468, 0.035, 0.002],
  [0.355, -1.274, -1.47, 0.027, 0.014],
  [0.427, -1.362, -1.499, 0.019, 0.032],
  [0.475, -1.464, -1.533, 0.011, 0.053],
  [0.495, -1.531, -1.548, 0.003, 0.062]
]
const pectoral = [
  [0.194, 0.814, 0.524, 0.056, -0.112],
  [0.287, 0.756, 0.469, 0.055, -0.155],
  [0.378, 0.681, 0.405, 0.044, -0.188],
  [0.477, 0.582, 0.349, 0.032, -0.219],
  [0.561, 0.466, 0.298, 0.022, -0.254],
  [0.631, 0.347, 0.249, 0.013, -0.288],
  [0.681, 0.246, 0.203, 0.006, -0.325],
  [0.691, 0.207, 0.191, 0.003, -0.332]
]

const cape = 0x435f78,
  flank = 0xbdd9e0,
  pearl = 0xfff4d8,
  slate = 0x1b334b
const pivot = (x) => sections.findIndex((s) => s[0] === x)
const middle = pivot(0),
  skull = pivot(0.939),
  stock = pivot(-1.305),
  shoulder = pivot(0.715)

// Sample each colour boundary exactly to retain the thin stripes at close range.
const meridian = sections.map(([x, top, base, , a, b]) => {
  const lip = x >= 1.029
  const edge = Math.min(lip ? 0.003 : 0.009, 0.18 * (top - a), 0.3 * (a - b))
  return [
    [top, 0x6b8599],
    [top - (top - a) * 0.085, 0x617b92],
    [top - (top - a) * 0.305, cape],
    [top - (top - a) * 0.607, 0x2f4e68],
    [a + edge, x > 0.92 ? 0x344f67 : 0x213e59],
    [a, lip ? 0x1c3346 : 0x82a6ba],
    [a - (a - b) * 0.33, lip ? 0x112438 : flank],
    [b + edge, lip ? 0x122537 : 0xa6c5d3],
    [b, lip ? pearl : 0x6489a6],
    [b - (b - base) * 0.076, lip ? pearl : 0xb4cfd4],
    [b - (b - base) * 0.367, 0xecebd9],
    [b - (b - base) * 0.794, pearl],
    [base, pearl]
  ]
})

export function porpoise() {
  const rest = [],
    colors = [],
    ids = [],
    joints = [],
    paddles = []
  function point(x, y, z, color, joint, paddle = 0) {
    rest.push(x, y, z)
    colors.push(...rgb(color))
    joints.push(joint)
    paddles.push(paddle)
  }

  // Closed loft. Sections run counter-clockwise looking towards the start.
  function loft(rows, radial, emit) {
    const first = joints.length
    for (let i = 0; i < rows; i++) {
      for (let k = 0; k < radial; k++) {
        emit(i, k, (tau * k) / radial)
        if (i === 0) continue
        const a = first + (i - 1) * radial + k
        const b = first + (i - 1) * radial + ((k + 1) % radial)
        ids.push(a, b, a + radial, b, b + radial, a + radial)
      }
    }
    const last = first + (rows - 1) * radial
    for (let j = 1; j < radial - 1; j++) {
      ids.push(first, first + j + 1, first + j, last, last + j, last + j + 1)
    }
  }

  loft(sections.length, 24, (i, k) => {
    const [x, top, base, w] = sections[i]
    const [y, c] = meridian[i][Math.min(k, 24 - k)]
    const level = (2 * y - top - base) / (top - base)
    const z = (k > 12 ? -w : w) * Math.sqrt(Math.max(0, 1 - level * level))
    point(x, y, z, c, i)
  })

  // Round the leading edges and taper the trailing edges.
  function fin(profile, joint, side = 0, paddle = false) {
    loft(profile.length, 12, (i, k, a) => {
      const [span, front, back, thick, drop] = profile[i]
      const x = (front + back + (front - back) * Math.cos(a)) * 0.5
      const h = thick * (1 + 0.43 * Math.cos(a)) * Math.sin(a)
      const edge = k === 0 || k === 6
      if (!side) {
        point(x, span, -h, edge ? 0x688299 : i < 2 ? cape : slate, joint)
      } else {
        const top = paddle ? 0x294860 : cape
        const color = edge ? 0x7f9eb1 : side * h > 0 ? top : 0xb8d0d8
        point(x, drop + side * h, side * span, color, joint, paddle ? side : 0)
      }
    })
  }
  fin(dorsal, middle)
  for (const side of [-1, 1]) {
    fin(fluke, stock, side)
    fin(pectoral, shoulder, side, true)
  }

  // Eyelids, pupils, and blowhole share the skull's rigid forebody.
  function oval(x, y, z, rx, ry, rz, color) {
    loft(5, 8, (i, k, a) => {
      const b = (i - 2) * 0.71
      point(
        x + rx * Math.sin(b),
        y + ry * Math.cos(b) * Math.cos(a),
        z + rz * Math.cos(b) * Math.sin(a),
        color,
        skull
      )
    })
  }
  for (const s of [-1, 1]) {
    oval(0.979, -0.024, 0.234 * s, 0.066, 0.042, 0.019, 0x172c41)
    oval(0.987, -0.024, 0.248 * s, 0.029, 0.026, 0.012, 0x071522)
    oval(0.995, -0.015, 0.259 * s, 0.008, 0.008, 0.003, 0xe6fafb)
  }
  oval(0.842, 0.298, 0, 0.021, 0.007, 0.054, slate)

  const geometry = new T.BufferGeometry()
  const positions = new T.Float32BufferAttribute(rest, 3).setUsage(T.DynamicDrawUsage)
  geometry.setAttribute('position', positions)
  geometry.setAttribute(
    'normal',
    new T.BufferAttribute(new Float32Array(rest.length), 3).setUsage(T.DynamicDrawUsage)
  )
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  const finish = new Float32Array(rest.length)
  for (let i = 2; i < finish.length; i += 3) finish[i] = -3
  geometry.setAttribute('finish', new T.BufferAttribute(finish, 3))
  geometry.setIndex(ids)
  geometry.boundingSphere = new T.Sphere(new T.Vector3(), 1.8)
  const mesh = new T.Mesh(geometry, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }))

  const spine = sections.map(([x]) => ({
    x,
    px: 0,
    py: 0,
    angle: 0,
    c: 1,
    s: 0,
    aft: T.MathUtils.smoothstep(-x, 0.016, 1.326),
    neck: T.MathUtils.smoothstep(x, 0.025, 0.856)
  }))

  // Phase spans one leap. Stroke and roll are in radians. The propulsive beat
  // subsides near the apex, where both ends of the spine curve down.
  function bend(phase, stroke, roll = 0) {
    const t = T.MathUtils.clamp(phase, 0, 1)
    const arch = Math.sin(Math.PI * t)
    const beat = 1 - 0.78 * arch
    for (const j of spine) {
      j.angle = (0.085 + 0.636 * arch) * j.aft - (0.091 + 0.189 * arch + 0.102 * t) * j.neck
      j.angle += 0.389 * beat * j.aft * Math.sin(stroke + j.x * 1.84)
      if (j.x <= spine[stock].x) j.angle -= beat * 0.274 * Math.cos(stroke - 2.24)
      j.c = Math.cos(j.angle)
      j.s = Math.sin(j.angle)
    }

    // Integrate tangents away from the midpoint, conserving arc length.
    for (let sign = -1; sign <= 1; sign += 2) {
      for (let i = middle + sign; i >= 0 && i < spine.length; i += sign) {
        const j = spine[i],
          previous = spine[i - sign]
        const a = 0.5 * (j.angle + previous.angle),
          step = j.x - previous.x
        j.px = previous.px + step * Math.cos(a)
        j.py = previous.py + step * Math.sin(a)
      }
    }

    // The two pectoral fins open in flight and counter the body roll.
    const open = 0.072 - 0.221 * arch + 0.087 * Math.sin(stroke * 0.55)
    const left = -open - 0.54 * roll,
      right = open - 0.54 * roll
    const cl = Math.cos(left),
      sl = Math.sin(left),
      cr = Math.cos(right),
      sr = Math.sin(right)
    for (let i = 0; i < positions.count; i++) {
      const j = spine[joints[i]],
        x = rest[3 * i] - j.x
      let y = rest[3 * i + 1],
        z = rest[3 * i + 2]
      const side = paddles[i]
      if (side) {
        const c = side < 0 ? cl : cr,
          s = side < 0 ? sl : sr
        const dy = y + 0.134,
          dz = z - side * 0.233
        y = dy * c - dz * s - 0.134
        z = dz * c + dy * s + side * 0.233
      }
      positions.setXYZ(i, j.px + x * j.c - y * j.s, j.py + x * j.s + y * j.c, z)
    }
    positions.needsUpdate = true
    geometry.computeVertexNormals()
  }

  bend(0, 0)
  return { mesh, bend }
}
