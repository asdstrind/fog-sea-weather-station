import { random } from './kit.js'
import { cloud } from './splats.js'

function kernels(count, seed) {
  const r = random(seed),
    data = []
  for (let i = 0; i < count; i++) data.push(r(), r(), r(), r())
  return { grain: [4, data] }
}

// Vapour at the two flues is tied to the same wind integral as the sock.
// The hot, narrow column first rises, then cools and entrains the marine air.
export function exhaust(u) {
  const mesh = cloud(
    u,
    kernels(344, 8416),
    /* glsl */ `
    float second=step(.731,grain.y);
    float age=fract(grain.x+.264*travel);
    float speed=1.-exp2(-5.43*age);
    float drift=age*speed;
    vec3 p=vec3(-3.78+.57*second,10.346-.483*second,-.465);
    float spread=.15+age*1.07;
    vec3 q=p+vec3(-4.73*drift,1.71*speed/(.485+.661*wind)+.707*age,1.254*drift);
    float puff=.38+.62*n2(vec2((travel-3.788*age)*1.31,second*7.34));
    q+=spread*vec3(.904*(grain.z-.5),.858*(fract(grain.w*45.217)-.5),grain.w-.5);
    q.y+=age*.296*sin(travel*2.41+q.x*2.54+second);
    float cool=1.-smoothstep(-4.,18.,uTemperature);
    float radius=(.204+.93*age)*(.55+.52*grain.w);
    pos=q;
    ex=vec3(-1.,.21-.64*(1.-speed),.242)*radius;
    ey=eyeY*radius*(.51+.333*grain.z);
    float opacity=.334*puff*(1.-age)*smoothstep(0.,.048,age);
    opacity*=(.197+.91*cool)*(.71+.29*windowsOn);
    vec3 colour=mix(vec3(.784,.849,.903),vec3(.966,.971,.987),puff)*skyFill();
    tint=vec4(colour+vec3(.111,.077,.034)*windowsOn*(1.-speed),opacity);
  `
  )
  mesh.renderOrder = 8
  return mesh
}

// Rain drains at the seams in the standing-seam roof. The eaves and the
// exterior walk are separated by 2.47 m. Drops detach, fall, and break at
// the deck. Residual water runs off for a while after the front has gone.
export function gutters(u) {
  const mesh = cloud(
    u,
    kernels(864, 41528),
    /* glsl */ `
    float side=sign(grain.x-.5);
    float gutter=floor(grain.z*23.)-11.;
    float phase=fract(uTime*(.795+.147*grain.w)+grain.y);
    float age=min(.708,phase);
    float hit=max(0.,phase-.708);
    vec3 p=vec3(-2.+.284*gutter,7.21,-.075+2.554*side);
    float current=fract(31.89*grain.w);
    p.x+=.058*(grain.y-.5)-.415*age*age*wind;
    p.z+=side*.055+age*.184*(grain.w+.32*wind);
    p.y-=4.905*age*age;
    p.y+=hit*(1.32-4.905*hit)*(.28+current*1.346);
    p.xz+=vec2(grain.y-.65,current-.5)*hit*2.;
    float feed=sat(rainfall+.179*surfaceWater);
    float a=1.-smoothstep(0.,.249,hit);
    a*=smoothstep(.0,.27,feed-.733*fract(grain.w*9.72));
    pos=p;
    float s=.021+.029*current;
    ex=eyeX*s;
    ey=hit>0.?eyeY*s:vec3(.022,.054+.169*age,-.007);
    tint=vec4(skyFill()*vec3(.617,.824,.958)+vec3(.297,.18,.1)*windowsOn,a*.602);
  `
  )
  mesh.renderOrder = 9
  return mesh
}
