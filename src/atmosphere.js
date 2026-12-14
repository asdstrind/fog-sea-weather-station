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
  const fog = /* glsl */ `
    varying vec2 st;
    uniform sampler2D uDepth;
    uniform mat4 uInv;
    uniform vec3 uEye;
    uniform float uRange;
    // Convert depth to linear view distance (near .3, far 350).
    float zAt(vec2 uv){
      return 105./(350.-texture2D(uDepth,uv).r*349.7);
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
    vec4 column(vec3 ray,float march) {
      vec3 density=vec3(0.);
      float shafts=0.;
      for(int i=0;i<7;i++){
        float d=march*(float(i)+.47)/7.;
        vec3 q=uEye+ray*d;
        float low=1.-smoothstep(.8,15.2,q.y);
        float bank=smoothstep(13.,44.,length(q.xz));
        float f=layerNoise(q);
        float vapour=low*(.005+smoothstep(.446-.075*squall,.757,f)*(1.13*bank+.136));
        if(i<4)density.r+=vapour;
        else if(i<6)density.g+=vapour;
        else density.b+=vapour;
        vec2 reach=q.xz+(29.-q.y)*sun.xz/sun.y+vec2(.809,-.215)*travel;
        float parting=n2(reach*vec2(.071,.094));
        shafts+=smoothstep(.472,.734,parting)*smoothstep(.17,.731,f)*(.35+.65*low);
      }
      shafts*=march*.00058*sq(1.-overcast)*(.485+.81*golden);
      density*=march*.0094;

      return vec4(sqrt(min(density,vec3(1.))),shafts*2.);
    }
  `
  // Integrate over three ray intervals, with finer spacing near sea level.
  // No object depth enters this field, so filtering cannot leak the sky
  // across railings. Clip each integral at the actual depth of each pixel.
  const airField = layer(
    u,
    fog +
      /* glsl */ `
    void main(){
      vec4 clip=uInv*vec4(st*2.-1.,1.,1.);
      vec3 sight=clip.xyz/clip.w-uEye;
      vec3 ray=normalize(sight);
      float dist=min(121.,uEye.y/max(.0001,-ray.y));
      gl_FragColor=column(ray,dist);
    }
  `
  )
  const softLight = layer(
    u,
    /* glsl */ `
    varying vec2 st;
    uniform sampler2D uBloom;
    vec3 bloom(){
      vec3 c=vec3(0.);
      vec2 o=vec2(4.85,1.36);
      for(int i=0;i<12;i++){
        c+=texture2D(uBloom,st+o/uSize).rgb;
        o=mat2(-.874,.807,-.807,-.874)*o;
      }
      return c/12.+texture2D(uBloom,st).rgb*.28;
    }
    void main(){gl_FragColor=vec4(bloom()*.75,1.);}
  `
  )
  const finish = layer(
    u,
    fog +
      /* glsl */ `
    uniform sampler2D uFilm,uFlakes,uLight,uAirField;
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
      float horizon=sq(sat(1.-abs(ray.y)));
      float path=sat(dot(normalize(ray.xz),normalize(sun.xz)));
      float amber=golden*(1.-overcast*.76);
      vec3 blue=mix(vec3(.068,.128,.256),vec3(.265,.509,.655),daylight);
      vec3 pearl=mix(vec3(.185,.317,.52),vec3(.749,.865,.888),daylight);
      vec3 a=mix(blue,pearl,horizon);
      vec3 twilight=mix(vec3(.336,.302,.525),vec3(.943,.603,.453),horizon*.72+path*.24);
      twilight+=dusk*vec3(.058,-.095,-.044);
      a=mix(a,twilight,amber);
      a+=keyHue()*(.144+amber*.436)*(pow(path,8.)+.68*pow(path,46.))*(1.-.831*overcast);
      a=mix(a,mix(vec3(.205,.312,.433),vec3(.743,.826,.864),daylight),.33*seaMist+.407*snowfall);
      a*=1.-overcast*.21-.243*rainfall;
      a+=vec3(.543,.567,.689)*flash*(.13+.917*pow(sat(dot(ray,uStorm.xyz)),32.));
      return a;
    }
    // Only rays above the world horizon reach the celestial dome. At
    // ordinary landscape framing the light is seen solely in reflection.
    vec3 heavens(vec3 ray,vec3 air,float billow){
      vec2 polar=vec2(atan(ray.z,ray.x)*58.568+184.,ray.y*59.);
      vec2 cell=floor(polar);
      float seed=hash(cell);
      vec2 centre=.16+.68*vec2(hash(cell+54.58),hash(cell+3.627));
      vec2 xy=(fract(polar)-centre);
      float speck=exp2(-183.*dot(xy,xy))*smoothstep(.786,.998,seed);
      float gaps=1.-smoothstep(.454,.716,billow);
      float sky=smoothstep(.0,.207,ray.y);
      float blue=daylight*(1.-golden);
      vec3 high=mix(vec3(.022,.052,.15),vec3(.224,.572,.807),blue);
      high+=golden*vec3(.437,.123,.141);
      float clearness=(1.-overcast)*(1.-seaMist);
      vec3 colour=mix(air,high,sky*(.594+.316*gaps)*clearness);
      float star=sky*speck*clearness*gaps*(1.-daylight)*(1.-golden*.76);
      colour+=vec3(.91,.912,1.)*star*(.546+.19*sin(uTime*1.142+seed*1147.));
      float angle=length(ray-uBody);
      float rad=mix(.017,.021,daylight);
      float eye=1.-smoothstep(rad-.0007,rad+.0011,angle);
      float across=dot(ray-uBody,normalize(vec3(uBody.z,0.,-uBody.x)));
      float stone=n2(vec2(across,ray.y)*211.);
      vec3 glow=mix(vec3(.729,.875,.978),vec3(1.,.818,.421),daylight);
      float trans=clearness*smoothstep(.008,.057,ray.y)*(.225+.775*gaps);
      float phase=smoothstep(.12,.92,abs(daylight-.5)*2.);
      colour+=glow*trans*phase*(.436*exp2(-angle*19.)+.28*exp2(-angle*66.));
      vec3 disk=mix(vec3(.82,.949,1.)*(.82+.20*stone),vec3(1.46,1.31,1.133),daylight);
      colour*=1.-.135*golden*daylight*(1.-smoothstep(.02,.27,angle))*smoothstep(0.,.08,ray.y);
      return mix(colour,disk,eye*sat(trans*1.92)*phase);
    }
    // Jagged filament in a vertical plane 84 metres from the station.
    // The viewing ray, terrain depth and sea line clip it like any other object.
    float leader(float y){
      float x=n2(vec2(y*.191,19.37+uStorm.w))-.5;
      x=3.8*x+1.81*(n2(vec2(y*.497,31.89))-.5);
      x+=1.06*(n2(vec2(y*1.286,17.25))-.5);
      return x+.472*(n2(vec2(y*3.75,3.71))-.5)+.123*y;
    }
    vec3 lightning(vec3 ray,float depth){
      if(flash<.023) return vec3(0.);
      vec2 normal=uStorm.xz;
      float d=(84.-dot(uEye.xz,normal))/max(.001,dot(ray.xz,normal));
      if(d>depth+.23) return vec3(0.);
      vec3 p=uEye+ray*d;
      float y=p.y;
      float x=dot(p.xz,vec2(-normal.y,normal.x));
      if(y<-.16 || abs(x)>17.)return vec3(0.);
      float line=abs(x-leader(y));
      float secondary=leader(10.)+1.41*(10.-y)+.85*(leader(y*2.)-leader(20.));
      float branch=abs(x-secondary);
      float twig=smoothstep(4.6,8.1,y)*(1.-smoothstep(9.88,10.15,y));
      float intensity=exp2(-35.*line*line)+.438*exp2(-2.1*line)+.15*exp2(-line*.426);
      intensity+=twig*(.69*exp2(-44.*branch*branch)+.074*exp2(-branch));
      intensity*=1.-.52*smoothstep(7.,18.,y);
      return vec3(.758,.821,1.)*intensity*flash*flash*(.208+.792*smoothstep(.04,2.68,y));
    }
    // Optical thickness across the rotating lamp cone. Closest point on the
    // view ray is clipped to the opaque surface, including the railings.
    float pillar(vec3 ray,float dist){
      if(lampOn<.002)return 0.;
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
      if(rho2>24.||d<-.28)return 0.;
      float beam=exp2(-rho2*2.1)+.29*exp2(-rho2*.35);
      vec3 uv=point+uSource;
      float plume=.87*layerNoise(uv)+.37*n3(uv*vec3(.69,1.31,1.08)+vec3(.59,0.,-.16)*travel);
      return smoothstep(-.28,.56,d)*beam*exp2(-.067*d)*(.51+plume)*(.624+.28*seaMist+.14*squall)*power*lampOn*throughMist(uv);
    }
    void main(){
      float z=zAt(st);
      vec4 clip=uInv*vec4(st*2.-1.,1.,1.);
      vec3 ray=normalize(clip.xyz/clip.w-uEye);
      float dist=min(160.,z*length(clip.xyz/clip.w-uEye)/350.);
      vec3 P=uEye+ray*dist;
      vec3 air=mistColor(ray);
      float depth=max(0.,dist-uRange*.815);
      float clearAir=(1.-overcast)*(1.-seaMist);
      float end=smoothstep(5.+18.*clearAir,78.+32.*clearAir,dist-uRange);
      vec3 cloud=uEye+ray*(uRange+49.);
      float rolling=layerNoise(cloud*vec3(.52,.244,.44));
      float fleece=layerNoise(cloud*vec3(1.89,.55,1.43));
      float rime=layerNoise(cloud*vec3(3.17,1.4,3.17));
      float billow=.57*rolling+.27*fleece+.16*rime;
      float cirrus=smoothstep(-4.,34.,dist-uRange);
      float ceilingCloud=layerNoise(cloud*vec3(1.43,.518,1.508)+vec3(0.,7.31,0.));
      float bank=smoothstep(.285,.728,ceilingCloud-.13*clearAir);
      float anvil=smoothstep(.412,.584,.46*rolling+.27*rime+.27*ceilingCloud);
      float cloudLight=.5*bank+.225*anvil+.275*billow;
      air+=vec3(.391,.456,.511)*(billow-.52)*cirrus*(.61+.39*daylight)*(1.-.392*clearAir);
      air+=vec3(.115,.136,.149)*(cloudLight-.5)*cirrus*(.52+.48*daylight);
      air-=vec3(.127,.137,.146)*(1.-cloudLight)*cirrus*rainfall*daylight;
      air+=vec3(.026,.049,.072)*rainfall*(1.-daylight);
      air=mix(air,air*vec3(.893,.976,1.076),clearAir*daylight*(1.-golden));
      air+=keyHue()*.063*cirrus*smoothstep(.46,.51,billow)*(1.-overcast);
      if(ray.y>0. && z>170.)air=heavens(ray,air,billow);
      vec4 cache=texture2D(uAirField,st);
      float water=min(121.,uEye.y/max(.0001,-ray.y));
      float fraction=sat(dist/water);
      vec3 cover=clamp((7.*fraction-vec3(0.,4.,6.))/vec3(4.,2.,1.),0.,1.);
      float shafts=cache.a*.5*fraction;
      float thickness=dot(cache.rgb*cache.rgb,cover);
      float veil=layerNoise(P+vec3(0.,1.86,0.));
      thickness+=smoothstep(.497,.8,veil)*.21*(1.-smoothstep(1.,12.,P.y));
      float optical=(.0029+.0054*squall+.0049*seaMist)*depth
          +thickness*(.13+1.43*seaMist+.25*rainfall)+end*(1.53+seaMist);
      float haze=mix(1.-exp(-optical),1.,smoothstep(110.+21.*clearAir,156.,dist));
      vec4 splats=texture2D(uFlakes,st);
      vec3 base=texture2D(uFilm,st).rgb;
      vec2 one=1./uSize;
      vec3 around=(texture2D(uFilm,st+vec2(one.x,0.)).rgb+texture2D(uFilm,st-vec2(one.x,0.)).rgb+
                   texture2D(uFilm,st+vec2(0.,one.y)).rgb+texture2D(uFilm,st-vec2(0.,one.y)).rgb)*.25;
      vec3 color=(base+clamp(.49*(base-around),vec3(-.067),vec3(.069)))*(1.-splats.a)+splats.rgb;
      color*=obscurance(z);
      color+=texture2D(uLight,st).rgb*((.32+.213*windowsOn)/.75);
      color=mix(color,air,haze);
      color+=keyHue()*shafts*(.363+.65*daylight)*(1.-haze*.4);
      color+=lightning(ray,dist);
      color+=vec3(1.,.591,.213)*pillar(ray,dist)*.759*(1.-haze*.64);
      vec2 frame=st-.5;
      color*=1.026-.39*dot(frame,frame);
      color=(color-.36)*(1.033+.058*daylight)+.36;
      color=mix(vec3(dot(color,vec3(.27,.54,.19))),color,1.083);
      color=max(color,mix(vec3(.013,.025,.064),vec3(.021,.047,.087),daylight));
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
  return { glow, softLight, airField, finish }
}
