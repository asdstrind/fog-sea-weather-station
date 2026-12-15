import { T } from './kit.js'
import { common } from './climate.js'

const screenVS = /* glsl */ `
  varying vec2 st;
  void main(){
    st=uv;
    gl_Position=vec4(position.xy,0.,1.);
  }
`
function layer(uniforms, fragmentShader) {
  return new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms,
      vertexShader: screenVS,
      fragmentShader: common + fragmentShader,
      depthTest: false,
      depthWrite: false
    })
  )
}

export function atmosphere(u) {
  const glow = layer(
    u,
    /* glsl */ `
    varying vec2 st;
    uniform sampler2D uFilm;
    vec3 bright(vec2 s){
      vec4 c=texture2D(uFilm,s);
      return c.rgb*max(c.a*smoothstep(.0,.365,c.r-c.b),smoothstep(.89,1.,c.r)*.39);
    }
    void main(){
      vec2 h=1.48/uSize;
      vec3 light=bright(st)*.2;
      light+=.2*(bright(st+h)+bright(st-h)+bright(st+vec2(h.x,-h.y))+bright(st+vec2(-h.x,h.y)));
      gl_FragColor=vec4(light,1.);
    }
  `
  )
  const finish = layer(
    u,
    /* glsl */ `
    varying vec2 st;
    uniform sampler2D uFilm,uBloom,uDepth,uFlakes;
    uniform mat4 uInv;
    uniform vec3 uEye;
    uniform float uRange;
    // Convert depth to linear view distance (near .3, far 350).
    float zAt(vec2 uv){
      return 105./(350.-texture2D(uDepth,uv).r*349.7);
    }
    float obscurance(float z){
      vec2 o=vec2(.73,.621)*(1.6+sat(42./z)*1.65);
      float ao=0.;
      for(int i=0;i<8;i++){
        float f=z-zAt(st+o/uSize);
        ao+=smoothstep(.045,.319,f)*(1.-smoothstep(.4,2.9,f));
        o=mat2(-.819,.757,-.757,-.819)*o;
      }
      return 1.-.037*ao;
    }
    vec3 mistColor(vec3 ray) {
      float horizon=pow(sat(1.+ray.y),2.);
      float moon=sat(dot(ray,normalize(vec3(-.862,-.12,-.49))));
      return mix(vec3(.067,.158,.244),vec3(.214,.338,.462),horizon)
             + vec3(.132,.173,.206)*pow(moon,6.);
    }
    float layerNoise(vec3 q) {
      q.xz+=vec2(1.,-.276)*travel*.62;
      q*=vec3(.069,.303,.083);
      q.x+=q.y*.53;
      float d=n3(q);
      q.xz=mat2(1.77,1.24,-1.24,1.77)*q.xz;
      q.y=q.y*1.63+travel*.053;
      float e=n3(q+vec3(3.54,2.,9.41));
      return d*.697+e*.303;
    }
    // Integrate a low cloud deck along the view ray. Denser, finer veins are
    // sampled again at the surface and advected with the same wind as spray.
    float column(vec3 ray,float dist,vec3 p) {
      float march=min(121.,dist);
      float density=0.;
      for(int i=0;i<7;i++){
        float d=march*(float(i)+.47)/7.;
        vec3 q=uEye+ray*d;
        float low=1.-smoothstep(.8,15.2,q.y);
        float bank=smoothstep(13.,44.,length(q.xz));
        float f=layerNoise(q);
        density+=low*(.005+smoothstep(.446-.075*mist,.757,f)*(1.13*bank+.136));
      }
      density*=march*.0094;
      float veil=layerNoise(p+vec3(0.,1.86,0.));
      density+=smoothstep(.497,.8,veil)*.21*(1.-smoothstep(1.,12.,p.y));
      return density;
    }
    // Optical thickness across the rotating lamp cone. Closest point on the
    // view ray is clipped to the opaque surface, including the railings.
    float pillar(vec3 ray,float dist){
      vec3 origin=uEye-uSource;
      float cr=dot(ray,uDir);
      float denom=max(.008,1.-cr*cr);
      float axis=max(0.,(dot(origin,uDir)-cr*dot(origin,ray))/denom);
      float t=dot(uDir*axis-origin,ray);
      float along=clamp(t,0.,dist);
      vec3 point=origin+ray*along;
      float d=dot(point,uDir);
      float width=.325+max(0.,d)*.102;
      vec3 radial=point-uDir*d;
      float rho2=dot(radial,radial)/(width*width);
      float beam=exp2(-rho2*2.1)+.29*exp2(-rho2*.35);
      vec3 uv=point+uSource;
      float plume=.87*layerNoise(uv)+.37*n3(uv*vec3(.69,1.31,1.08)+vec3(.59,0.,-.16)*travel);
      return smoothstep(-.28,.56,d)*beam*exp2(-.067*d)*(.51+plume)*(.78+.18*mist)*power*throughMist(uv);
    }
    vec3 bloom(){
      vec3 c=vec3(0.);
      vec2 o=vec2(4.85,1.36);
      for(int i=0;i<12;i++){
        c+=texture2D(uBloom,st+o/uSize).rgb;
        o=mat2(-.874,.807,-.807,-.874)*o;
      }
      return c/12.+texture2D(uBloom,st).rgb*.28;
    }
    void main(){
      float z=zAt(st);
      vec4 clip=uInv*vec4(st*2.-1.,1.,1.);
      vec3 ray=normalize(clip.xyz/clip.w-uEye);
      float dist=min(160.,z*length(clip.xyz/clip.w-uEye)/350.);
      vec3 P=uEye+ray*dist;
      vec3 air=mistColor(ray);
      float depth=max(0.,dist-uRange*.815);
      float end=smoothstep(4.,80.,dist-uRange);
      vec3 cloud=uEye+ray*(uRange+49.);
      float rolling=layerNoise(cloud*vec3(.52,.244,.44));
      float fleece=layerNoise(cloud*vec3(1.89,.55,1.43));
      float rime=layerNoise(cloud*vec3(3.17,1.4,3.17));
      float billow=.57*rolling+.27*fleece+.16*rime;
      air+=vec3(.244,.30,.356)*(billow-.52)*smoothstep(-4.,34.,dist-uRange);
      float thickness=column(ray,dist,P);
      float optical=(.0047+.0048*mist)*depth+thickness*(.68+.49*mist)+end*2.;
      float haze=mix(1.-exp(-optical),1.,smoothstep(111.,149.,dist));
      vec4 splats=texture2D(uFlakes,st);
      vec3 base=texture2D(uFilm,st).rgb;
      vec2 one=1./uSize;
      vec3 around=(texture2D(uFilm,st+vec2(one.x,0.)).rgb+texture2D(uFilm,st-vec2(one.x,0.)).rgb+
                   texture2D(uFilm,st+vec2(0.,one.y)).rgb+texture2D(uFilm,st-vec2(0.,one.y)).rgb)*.25;
      vec3 color=(base+clamp(.49*(base-around),vec3(-.067),vec3(.069)))*(1.-splats.a)+splats.rgb;
      color*=obscurance(z);
      color+=bloom()*.436;
      color=mix(color,air,haze);
      color+=vec3(1.,.591,.213)*pillar(ray,dist)*.759*(1.-haze*.64);
      vec2 frame=st-.5;
      color*=1.026-.39*dot(frame,frame);
      color=(color-.36)*1.091+.36;
      color=mix(vec3(dot(color,vec3(.27,.54,.19))),color,1.083);
      color=max(color,vec3(.021,.047,.087));
      vec3 shoulder=max(color-vec3(.865),0.);
      color-=shoulder;
      color+=.159*(1.-exp(-shoulder*6.25));
      // Graded ramps with shared luma rounding preserve hue in the deep blue.
      float l=dot(color,vec3(.27,.54,.19));
      float e=hash(floor(gl_FragCoord.xy));
      float brush=field(floor(P.xz*3.63+P.y*.77)).b;
      float grain=mix(brush,e,.63);
      color+=vec3(floor(l*39.+.005+.99*grain)/39.-l);
      color=floor(color*92.+.5)/92.;
      gl_FragColor=vec4(color,1.);
    }
  `
  )
  return { glow, finish }
}
