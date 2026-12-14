import { T, v } from './kit.js'
import { common, surf } from './climate.js'

const lighting = /* glsl */ `
uniform mat4 uShadowM;
uniform sampler2D uShadow;
float keyVisibility(vec3 p){
  vec3 q=(uShadowM*vec4(p,1.)).xyz*.5+.5;
  if (max(abs(q.x-.5),abs(q.y-.5))>.496)return 1.;
  vec2 texel=vec2(.0012,.00054);
  float b=q.z-.0015;
  vec4 depths=vec4(texture2D(uShadow,q.xy+texel.xy).r,texture2D(uShadow,q.xy-texel.xy).r,
     texture2D(uShadow,q.xy+vec2(texel.y,-texel.x)).r,texture2D(uShadow,q.xy+vec2(-texel.y,texel.x)).r);
  return dot(smoothstep(b-.002,b+.001,depths),vec4(.25));
}
float pool(vec3 p,vec3 pos,vec3 n,float R){
  vec3 d=pos-p;
  float q=dot(d,d);
  return (.25+.75*sat(dot(n,d)*inversesqrt(q+.01)))*sq(sat(1.-q/(R*R)))/(1.+q*1.55);
}
float spills(vec3 p,vec3 n){
  if(windowsOn<.002)return 0.;
  return windowsOn*(1.97*(pool(p,vec3(-4.92,6.5,4.75),n,3.8)
             +pool(p,vec3(5.57,6.31,2.62),n,3.7)
             +pool(p,vec3(2.57,3.42,9.11),n,3.2))
    +power*(1.28*pool(p,vec3(-1.48,3.894,3.957),n,2.64)
          +.94*pool(p,vec3(.66,2.47,3.962),n,2.47)
          +1.85*pool(p,vec3(-.21,6.93,2.76),n,3.)*(1.-smoothstep(6.92,7.096,p.y))
          +2.247*pool(p,vec3(-2.91,6.29,2.82),n,4.24)
          +1.21*pool(p,vec3(-1.72,6.23,-2.86),n,3.21)
          +pool(p,vec3(3.06,6.41,.61),n,2.5)
          +pool(p,vec3(3.06,11.9,.41),n,3.)
          +pool(p,vec3(1.2,11.9,-1.55),n,3.)));
}
// The wind runs towards negative X. Accumulation follows the upward
// slope, exposure to the sky, lee pockets, and the reach of the surf.
float deposition(vec3 p,vec3 n,float chips){
  if(mantle<.004 || n.y<.095 || p.y<.61 || p.y>13.62)return 0.;
  float shelter=smoothstep(.066,.265,ceiling(p.xz)-p.y);
  float lee=smoothstep(.04,.59,ceiling(p.xz+vec2(.242,-.057))-p.y);
  float snowline=.73+.58*chips;
  float scored=n2(p.xz*vec2(.99,2.45)+p.y*.62)*.47+.33*n2(p.xz*4.23)+.20*chips;
  float warmth=(1.-smoothstep(.0,.977,length(p.xz-vec2(-3.55,-.465))))*smoothstep(7.81,8.85,p.y);
  float deposit=.682*mantle+.336*n.y+.138*lee-.092*n.x-.561*scored-.302*warmth;
  deposit-=.105*(1.-smoothstep(1.97,3.04,p.y));
  return smoothstep(.328,.535,deposit)*smoothstep(.098,.51,n.y)*(1.-shelter)*
    smoothstep(snowline-.12,snowline+.405,p.y);
}
`

export function surface(u, mirrored = false) {
  return new T.ShaderMaterial({
    uniforms: u,
    side: T.DoubleSide,
    vertexColors: true,
    vertexShader: /* glsl */ `
      attribute vec3 finish;
      varying vec3 P,N,C,F,local;
      void main(){
        P=(modelMatrix*vec4(position,1.)).xyz;
        N=mat3(modelMatrix)*normal;
        local=position;
        C=color;
        F=finish;
        gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
      }
    `,
    fragmentShader:
      common +
      surf +
      lighting +
      /* glsl */ `
    varying vec3 P,N,C,F,local;
    const float isReflection=${mirrored ? '1.' : '0.'};
    void main(){
      ${mirrored ? 'if(P.y<-.02) discard;' : ''}
      vec3 n=normalize(N)*(gl_FrontFacing?1.:-1.);
      vec3 V=normalize(cameraPosition-P);
      float slope=sat(n.y);
      float sunlit=keyVisibility(P+n*.046)*(1.-.768*overcast);
      vec3 skyTint=skyFill();
      vec3 sunTint=keyHue();
      float light=sat(.09+.91*dot(n,sun))*sunlit;
      float rim=pow(1.-sat(dot(V,n)),3.);
      vec3 p=P;
      vec2 uv=p.xz+vec2(.83,1.53)*p.y;
      vec3 color;
      float bounced=spills(p,n);
      if(F.z<-2.5) {
        // Unpainted wet skin, cool dorsal reflection and a warm ventral rim.
        float halfSpec=sat(dot(n,normalize(V+sun)));
        color=C*(skyTint*(.504+.307*n.y)+sunTint*light*.71);
        color+=vec3(.158,.25,.289)*(.26+rim)*skyTint;
        color+=sunTint*(.47*pow(halfSpec,23.)+.65*pow(halfSpec,81.))*sunlit;
        color+=vec3(.032,.122,.12)*smoothstep(-.21,.83,-n.y);
        color+=C*skyTint*.29*smoothstep(.41,.87,C.r)*(1.-sat(n.y));
      } else if(F.z>1.5){
        // Drift surfaces are raised above the sheet metal in snow.js.
        float grains=n2(floor(p.xz*17.)*.67);
        float stripe=n2(p.xz*vec2(1.84,4.42)+n2(uv*4.53));
        float ridge=sat(n.y*.64+.5*dot(n,normalize(vec3(-.59,.72,.26))));
        color=skyTint*mix(vec3(.465,.593,.761),vec3(.792,.85,.94),ridge);
        color+=sunTint*light*.42+vec3(.098,.123,.124)*(1.-daylight);
        color*=.834+.113*grains+.123*stripe;
        color+=honey*bounced*.811;
        color+=smoothstep(.889,.987,grains)*ridge*.097;
      } else if(F.z>.5) {
        // Interrupted strata; wetted skirts take a colder sky reflection.
        vec2 stone=vec2(uv.x+uv.y*.28,p.y-p.x*.28-p.z*.12);
        float cut=n2(stone*vec2(1.9,13.)+n2(uv*3.));
        float flakes=n2(uv*7.1);
        float moss=n2(uv*1.26)*.65+flakes*.35;
        vec3 albedo=C*(.83+.22*floor(cut*3.)+.13*(flakes-.5));
        albedo=mix(albedo,vec3(.51,.36,.165),.72*step(.74,moss)*step(.48,n.y)*smoothstep(.6,1.85,p.y));
        float wet=max(surfaceWater*.74,1.-smoothstep(.06,1.01,p.y-swell(p.xz).x-.34*flakes));
        float sky=sat(.44+.56*n.y);
        color=albedo*(vec3(.37,.451,.528)*sky*skyTint+vec3(.71,.73,.697)*light*sunTint)*(1.-wet*.34);
        color+=vec3(.052,.096,.122)*skyTint*wet*(.28+rim+light);
        color+=vec3(.45,.54,.57)*sunTint*pow(sat(dot(n,normalize(V+sun))),13.)*(.34+wet*.54)*sunlit;
        color+=vec3(.105,.192,.209)*skyTint*exp2(-8.*abs(p.y))*(.35+.65*cut);
        color+=honey*bounced*.74;
      } else {
        float chips=n3(floor(local*11.)*.7);
        float salt=n3(local*vec3(2.3,.81,2.3));
        vec3 base=mix(C,C*vec3(.67,.48,.36),.72*step(.805,.56*salt+.44*chips));
        base*=.943+floor(chips*4.)*.034;
        vec2 streaks=vec2(local.x+local.z,local.y);
        float rust=n2(streaks*vec2(15.,1.41))*.61+salt*.39;
        base=mix(base,vec3(.413,.229,.156),.35*step(.81,rust)*(1.-abs(n.y)));
        float up=.49+.5*n.y;
        float sky=.32+.68*up;
        float coverage=mix(.81,1.,sunlit);
        vec3 env=vec3(.58,.71,.81)*sky*coverage;
        float back=sat(dot(n,vec3(-.48,.72,.50)));
        vec3 diffuse=env*(1.-.13*squall)+vec3(.133,.143,.156)*back;
        color=base*(skyTint*diffuse+sunTint*vec3(.892,.804,.684)*light);
        color+=skyTint*vec3(.075,.117,.155)*(1.-base)*(.33+up*.46+rim*.53);
        color+=sunTint*vec3(.151,.177,.195)*rim*sky*sunlit;
        float wet=clamp(surfaceWater+.12*mantle,0.,1.)*slope;
        color+=wet*((.183+.15*rim)*skyTint*sq(1.-sat(dot(V,n)))-.13*color);
        color*=.7+.3*smoothstep(2.1,5.,p.y);
        color+=honey*bounced*(.5+.87*base);
        color+=honey*windowsOn*bounced*(.246+.413*surfaceWater)*(.27+rim);
        // Scattered moonlight grazes the ribs, lip and cables. The crown
        // catches a weaker reflection from the lit observation room below.
        float high=smoothstep(9.6,14.7,p.y);
        float glancing=sat(dot(n,normalize(vec3(-.345,.056,.816))));
        vec3 edge=vec3(.217,.32,.421)*(.088+rim*.62+.297*glancing*glancing);
        float lip=.249+smoothstep(.697,1.,sat(dot(n,normalize(vec3(.738,.173,.591)))));
        color+=high*(1.-daylight)*(edge*(.45+base)+vec3(.097,.135,.179)*base)*(.49+.47*lip);
        color+=vec3(.204,.127,.073)*windowsOn*high*sat((16.69-p.y)*.35)*sat(.8-n.y)*base;
        if(slope>.9 && (abs(p.y-4.75)<.011||abs(p.y-1.86)<.01)){
          float puddle=smoothstep(.525-.325*surfaceWater,.813-.276*surfaceWater,.37*salt+.63*n2(p.xz*vec2(1.6,3.14)));
          float sill=exp(-1.28*abs(p.z-2.48))*smoothstep(-5.,-4.,p.x)*(1.-smoothstep(-1.3,.66,p.x));
          color+=puddle*(vec3(.056,.092,.111)*skyTint+sill*honey*.32*windowsOn);
          color+=puddle*honey*bounced*.74;
        }
      }
      if(mantle>.004 && F.x==0. && F.z>=0. && F.z<1.5) {
        float chips=n2(floor(uv*16.)*.671);
        float deposit=deposition(p,n,chips);
        vec3 ice=skyTint*vec3(.735,.823,.943)*(.70+.27*slope)+sunTint*light*.473;
        ice+=(1.-daylight)*vec3(.103,.116,.096)+honey*bounced*.584;
        color=mix(color,ice*(.923+.112*chips),deposit);
      }
      color+=vec3(1.,.64,.25)*beamHit(p)*.95;
      color+=vec3(.284,.374,.549)*flash*sat(.21+.79*dot(n,uStorm.xyz));
      float em=F.x*circuit(F.y);
      if(F.x>.0){
        vec3 glass=vec3(.117,.204,.273)*skyTint;
        glass+=skyTint*(vec3(.17,.207,.192)*sat(.25+.55*rim+.265*n.y)+.094*n2(uv*3.));
        glass+=sunTint*pow(sat(dot(n,normalize(V+sun))),12.)*.451*sunlit;
        vec3 bulb=C;
        if(F.y>3.5 && uRadio<0.)bulb=vec3(1.,.23,.05);
        float strength=F.y>.5 && F.y<1.5?1.:sat(circuit(F.y)*1.42);
        if(F.z<-.5){
          vec3 envRay=reflect(-V,n);
          vec2 pane=envRay.xz*3.81+vec2(.031,-.012)*travel;
          float silver=smoothstep(.315,.72,n2(pane)+.13*envRay.y);
          float angle=smoothstep(.32,.911,sat(dot(envRay,sun)));
          glass=glass*vec3(.719,.888,1.026)+skyTint*vec3(.033,.084,.117)*silver;
          glass+=keyHue()*angle*sq(1.-overcast)*(.31+.43*rim);
          glass+=mix(vec3(.046,.031,.017),vec3(.086,.066,.034),silver)*step(.5,C.g);
        }
        color=mix(glass,bulb*(.326+.696*em),strength)+.057*color;
      }
      if(F.z<-.5&&F.z>-2.5) {
        float h=F.z<-1.5?p.y-12.09:p.y-6.39;
        float louver=step(.325,h)*step(.69,fract(h*13.));
        float smudge=n2(floor(uv*16.)*.43)*.115;
        color*=1.045-.253*abs(h)-.24*louver+smudge;
        color+=vec3(.105,.054,.009)*windowsOn*sat(.71+sin(p.x*3.+p.z*2.+uTime*.52));
      }
      gl_FragColor=vec4(color,max(isReflection,clamp(em*.44,0.,1.)));
    }
    `
  })
}

// A non-uniform grid uses almost all vertices near the reef. At the far edge
// the water has already disappeared into the meteorological visibility limit.
export function ocean(u) {
  const seg = 164
  const geo = new T.PlaneGeometry(2, 2, seg, seg)
  const xyz = geo.attributes.position
  const arc = (t) => t * (18 + 22 * t * t + 184 * t ** 10)
  for (let i = 0; i < xyz.count; i++) xyz.setXYZ(i, arc(xyz.getX(i)), 0, -arc(xyz.getY(i)))
  const mat = new T.ShaderMaterial({
    uniforms: u,
    side: T.DoubleSide,
    vertexShader:
      common +
      surf +
      /* glsl */ `
      varying vec3 P,W;
      void main(){
        P=position;
        W=swell(position.xz);
        P.y=W.x;
        gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
      }
    `,
    fragmentShader:
      common +
      surf +
      lighting +
      /* glsl */ `
      varying vec3 P,W;
      uniform sampler2D uMirrorMap;
      uniform mat4 uMirrorM;
      uniform vec4 uWakes[5];
      uniform bool uActive;
      // Radial impulses are evaluated on the true undulating surface.
      // The short inner train fades to bubbles while the leading wave travels.
      vec4 disturbance(vec2 p,vec2 warp,float grain){
        vec4 outflow=vec4(0.);
        for(int i=0;i<5;i++){
          vec4 cue=uWakes[i];
          float age=cue.z;
          if(age<0.||age>3.21||cue.w<.01)continue;
          vec2 q=p-cue.xy+warp*.231;
          float d=length(q);
          float trail=age*2.7-d;
          float front=exp2(-1.49*sq(trail-.8))*smoothstep(-.21,.32,trail);
          float rings=cos(10.12*trail);
          float dissipate=pow(sat(1.-age*.319),1.51)*cue.w;
          outflow.xy+=q/(d+.068)*front*rings*dissipate*.361;
          outflow.z+=dissipate*(front*sq(sat(.32+.68*rings))+.6*exp2(-d*d*1.46)*exp2(-age*1.53));
          outflow.w+=dissipate*exp2(-d*d*.81)*(.14+grain*.99)*smoothstep(-.09,.31,trail);
        }
        return outflow;
      }
      // Concentric capillary crests at the impact of a shower. Cell phases
      // are fixed in world space, so the rings survive camera movement.
      float rainMarks(vec2 p) {
        vec2 cell=floor(p),q=fract(p)-.5;
        vec4 seed=texture2D(uNoise,(cell+.5)/256.);
        q+=(seed.rg-.5)*.34;
        float d=length(q);
        float age=fract(uTime*(1.73+.68*seed.b)+seed.a);
        return (1.-smoothstep(.015,.077,abs(d-.236*age))) * (1.-age)*smoothstep(0.,.115,age);
      }
      vec3 reflected(vec3 p,vec2 slope,out float strength) {
        vec4 uv=uMirrorM*vec4(p.x,0.,p.z,1.);
        vec2 t=uv.xy/uv.w*.5+.5;
        t+=slope*vec2(.096,.212);
        vec4 res=texture2D(uMirrorMap,t);
        strength=res.a*step(max(abs(t.x-.5),abs(t.y-.5)),.497);
        return res.rgb;
      }
      float gleam(vec3 p,vec3 source,vec2 chop,vec3 v,float wid) {
        vec3 d=source-p;
        float l=length(d.xz);
        float x=dot(d.xz,v.xz)/max(.1,l);
        float h=abs(d.x*v.z-d.z*v.x)/(1.+l*.26);
        float s=sat(1.-h/wid);
        return s*s*sat(.41+(1.-v.y)*1.42)*smoothstep(-.2,.3,-x)
           *exp2(-l*.22)*smoothstep(-.26,.36,chop.y+.13);
      }
      void main(){
        vec2 p=P.xz;
        vec3 V=normalize(cameraPosition-P);
        float dst=length(cameraPosition-P);
        float visibility=1.-smoothstep(44.,145.,dst);
        vec4 shore=coast(p);
        float d=shore.x*16.-2.;
        vec2 arrival=vec2(travel*.51,-travel*.17);
        vec2 warp=field(p*.294+arrival*.16).ba-.5;
        vec2 q=p+warp*1.58+arrival;
        vec2 a=vec2(q.x*.413+q.y*.911,q.y*.413-q.x*.911);
        vec4 bands=field(a*vec2(1.41,.434));
        vec4 streak=field(a*vec2(3.82,1.13)+bands.ba+arrival*.55);
        vec4 grains=field(q*vec2(8.8,5.28)+streak.ar*1.24);
        vec2 chop=W.yz+(bands.ba-.5)*.334+(streak.br-.5)*(.117+.153*visibility)
              +(grains.ga-.5)*(.142*visibility);
        vec4 wake=vec4(0.);
        if(uActive) {
          wake=disturbance(p,warp,grains.a);
          chop+=wake.xy;
        }
        float rainImpact=0.;
        if(rainfall>.002&&visibility>0.) {
          vec2 drops=p+warp*.258+W.x*.115;
          rainImpact=rainfall*visibility*(rainMarks(drops*.995)+.548*rainMarks(drops*1.514+15.43));
          rainImpact*=smoothstep(.271,.585,grains.g)*(1.-smoothstep(.64,.95,W.x));
          chop+=rainfall*(grains.gr-.5)*.13+rainImpact*.113;
        }
        vec3 N=normalize(vec3(-chop.x,1.,-chop.y));
        float crest=.54+W.x*.46+(bands.r-.5)*.38;
        float shallow=exp2(-max(d,0.)*.347);
        float shadow=keyVisibility(P+vec3(0.,.14,0.));
        float sunlit=dot(sun,N);
        float fleck=streak.b*.46+bands.r*.34+grains.r*.20;
        vec3 v=reflect(-V,N);
        float fresnel=pow(sat(1.-dot(N,V)),3.1);
        float trench=n2(p*.088+arrival*.07);
        float key=.32*crest+.21*sunlit+.17*trench+.17*fleck+.14*fresnel;
        float clearSky=1.-overcast;
        float sunny=daylight*clearSky*(1.-golden*.82);
        vec3 deep=mix(vec3(.032,.065,.16),vec3(.027,.143,.201),daylight);
        vec3 jade=mix(vec3(.05,.183,.272),vec3(.078,.365,.464),daylight);
        jade+=sunny*vec3(.002,.081,.044);
        float band=sat(key*1.78-.37);
        float shadowCloud=smoothstep(.34,.69,n2(p*.066+arrival*.06)*.69+.31*n2(p*.142+arrival*.127));
        vec3 water=mix(deep,jade,band);
        water+=mix(vec3(.014,.098,.123),vec3(.02,.197,.129),daylight)*shallow*(.6+.4*crest);
        vec3 sky=mix(vec3(.17,.286,.484),vec3(.411,.671,.73),daylight);
        sky=mix(sky,goldenHue()*vec3(.81,.985,1.26),golden*.64);
        water=mix(water,sky,sat(fresnel*.48+sunlit*.087+sq(key)*.22));
        water*=.822+.178*shadow-.262*squall+.089*shadowCloud-.13*rainfall;
        water+=sky*.158*step(.62,key)*(.6+.4*bands.b);
        water+=sky*rainImpact*.379;
        // Broken sky path. Long swells bend the broad lobe, short waves break
        // the reflection up into a handful of pale, stepped marks.
        float spec=sat(dot(v,sun));
        float glint=pow(spec,64.)+.522*pow(spec,13.);
        float flecks=pow(spec,227.)*smoothstep(.361,.666,grains.g);
        vec3 tint=keyHue();
        float dapple=(.64+.36*shadowCloud)*(.06+.94*clearSky*clearSky);
        water+=tint*(glint*(.118+.309*grains.g)+1.063*flecks)*shadow*dapple;
        // The low sun picks up long, horizontal facets before individual
        // specular peaks. Below the clouds only a broken path remains.
        float lane=sat(dot(normalize(-V.xz),normalize(sun.xz)));
        float path=pow(lane,31.)*sq(1.-V.y*.73);
        water+=tint*path*shadow*dapple*(.058+.39*golden)*(.33+.94*fleck);
        water+=flash*vec3(.461,.548,.835)*(.047+.16*fleck+
            (.37+.94*grains.g)*pow(sat(dot(normalize(-V.xz),uStorm.xz)),131.)*(.26+.64*fresnel));
        float amount;
        vec3 mirror=reflected(P,chop,amount);
        water=mix(water,mirror*vec3(.81,.933,1.),amount*(.38+.32*fresnel));
        float sparks=gleam(P,vec3(2.57,3.42,9.11),chop,V,.92)*1.47
          +gleam(P,vec3(-4.92,6.50,4.75),chop,V,1.31)
          +gleam(P,vec3(5.57,6.31,2.62),chop,V,1.24)
          +gleam(P,vec3(3.06,12.,-1.55),chop,V,1.85);
        float sheen=sat(dot(N,-uDir))*(.34+1.55*smoothstep(.29,.78,fleck));
        water+=honey*(sparks*1.48*windowsOn*power*smoothstep(.32,.77,fleck)+beamHit(P)*(.429+1.83*sheen));
        // A moving edge on the depth field swells into thin, holespun lace.
        float tide=W.x*.45+.19*sin(1.91*uTime+dot(p,vec2(.7,.33)));
        float u=d+.54*(bands.b-.5)+.61*(streak.r-.5)+.22*(grains.b-.5);
        float runup=1.-smoothstep(-.4,.53+tide*.49,u-.08);
        float rush=sin(3.1*d-2.73*uTime+1.77*bands.g+W.x*2.)*.5+.5;
        float lace=.416*streak.a+.316*grains.r+.268*bands.r;
        float froth=exp2(-.932*max(u,0.)/(1.+.36*rainfall))*(1.05+.36*rush+tide);
        float foam=smoothstep(.765,.89,lace+froth*.52);
        foam*=max(smoothstep(.55,.89,crest),smoothstep(.02,.155,froth));
        foam=max(runup*(.5+.5*grains.a),foam);
        float breaker=smoothstep(.93,1.055,crest+fleck*.24+.09*rainfall)*smoothstep(.5,.76,fleck);
        foam=max(foam,breaker);
        float fizz=froth*.205+.285*foam+.13*breaker;
        vec3 moon=frothHue();
        water+=vec3(.27,.497,.45)*fizz*moon;
        vec3 white=mix(vec3(.455,.745,.762),vec3(.918,.99,.947),sat(.15+lace*.84+tide));
        water=mix(water,white*moon*(.66+.34*shadow),sat(foam*(.57+.38*rush)));
        // Noctiluca scintillates for a moment in the disturbed foam.
        float plankton=(1.-daylight)*(1.-rainfall*.8)*(1.-snowfall*.7);
        float edge=exp2(-1.241*abs(u-.89))*(.57+.43*rush);
        water+=vec3(.025,.55,.487)*plankton*(foam*edge+.64*breaker)
            *(.25+1.4*smoothstep(.52,.774,grains.g))*(.27+.71*trench);
        water+=wake.z*moon*vec3(.343,.523,.564)*(.48+.78*grains.g);
        water=mix(water,moon*vec3(.752,.997,1.),sat(wake.w));
        gl_FragColor=vec4(water,0.);
      }
    `
  })
  const sea = new T.Mesh(geo, mat)
  sea.frustumCulled = false
  return sea
}

export function sunCamera() {
  const cam = new T.OrthographicCamera(-20, 20, 20, -20, 0.5, 91)
  cam.position.copy(v(-0.748, 0.549, -0.373).multiplyScalar(42)).y += 4
  cam.lookAt(0, 4, 0)
  cam.updateMatrixWorld()
  return cam
}
