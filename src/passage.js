import { T, v, random, tau } from './kit.js'
import { porpoise } from './porpoise.js'
import { waveHeight } from './climate.js'
import { cloud } from './splats.js'

// The cue, two launches and two entries use one clock and the same positions
// for the wave shader, ballistic spray and the two articulated swimmers.
function sprayCurtain(u) {
  const drops = [],
    r = random(90413)
  for (let group = 1; group < 5; group++) {
    for (let i = 0; i < 238; i++) drops.push(group, r() * tau, r(), r())
  }
  const m = cloud(
    u,
    { drop: [4, drops] },
    /* glsl */ `
    vec4 hit=uWakes[int(drop.x)];
    float age=hit.z-.074*drop.w;
    float v0=(2.7+3.42*drop.z)*hit.w;
    float life=v0*.204;
    float f=sat(age/life);
    float y=age*(v0-4.905*age);
    vec2 radial=vec2(cos(drop.y),sin(drop.y));
    vec2 p=hit.xy+(.124+age*(.66+1.41*drop.w))*radial;
    p+=vec2(-.511,.183)*wind*f*f;
    pos=vec3(p.x,swell(hit.xy).x+y-.051,p.y);
    float scale=(.065+.156*sq(drop.w))*(1.-.56*f);
    ex=eyeX*scale;
    ey=eyeY*scale+.013*vec3(radial.x,v0-9.81*age,radial.y);
    float a=step(0.,age)*(1.-f*f)*(.627+.451*drop.w);
    tint=vec4(frothHue()*mix(vec3(.597,.855,.96),vec3(1.),drop.z),a);
  `,
    false,
    'uniform vec4 uWakes[5];\n'
  )
  m.renderOrder = 11
  return m
}

function clearance(map, point) {
  const { data, width } = map.image
  const i = Math.floor((point.x / 64 + 0.5) * width),
    j = Math.floor((point.z / 64 + 0.5) * width)
  if (i < 0 || i >= width || j < 0 || j >= width) return 14
  if (point.x > -0.18 && point.x < 4.57 && point.z > 4 && point.z < 11.11) return -1
  return (data[4 * (j * width + i)] * 16) / 255 - 2
}

function channel(camera, map, tap, sign) {
  // A tap on the horizon is brought into legible water. Search adjacent
  // corridors, measuring each against the actual bathymetry and pier.
  const right = v().setFromMatrixColumn(camera.matrixWorld, 0)
  const near = v(-right.z, 0, right.x)
  const project = tap.clone().project(camera)
  const xLimit = camera.aspect < 0.83 ? 0.54 : 0.794
  const ray = new T.Raycaster()
  ray.setFromCamera(
    { x: T.MathUtils.clamp(project.x, -xLimit, xLimit), y: T.MathUtils.clamp(project.y, -0.74, 0.331) },
    camera
  )
  if (ray.ray.direction.y >= -0.067) return null
  const sea = new T.Plane(v(0, 1, 0), 0)
  const target = ray.ray.intersectPlane(sea, v())
  const screen = (p) => v(p.x, 1.2, p.z).project(camera)
  let best = Infinity,
    choice
  const centre = v(),
    p = v()
  for (let i = 0; i < 186; i++) {
    const offset = i ? 1.12 * i ** 0.594 : 0,
      a = i * 2.399963
    if (offset > best + 1) break
    centre
      .copy(target)
      .addScaledVector(right, offset * Math.cos(a))
      .addScaledVector(near, offset * Math.sin(a))
    if (clearance(map, centre) < 1.66) continue
    const start = screen(centre)
    if (start.z > 1 || Math.abs(start.x) > 0.891 || start.y < -0.843 || start.y > 0.613) continue
    for (const slope of [0.16, -0.21, 0.44, -0.56, 0.87, -1.11]) {
      const direction = right
        .clone()
        .multiplyScalar(Math.cos(slope) * sign)
        .addScaledVector(near, Math.sin(slope))
      const side = v(-direction.z, 0, direction.x).multiplyScalar(sign)
      const cost = offset + Math.abs(slope) * 2
      if (cost > best) continue
      let free = true
      for (let j = 0; j < 2 && free; j++) {
        for (let k = -6.6; k <= 6.6; k += 0.6) {
          p.copy(centre)
            .addScaledVector(direction, k - j * 1.474)
            .addScaledVector(side, j * 2.18)
          if (clearance(map, p) < 1.24) {
            free = false
            break
          }
          if (Math.abs(k) < 4.2) {
            const vis = screen(p)
            if (Math.abs(vis.x) > 0.974 || vis.y < -0.99 || vis.y > 0.806) {
              free = false
              break
            }
          }
        }
      }
      if (free) {
        best = cost
        choice = { centre: centre.clone(), dir: direction, side }
      }
    }
  }
  return choice
}

export function passage({ u, camera, map, world, effects, material }) {
  const pair = [porpoise(), porpoise()]
  for (const { mesh } of pair) {
    mesh.material.dispose()
    mesh.material = material
    mesh.visible = false
    world.add(mesh)
  }
  pair[0].mesh.scale.setScalar(1.037)
  pair[1].mesh.scale.setScalar(0.891)
  const spray = sprayCurtain(u)
  effects.add(spray)
  const wakes = u.uWakes.value
  let since = -1e4,
    ping = -1e4,
    last = 0,
    tracks = []
  const makeWake = (index, p, start, size) => {
    wakes[index].set(p.x, p.z, -start, size)
  }
  function touch(pt, t, w) {
    const selected = channel(camera, map, pt, Math.sign(-pt.clone().project(camera).x) || 1)
    const pingSite = selected && pt.distanceTo(selected.centre) > 12 ? selected.centre : pt
    ping = t
    makeWake(0, pingSite, 0, 0.742)
    if (t - since < 2.8 || !selected) return
    since = t
    const { centre, dir, side } = selected
    tracks = pair.map(({ mesh, bend }, j) => {
      const duration = 1.49 - j * 0.112 - 0.16 * w.rain
      const span = duration * (5.02 + j * 0.26)
      const start = 0.32 + 0.511 * j
      const a = centre
        .clone()
        .addScaledVector(side, j * 2.18)
        .addScaledVector(dir, -0.5 * span - 1.474 * j)
      const b = a.clone().addScaledVector(dir, span)
      const lift = waveHeight(a, t + start, w.waves),
        sink = waveHeight(b, t + start + duration, w.waves)
      makeWake(1 + 2 * j, a, start - 0.093, 0.88 - 0.106 * j)
      makeWake(2 + 2 * j, b, start + duration - 0.116, 1.19 - 0.197 * j)
      mesh.rotation.order = 'YXZ'
      mesh.rotation.y = Math.atan2(-dir.z, dir.x)
      const toward = v(-dir.z, 0, dir.x).dot(camera.position.clone().sub(a)) >= 0 ? 1 : -1
      return { mesh, bend, start, duration, span, a, b, lift, sink, toward }
    })
  }

  function update(t) {
    let visible = 0
    const now = t - since
    wakes[0].z = t - ping
    const jumping = now >= 0 && now < 3.26
    for (let i = 0; i < tracks.length; i++) {
      const { mesh, bend, start, duration, span, a, b, lift, sink, toward } = tracks[i]
      const phase = (now - start) / duration
      wakes[1 + 2 * i].z = now - start + 0.093
      wakes[2 + 2 * i].z = now - start - duration + 0.116
      mesh.visible = jumping && phase > -0.26 && phase < 1.274
      if (!mesh.visible) continue
      // Interpolate the two known wave heights, then add the free-flight arc.
      const k = 4.905 * duration * duration
      const h = lift + (sink - lift) * phase + k * phase * (1 - phase)
      mesh.position.lerpVectors(a, b, phase)
      mesh.position.y = h
      mesh.rotation.z = Math.atan2(sink - lift + k * (1 - 2 * phase), span)
      mesh.rotation.x = toward * ((i ? 0.251 : -0.226) * Math.sin(Math.PI * phase) + 0.067 * Math.sin(phase * 6.42))
      bend(phase, phase * 12.85 + i * 1.62, mesh.rotation.x)
      visible++
    }
    spray.visible = now >= 0.19 && now < 4.04
    u.uActive.value = (now >= 0 && now < 6.31) || (t >= ping && t - ping < 3.27)
    last = visible
  }
  return {
    touch,
    update,
    info: () => ({
      visible: last,
      since,
      ping,
      wake: wakes.map((w) => w.toArray()),
      positions: pair.map(({ mesh }) => (mesh.visible ? mesh.position.toArray() : null))
    })
  }
}
