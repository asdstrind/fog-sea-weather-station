import { T, random, v, rgb } from './kit.js'
import { common, surf } from './climate.js'

// Project the two axes of each anisotropic kernel through the camera. Depth
// remains that of the tilted quad. We blend onto a solid z-buffered core, so
// the sampling rate can fall well below one splat per output pixel.
export function cloud(u, attributes, body, additive = false, params = '') {
  const quad = new T.PlaneGeometry(2, 2),
    geo = new T.InstancedBufferGeometry()
  geo.setIndex(quad.index)
  geo.setAttribute('position', quad.attributes.position)
  let declaration = ''
  for (const [key, [n, data]] of Object.entries(attributes)) {
    geo.setAttribute(key, new T.InstancedBufferAttribute(new Float32Array(data), n))
    geo.instanceCount = data.length / n
    declaration += 'attribute vec' + n + ' ' + key + ';\n'
  }
  const mat = new T.ShaderMaterial({
    uniforms: u,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: additive ? T.AdditiveBlending : T.NormalBlending,
    vertexShader:
      common +
      surf +
      declaration +
      params +
      /* glsl */ `
      varying vec2 s;
      varying vec4 tint;
      void main(){
        s=position.xy;
        vec3 eyeX=vec3(viewMatrix[0].x,viewMatrix[1].x,viewMatrix[2].x);
        vec3 eyeY=vec3(viewMatrix[0].y,viewMatrix[1].y,viewMatrix[2].y);
        vec3 pos,ex,ey;
        float bias=0.;
        {${body}}
        if(tint.a<.008){gl_Position=vec4(2.,2.,2.,1.);return;}
        vec4 q=viewMatrix*vec4(pos+s.x*ex+s.y*ey,1.);
        q.z+=bias;
        gl_Position=projectionMatrix*q;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uDepth;
      uniform vec2 uSize;
      varying vec2 s;
      varying vec4 tint;
      void main(){
        ${additive ? '' : 'if(gl_FragCoord.z>texture2D(uDepth,gl_FragCoord.xy/uSize).r)discard;'}
        float g=exp2(-4.5*dot(s,s));
        float alpha=${additive ? 'g' : '(floor(g*7.+.5)/7.)'}*tint.a;
        gl_FragColor=vec4(tint.rgb,alpha);
      }
    `
  })
  mat.forceSinglePass = true
  const m = new T.Mesh(geo, mat)
  m.frustumCulled = false
  return m
}

export function patina(u, geo) {
  const { position, normal, color, finish } = geo.attributes
  const ids = geo.index.array,
    rand = random(4979)
  const points = [],
    axisA = [],
    axisB = [],
    tones = []
  const a = v(),
    b = v(),
    c = v(),
    normalV = v(),
    U = v(),
    V = v(),
    D = v(),
    p = v()
  for (let i = 0; i < ids.length; i += 3) {
    const j = ids[i]
    if (finish.getX(j) > 0.01) continue
    a.fromBufferAttribute(position, j)
    b.fromBufferAttribute(position, ids[i + 1]).sub(a)
    c.fromBufferAttribute(position, ids[i + 2]).sub(a)
    normalV.crossVectors(b, c)
    const rock = finish.getZ(j) > 0.5
    const count = Math.floor(normalV.length() * (rock ? 5.1 : 6.4) + rand())
    normalV.fromBufferAttribute(normal, j).normalize()
    if (!rock && normalV.y < -0.3) continue
    D.fromBufferAttribute(color, j)
    for (let t = 0; t < count; t++) {
      let x = rand(),
        z = rand()
      if (x + z > 1) {
        x = 1 - x
        z = 1 - z
      }
      p.copy(a).addScaledVector(b, x).addScaledVector(c, z)
      if (p.y < -0.25) continue
      const scale = (0.39 + 0.77 * rand()) * (rock ? 0.291 : 0.201)
      U.set(1, 0.16 + 0.33 * rand(), rand() * 0.8 - 0.4)
      if (Math.abs(normalV.x) > 0.79) U.set(0.1, 0.32, 1)
      V.crossVectors(normalV, U).normalize()
      U.crossVectors(V, normalV).normalize()
      p.addScaledVector(normalV, 0.012)
      const value = (rand() < 0.42 ? 0.115 : 1.25 + rand() * 0.43) * (0.715 + 0.34 * normalV.y)
      points.push(p.x, p.y, p.z)
      axisA.push(U.x * scale, U.y * scale, U.z * scale)
      V.multiplyScalar(scale * (0.32 + 0.69 * rand()))
      axisB.push(V.x, V.y, V.z)
      tones.push(
        0.022 + D.x * value,
        0.059 + D.y * value,
        0.097 + D.z * value,
        (0.207 + 0.33 * rand()) * (rock ? 1 : 0.78)
      )
    }
  }
  return cloud(
    u,
    { base: [3, points], uAxis: [3, axisA], vAxis: [3, axisB], pigment: [4, tones] },
    /* glsl */ `
    // A splat is an ellipsoid with a short axis normal to the chipped face.
    // Project the 3D covariance with the perspective Jacobian J. Cholesky
    // factors of J*Sigma*J^T give screen axes without a per-point eigensolve.
    pos=base;
    vec3 n=normalize(cross(uAxis,vAxis));
    vec3 ray=base-cameraPosition;
    vec3 eyeZ=cross(eyeX,eyeY);
    float range=max(.1,-dot(ray,eyeZ));
    mat3 axes=mat3(uAxis,vAxis,n*length(uAxis)*.214);
    vec3 jx=(eyeX+eyeZ*dot(ray,eyeX)/range)*axes;
    vec3 jy=(eyeY+eyeZ*dot(ray,eyeY)/range)*axes;
    vec3 jz=eyeZ*axes;
    float ax=max(.001,length(jx));
    float ay=dot(jx,jy)/ax;
    float by=sqrt(max(.000001,dot(jy,jy)-ay*ay));
    float az=dot(jx,jz)/ax;
    float bz=(dot(jy,jz)-ay*az)/by;
    ex=eyeX*ax+eyeY*ay+eyeZ*az;
    ey=eyeY*by+eyeZ*bz;
    tint=pigment; bias=.021;
    tint.rgb*=skyFill()*(.825+.194*max(.0,dot(n,sun))-.092*squall);
    tint.a*=1.-.89*mantle*sat(n.y);
    tint.rgb+=honey*beamHit(pos)*.35;
    tint.a*=smoothstep(-.18,.12,dot(n,-normalize(ray)));
  `
  )
}

export function spray(u, edges) {
  const data = [],
    code = [],
    rand = random(53518)
  for (let i = 0; i < 5700; i++) {
    const source = edges[Math.floor(rand() * edges.length)]
    data.push(...source)
    code.push(rand(), rand(), rand(), rand())
  }
  return cloud(
    u,
    { source: [4, data], code: [4, code] },
    /* glsl */ `
    vec2 p=source.xy;
    vec3 sw=swell(p);
    float wavelet=.5+.5*sin(1.91*uTime+dot(p,vec2(.7,.33)));
    float impact=smoothstep(-.235,.798,sw.x+.32*wavelet);
    float age=fract(uTime*(.72+code.z*.61)+code.x);
    float impulse=(.36+impact)*(.51+code.y*.5)*(.78+.23*source.z)*(.94+.47*rainfall);
    vec2 drift=(source.zw*(.15+.86*code.w)+vec2(-.59,.15)*wind)*age*impulse;
    p+=drift;
    float y=sw.x-.142+age*(1.-age)*5.4*impulse*code.z;
    pos=vec3(p.x,y,p.y);
    float mist=step(.84,code.z);
    float radius=(.044+code.y*.126)*(1.+mist*1.5*age);
    ex=eyeX*radius;
    ey=eyeY*radius*(.64+.61*code.x);
    tint=vec4(frothHue()*mix(vec3(.59,.863,.87),vec3(1.,1.,.96),code.w)+vec3(.01,.251,.23)*(1.-daylight)*impact,
              (1.-age*age)*(.35+impact*.81)*(1.-mist*.58));
  `
  )
}

export function spindrift(u) {
  const data = [],
    rand = random(606)
  for (let i = 0; i < 18700; i++) {
    data.push((rand() - 0.5) * 83, (rand() - 0.5) * 83, rand(), rand())
  }
  return cloud(
    u,
    { key: [4, data] },
    /* glsl */ `
    vec2 p=mod(key.xy+vec2(-.61,.18)*travel+41.5,83.)-41.5;
    vec3 sw=swell(p);
    float land=coast(p).x*16.-2.;
    float clump=n2(p*.63+vec2(.43,-.17)*travel);
    float strength=smoothstep(.375,.93,sw.x+key.z*.29)+.92*exp(-abs(land)*.56);
    strength+=.53*smoothstep(.47,.85,clump);
    float len=.105+.536*key.z;
    pos=vec3(p.x,sw.x+.028,p.y);
    ex=vec3(-1.,dot(sw.yz,vec2(-1.,.43)),.43)*len;
    ey=vec3(.43,sw.z,1.)*(.088+.134*key.w);
    tint=vec4(frothHue()*mix(vec3(.293,.633,.694),vec3(.788,.97,.98),sat(strength)),sat(strength)*(.3+.62*key.w));
  `
  )
}

// Wind drives ragged, low ribbons of condensed water. Several scales share
// a seed and altitude, so small kernels peel off the moving body of a bank.
export function haze(u) {
  const data = [],
    jitter = [],
    rand = random(4814)
  for (let i = 0; i < 176; i++) {
    const x = (rand() - 0.5) * 94,
      z = (rand() - 0.5) * 94,
      h = 0.71 + rand() ** 1.8 * 8.8,
      s = 0.62 + rand() * 0.65
    for (let j = 0; j < 46; j++) {
      data.push(x, h, z, s)
      jitter.push(rand() + rand() - 1, rand() + rand() - 1, rand() - 0.5, rand())
    }
  }
  return cloud(
    u,
    { core: [4, data], dust: [4, jitter] },
    /* glsl */ `
    vec3 q=core.xyz+vec3(-.749,0.,.193)*travel;
    q.xz=mod(q.xz+47.,94.)-47.;
    float tail=dust.x*core.w;
    q+=vec3(tail*7.74,dust.y*1.14,-tail*1.864+dust.z*3.3);
    float f=n3(q*vec3(.23,.354,.34)+vec3(.13,.087,0.)*travel);
    q.y+=1.13*(f-.5)+.44*sin(q.z*.37+travel*.146);
    q.x-=1.51*dust.y*f;
    float a=smoothstep(.28,.775,f)*smoothstep(.0,1.16,q.y);
    a*=(1.-smoothstep(36.,46.,max(abs(q.x),abs(q.z))))*(.22+.78*smoothstep(6.,19.,length(q.xz)));
    float wide=.43+sq(dust.w)*4.26;
    pos=q;
    ex=vec3(-1.,.013,.25)*wide;
    ey=eyeY*(.11+.216*wide);
    float lit=beamHit(q);
    vec3 shade=mix(vec3(.427,.622,.704),vec3(.816,.9,.917),f);
    shade*=skyFill()*(.839+.134*golden);
    tint=vec4(shade+honey*lit,a*(.109+.15*(1.-dust.w))*(.035+2.16*seaMist+.33*rainfall+lit));
  `
  )
}

// Sea salt catches light in the air between the observer and the beam.
export function sprayAir(u) {
  const data = [],
    rand = random(138)
  for (let i = 0; i < 6100; i++) data.push(rand(), rand(), rand(), rand())
  return cloud(
    u,
    { grain: [4, data] },
    /* glsl */ `
    vec3 q=mod(grain.xyz*vec3(65.,24.,65.)+vec3(-1.16*travel,-.335*uTime,.286*travel),
              vec3(65.,24.,65.))-vec3(32.5,0.,32.5);
    q.y+=.37*sin(q.x*1.3+q.z*.771+travel);
    float d=length(cameraPosition-q);
    float lit=beamHit(q);
    float salt=.141+.362*seaMist;
    float w=pow(fract(grain.w*7.24),2.);
    float radius=.023+.059*w;
    float rim=smoothstep(0.,.91,q.y)*(1.-smoothstep(21.,24.,q.y));
    float a=rim*smoothstep(5.5,18.,d)*(.116+.36*w);
    a*=(salt+2.42*lit)*(.58+.42*wind);
    pos=q;
    ex=eyeX*radius;
    ey=eyeY*radius;
    tint=vec4(vec3(.717,.868,.951)*skyFill()+honey*lit,sat(a));
  `
  )
}

// Wind is integrated, gravity independent. Flakes tumble independently
// and their near-camera layer wraps in space as the eye travels.
export function precipitation(u, snow) {
  const data = [],
    rand = random(snow ? 1889 : 8892)
  for (let i = 0; i < (snow ? 23520 : 31920); i++) data.push(rand(), rand(), rand(), rand())
  const m = cloud(
    u,
    { seed: [4, data] },
    /* glsl */ `
    const bool ice=${snow ? 'true' : 'false'};
    vec3 centre=cameraPosition*.465;
    vec3 extent=vec3(86.,39.,86.);
    float mass=fract(seed.w*16.253);
    float size=sq(seed.w);
    float rate=ice?1.13+mass:.81+mass*.44;
    vec3 flow=(ice?vec3(-1.41*travel,-.863*uTime,.354*travel)
               :vec3(-4.58*travel,-14.141*uTime,1.17*travel))*rate;
    vec3 q=mod(seed.xyz*extent+flow-centre,extent)-extent*.5;
    float border=1.-smoothstep(.422,.5,max(max(abs(q.x)/extent.x,abs(q.z)/extent.z),abs(q.y)/extent.y));
    q+=centre;
    float phase=seed.z*49.+uTime*(1.614+1.36*mass);
    float tumble=sin(phase+q.x*.184+q.z*.061);
    if(ice){
      q+=vec3(.28*tumble,.122*cos(phase*1.3),.269*cos(phase*.863));
      q.x+=.65*sin(.71*q.y+.11*q.z+travel*.74);
    }
    float d=length(cameraPosition-q);
    float home=max(.01,ceiling(q.xz));
    float a=border*smoothstep(1.7,7.6,d)*smoothstep(.0,.28,q.y-home);
    float lit=beamHit(q);
    float wet=ice?snowfall:rainfall;
    float scale=clamp(d*.016,.31,1.18);
    float radius=(ice?.057+.098*size:.03+.026*size)*(.49+.51*scale);
    a*=smoothstep(0.,.164,wet-.84*fract(seed.w*83.927));
    a*=(ice?.59+.54*size:.227+.371*size)*(.64+.36*scale);
    pos=q;
    vec3 axis=vec3(4.58*wind,14.141,-1.17*wind)*(.018+.019*size);
    ex=eyeX*radius;
    ey=ice?(eyeY*(.62+.51*abs(tumble))+.26*tumble*eyeX)*radius : axis;
    vec3 blue=mix(vec3(.45,.57,.789),vec3(.877,.967,1.),daylight);
    vec3 light=ice?vec3(.985,.99,1.)*(.41+.567*skyFill()):blue;
    light+=lit*vec3(1.,.775,.434)+vec3(.277,.358,.462)*flash;
    tint=vec4(light,sat(a*(.89+lit*.81)));
  `
  )
  m.renderOrder = snow ? 41 : 40
  return m
}

export function halos(u, lamps) {
  const size = [],
    colors = [],
    p = v()
  for (const l of lamps) {
    size.push(l.size, l.pulse)
    colors.push(...rgb(l.color))
  }
  const mesh = cloud(
    u,
    { origin: [3, new Float32Array(lamps.length * 3)], spec: [2, size], hue: [3, colors] },
    /* glsl */ `
    pos=origin;
    ex=eyeX*spec.x*.62;
    ey=eyeY*spec.x*.62;
    bias=.092;
    vec3 light=spec.y>3.5 && uRadio<0.?vec3(1.,.23,.05):hue;
    tint=vec4(light,((spec.y>1.5 && spec.y<2.5)?.245:.564)*circuit(spec.y));
  `,
    true
  )
  const attribute = mesh.geometry.attributes.origin
  const update = () => {
    lamps.forEach((l, i) => {
      p.copy(l.at).applyMatrix4(l.parent.matrixWorld)
      attribute.setXYZ(i, p.x, p.y, p.z)
    })
    attribute.needsUpdate = true
  }
  return { mesh, update }
}
