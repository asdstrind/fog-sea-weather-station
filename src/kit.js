import * as T from 'three'
export { T }

export const tau = Math.PI * 2
export const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
export const mix = (a, b, t) => a + (b - a) * t
export const rgb = (h) => [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255]
export function random(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
export function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  g.position.set(x, y, z)
  parent.add(g)
  return g
}

// Author with simple solids. At load time each rigid assembly becomes a single
// indexed surface. Materials carry pigment, emission, circuit, and surface type.
const placeholder = new T.MeshBasicMaterial()
const cube = new T.BoxGeometry()
const axis = v(0, 1, 0)
const solids = new Map()
function cached(key, make) {
  if (!solids.has(key)) solids.set(key, make())
  return solids.get(key)
}
export function mesh(parent, color, geometry) {
  if (!geometry.attributes.normal) geometry.computeVertexNormals()
  const m = new T.Mesh(geometry, placeholder)
  m.userData.paint = typeof color === 'number' ? { color } : color
  parent.add(m)
  return m
}
export function box(p, c, x, y, z, w, h, d) {
  const m = mesh(p, c, cube)
  m.position.set(x, y, z)
  m.scale.set(w, h, d)
  return m
}
export function cylinder(p, c, x, y, z, rt, rb, h, n = 12) {
  const r = Math.max(rt, rb)
  const geo = cached('c' + [rt / r, rb / r, n], () => new T.CylinderGeometry(rt / r, rb / r, 1, n))
  const m = mesh(p, c, geo)
  m.position.set(x, y, z)
  m.scale.set(r, h, r)
  return m
}
export function ball(p, c, x, y, z, rx, ry = rx, rz = rx, n = 8) {
  const geo = cached('s' + n, () => new T.SphereGeometry(1, n, Math.max(4, n >> 1)))
  const m = mesh(p, c, geo)
  m.position.set(x, y, z)
  m.scale.set(rx, ry, rz)
  return m
}
export function rod(p, c, a, b, r, n = 6) {
  const delta = v(...b).sub(v(...a)),
    h = delta.length()
  const mid = v(...a).lerp(v(...b), 0.5)
  const m = cylinder(p, c, mid.x, mid.y, mid.z, r, r, h, n)
  m.quaternion.setFromUnitVectors(axis, delta.normalize())
  return m
}
export function wire(p, c, points, r, n = 5) {
  const path = new T.CatmullRomCurve3(points.map((a) => v(...a)))
  return mesh(p, c, new T.TubeGeometry(path, Math.max(10, points.length * 3), r, n, false))
}
export function glow(p, color, x, y, z, size, pulse = 0) {
  const m = group(p, x, y, z)
  m.userData.lamp = { color, size, pulse }
  return m
}

function unpack(m, out, matrix) {
  const { position, normal, color } = m.geometry.attributes
  const { color: h, emit = 0, pulse = 0, kind = 0 } = m.userData.paint
  const dye = rgb(h),
    index = m.geometry.index?.array
  const offset = out.position.length / 3
  const dir = new T.Matrix3().getNormalMatrix(matrix)
  const temp = v()
  for (let i = 0; i < position.count; ++i) {
    temp.fromBufferAttribute(position, i).applyMatrix4(matrix)
    out.position.push(temp.x, temp.y, temp.z)
    temp.fromBufferAttribute(normal, i).applyNormalMatrix(dir)
    out.normal.push(temp.x, temp.y, temp.z)
    if (color) out.color.push(color.getX(i), color.getY(i), color.getZ(i))
    else out.color.push(...dye)
    out.finish.push(emit, pulse, kind)
  }
  if (index) for (let i = 0; i < index.length; i++) out.index.push(offset + index[i])
  else for (let i = 0; i < position.count; i++) out.index.push(offset + i)
}
const arrays = () => ({ position: [], normal: [], color: [], finish: [], index: [] })
export function bake(g, mat, lamps) {
  g.updateWorldMatrix(true, true)
  const inverse = g.matrixWorld.clone().invert()
  const out = arrays(),
    keep = []
  function visit(o) {
    if (o.userData.dynamic) {
      // Preserve animated pivots relative to the nearest animated ancestor.
      keep.push([o, inverse.clone().multiply(o.matrixWorld)])
    } else if (o.userData.lamp) {
      lamps.push({
        parent: g,
        at: v().setFromMatrixPosition(o.matrixWorld).applyMatrix4(inverse),
        ...o.userData.lamp
      })
    } else {
      if (o.isMesh) unpack(o, out, inverse.clone().multiply(o.matrixWorld))
      o.children.forEach(visit)
    }
  }
  if (g.isMesh) {
    const src = arrays()
    unpack(g, src, new T.Matrix4())
    for (const k of ['color', 'finish']) g.geometry.setAttribute(k, new T.Float32BufferAttribute(src[k], 3))
    g.material = mat
    if (g.userData.deform) g.frustumCulled = false
  }
  g.children.forEach(visit)
  g.clear()
  let merged
  if (out.index.length) {
    const geo = new T.BufferGeometry()
    for (const k of ['position', 'normal', 'color', 'finish'])
      geo.setAttribute(k, new T.Float32BufferAttribute(out[k], 3))
    geo.setIndex(out.index)
    merged = new T.Mesh(geo, mat)
    g.add(merged)
  }
  for (const [m, matrix] of keep) {
    // A fixed carrier retains any rotations/translations above the animated pivot.
    const carrier = group(g)
    matrix.multiply(m.matrix.clone().invert()).decompose(carrier.position, carrier.quaternion, carrier.scale)
    carrier.add(m)
    bake(m, mat, lamps)
  }
  return merged
}
