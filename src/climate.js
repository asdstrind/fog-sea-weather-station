import { T, random, v } from './kit.js'

// The time integral of wind is used for advection, so a change of speed does
// not displace the fog, the wind field or the tips of the anemometer blades.
export function conditions(t) {
  const waves = [
    [0.195, 0.109, 0.8],
    [0.134, 0.334, 3.9],
    [0.07, 0.891, -0.48]
  ]
  let wind = 1,
    travel = t
  for (const [a, f, phase] of waves) {
    wind += a * Math.sin(t * f + phase)
    travel += (a * (Math.cos(phase) - Math.cos(t * f + phase))) / f
  }
  return {
    wind,
    travel,
    radar: -0.22 + t * 0.176,
    azimuth: 1.49 + 0.405 * Math.sin(t * 0.195 + 0.22),
    dip: 0.205 + 0.036 * Math.sin(t * 0.133),
    squall: 0.49 + 0.36 * Math.sin(t * 0.059 - 0.74) + 0.135 * Math.sin(t * 0.161 + 1.1),
    power: 0.962 + 0.021 * Math.sin(t * 2.91) + 0.017 * Math.sin(t * 6.37),
    pulse: 0.16 + 0.84 * Math.pow(0.5 + 0.5 * Math.cos(t * 2.7 - 0.5), 6)
  }
}
export function noiseTile() {
  const n = 256,
    data = new Uint8Array(n * n * 4),
    r = random(96421)
  for (let i = 0; i < n * n; i++) {
    data[i * 4] = r() * 256
    data[i * 4 + 2] = r() * 256
    data[i * 4 + 3] = r() * 256
  }
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      data[(x + y * n) * 4 + 1] = data[(((x + 37) & 255) + ((y + 17) & 255) * n) * 4]
    }
  const tex = new T.DataTexture(data, n, n, T.RGBAFormat)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.minFilter = tex.magFilter = T.LinearFilter
  tex.needsUpdate = true
  return tex
}
export function updateClimate(u, t, w) {
  u.uTime.value = t
  u.uAir.value.set(w.travel, w.wind, w.squall, w.power)
  u.uPulse.value = w.pulse
  u.uClock.value.set(w.day, w.amber, w.lamp, w.windows)
  u.uFront.value.set(w.cloud, w.rain, w.snow, w.cover)
  u.uOcean.value.set(w.fog, w.waves, w.flash, w.west)
  u.uSun.value.copy(w.sun)
  u.uBody.value.copy(w.body)
  u.uRadio.value = w.signal
  u.uTemperature.value = w.temp
  u.uWet.value = w.wet
  const angle = 0.238 + w.strike * 2.399963
  u.uStorm.value.set(-Math.sin(angle), -0.02, -Math.cos(angle), w.strike)
  const dir = u.uDir.value
  dir.set(Math.sin(w.azimuth), -Math.tan(w.dip), Math.cos(w.azimuth)).normalize()
  u.uSource.value
    .set(3.06, 12.18, -1.55)
    .addScaledVector(v(Math.sin(w.azimuth), 0, Math.cos(w.azimuth)), 2.58)
    .addScaledVector(dir, 0.285)
}
export const common = /* glsl */ `
uniform sampler2D uNoise;
uniform float uTime, uPulse;
uniform vec4 uAir; // integrated wind, speed, weather front, generator
uniform vec3 uDir,uSource,uSun,uBody;
uniform vec4 uClock, uFront, uOcean, uStorm;
uniform float uRadio, uTemperature, uWet;
#define surfaceWater uWet
#define sun uSun
#define daylight uClock.x
#define golden uClock.y
#define lampOn uClock.z
#define windowsOn uClock.w
#define overcast uFront.x
#define rainfall uFront.y
#define snowfall uFront.z
#define mantle uFront.w
#define seaMist uOcean.x
#define seaState uOcean.y
#define flash uOcean.z
#define dusk uOcean.w
uniform vec2 uSize;
#define travel uAir.x
#define wind uAir.y
#define squall uAir.z
#define power uAir.w
float sat(float x){return clamp(x,0.,1.);}
float sq(float x){return x*x;}
float hash(vec2 p){
  vec3 p3=fract(p.xyx*vec3(.1031,.1030,.0973));
  p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
}
vec4 field(vec2 p){
  vec2 i=floor(p),f=fract(p);
  return texture2D(uNoise,(i+.5+f*f*(3.-2.*f))/256.);
}
float n2(vec2 p){return field(p).r;}
float n3(vec3 p){
  vec3 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  vec2 rg=texture2D(uNoise,(i.xy+vec2(37.,17.)*i.z+f.xy+.5)/256.).rg;
  return mix(rg.x,rg.y,f.z);
}
// Shared blue fill, raking sun and diffuse storm light. All colours are
// composed in the same perceptual working space as the enamel pigments.
vec3 goldenHue(){return mix(vec3(1.,.654,.294),vec3(1.,.422,.247),dusk);}
vec3 keyHue(){
  vec3 hue=mix(vec3(.52,.723,.983),vec3(1.,.978,.866),daylight);
  return mix(hue,1.19*goldenHue(),golden*(1.-.59*overcast));
}
vec3 skyFill(){
  vec3 hue=mix(vec3(.328,.479,.699),vec3(1.102,1.153,1.143),daylight);
  hue=mix(hue,vec3(.815,.684,.779),golden*.77);
  return hue*(1.-.184*rainfall)+vec3(.12,.16,.23)*flash;
}
vec3 frothHue(){
  return mix(vec3(.247,.439,.67),vec3(.965,1.,1.),daylight)
    *(1.-.207*rainfall)+flash*vec3(.124,.158,.207);
}
const vec3 honey=vec3(1.,.457,.115);
uniform mat4 uBeamM;
uniform sampler2D uBeamDepth;
uniform bool uBlocked;
float throughMist(vec3 p) {
  if(!uBlocked)return 1.;
  vec4 h=uBeamM*vec4(p,1.);
  if(h.w<.25)return 1.;
  vec3 q=h.xyz/h.w*.5+.5;
  if(max(abs(q.x-.5),abs(q.y-.5))>.498)return 1.;
  float diff=texture2D(uBeamDepth,q.xy).r-q.z;
  return smoothstep(-.00093,-.00022,diff);
}
float beamHit(vec3 p){
  if(lampOn<.002) return 0.;
  vec3 v=p-uSource;
  float d=dot(uDir,v);
  float r=.27+max(0.,d)*.084;
  float q=dot(v-d*uDir,v-d*uDir)/(r*r);
  return lampOn*exp2(-1.85*q)*smoothstep(0.,.55,d)*exp2(-.037*d)*throughMist(p);
}
float circuit(float c){
  if(c<.5)return windowsOn;
  if(c<1.5)return uPulse;
  if(c<2.5)return power*windowsOn;
  if(c<3.5)return power*lampOn;
  return abs(uRadio);
}
`

// The same spectral components place a launch or re-entry on the moving
// surface, including at crossings of two different swell trains.
const swells = [
  [0.162, 0.401, 1.29, 0, 0.408],
  [0.325, -0.288, 1.17, 0.9, 0.277],
  [0.636, 0.425, 1.82, -1.7, 0.167],
  [0.454, 1.223, 2.26, 0, 0.121],
  [1.693, -0.688, 2.71, 0, 0.063],
  [0.558, 2.13, 3.35, 0, 0.054]
]
export function waveHeight(p, t, extent) {
  let h = 0
  for (const [dx, dz, f, phase, amp] of swells) h += Math.sin(p.x * dx + p.z * dz + f * t + phase) * amp
  return h * extent
}
const series = swells
  .map(([dx, dz, f, phase, amp]) => `w+=wave(p,vec2(${dx},${dz}),${f}*t+(${phase.toFixed(2)}),${amp});`)
  .join('\n')
export const surf = /* glsl */ `
uniform sampler2D uBathy,uCeiling;
float ceiling(vec2 p) {
  vec2 coord=p*vec2(.025,-.025)+.5;
  if(max(abs(p.x),abs(p.y))>19.94)return -2.;
  return 29.9-39.9*texture2D(uCeiling,coord).r;
}
// Wavelength, phase velocity and direction are independent for each swell.
// Return the vertical displacement, with its two analytic spatial derivatives.
vec3 wave(vec2 p, vec2 k,float phase,float amplitude) {
  float a=dot(p,k)+phase;
  return vec3(sin(a),cos(a)*k)*amplitude;
}
vec3 swell(vec2 p) {
  float t=uTime;
  vec3 w=vec3(0.);
  ${series}
  return w*seaState;
}
vec4 coast(vec2 p){return texture2D(uBathy,p/64.+.5);}
`
