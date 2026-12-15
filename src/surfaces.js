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
  return 1.97*(pool(p,vec3(-4.92,6.5,4.75),n,3.8)
             +pool(p,vec3(5.57,6.31,2.62),n,3.7)
             +pool(p,vec3(2.57,3.42,9.11),n,3.2))
    +power*(1.85*pool(p,vec3(-.21,6.93,2.76),n,3.)*(1.-smoothstep(6.92,7.096,p.y))
          +1.61*pool(p,vec3(-2.91,6.29,2.82),n,3.45)
          +1.21*pool(p,vec3(-1.72,6.23,-2.86),n,3.21)
          +pool(p,vec3(3.06,6.41,.61),n,2.5)
          +pool(p,vec3(3.06,11.9,.41),n,3.)
          +pool(p,vec3(1.2,11.9,-1.55),n,3.));
}
`

export function surface(u) {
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
    uniform float uMirror;
    void main(){
      if(uMirror>.5 && P.y<-.02) discard;
      vec3 n=normalize(N)*(gl_FrontFacing?1.:-1.);
      vec3 V=normalize(cameraPosition-P);
      float slope=sat(n.y);
      float sunlit=keyVisibility(P+n*.046)*(1.-.56*mist);
      float light=sat(.09+.91*dot(n,sun))*sunlit;
      float rim=pow(1.-sat(dot(V,n)),3.);
      vec3 p=P;
      vec2 uv=p.xz+vec2(.83,1.53)*p.y;
      vec3 color;
      if(F.z>.5) {
        // Interrupted strata; wetted skirts take a colder sky reflection.
        vec2 stone=vec2(uv.x+uv.y*.28,p.y-p.x*.28-p.z*.12);
        float cut=n2(stone*vec2(1.9,13.)+n2(uv*3.));
        float flakes=n2(uv*7.1);
        float moss=n2(uv*1.26)*.65+flakes*.35;
        vec3 albedo=C*(.83+.22*floor(cut*3.)+.13*(flakes-.5));
        albedo=mix(albedo,vec3(.51,.36,.165),.72*step(.74,moss)*step(.48,n.y)*smoothstep(.6,1.85,p.y));
        float wet=1.-smoothstep(.06,1.01,p.y-swell(p.xz).x-.34*flakes);
        float sky=sat(.44+.56*n.y);
        color=albedo*(vec3(.30,.41,.54)*sky+vec3(.71,.70,.53)*light)*(1.-wet*.34);
        color+=vec3(.044,.087,.124)*wet*(.28+rim+light);
        color+=vec3(.31,.49,.54)*pow(sat(dot(n,normalize(V+sun))),13.)*(.29+wet*.54)*sunlit;
        color+=vec3(.113,.226,.227)*exp2(-8.*abs(p.y))*(.35+.65*cut);
        color*=vec3(.48,.62,.83);
        color+=honey*spills(p,n)*.74;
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
        color=base*(env*(1.-.17*mist)+vec3(.799,.68,.483)*light+vec3(.125,.146,.162)*back);
        color+=vec3(.075,.117,.16)*(1.-base)*(.33+up*.46+rim*.53);
        color+=vec3(.16,.185,.165)*rim*sky*sunlit;
        color*=.7+.3*smoothstep(2.1,5.,p.y);
        color*=vec3(.48,.62,.83);
        color+=honey*spills(p,n)*(.49+.84*base);
        if(slope>.9 && (abs(p.y-4.75)<.011||abs(p.y-1.86)<.01)){
          float puddle=smoothstep(.44,.73,.37*salt+.63*n2(p.xz*vec2(1.6,3.14)));
          float sill=exp(-1.28*abs(p.z-2.48))*smoothstep(-5.,-4.,p.x)*(1.-smoothstep(-1.3,.66,p.x));
          color+=puddle*(vec3(.056,.092,.111)+sill*honey*.32);
          color+=puddle*honey*spills(p,n)*.74;
        }
      }
      color+=vec3(1.,.64,.25)*beamHit(p)*.95;
      float em=F.x*circuit(F.y);
      if(F.x>.0)color=C*(.384+.584*em)+.07*color;
      if(F.z<-.5) {
        float h=F.z<-1.5?p.y-12.09:p.y-6.39;
        float louver=step(.325,h)*step(.69,fract(h*13.));
        float smudge=n2(floor(uv*16.)*.43)*.115;
        color*=1.045-.253*abs(h)-.24*louver+smudge;
        color+=vec3(.105,.054,.009)*sat(.71+sin(p.x*3.+p.z*2.+uTime*.52));
      }
      gl_FragColor=vec4(color,max(uMirror,clamp(em*.44,0.,1.)));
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
        vec3 water=mix(vec3(.035,.093,.163),vec3(.099,.346,.438),sat(key*1.73-.39));
        water+=vec3(.017,.171,.131)*shallow*(.6+.4*crest);
        water=mix(water,vec3(.354,.589,.683),sat(fresnel*.47+sunlit*.086+sq(key)*.21));
        water*=.81+.19*shadow-.245*mist;
        water+=vec3(.06,.105,.11)*step(.62,key)*(.6+.4*bands.b);
        // Broken sky path. Long swells bend the broad lobe, short waves break
        // the reflection up into a handful of pale, stepped marks.
        float spec=sat(dot(v,normalize(vec3(-.71,.33,-.72))));
        float glint=pow(spec,64.)+.54*pow(spec,13.);
        water+=vec3(.33,.414,.418)*glint*shadow*(.35+.46*grains.g)*(1.-.81*mist);
        water*=vec3(.34,.49,.74);
        float amount;
        vec3 mirror=reflected(P,chop,amount);
        water=mix(water,mirror*vec3(.81,.933,1.),amount*(.38+.32*fresnel));
        float sparks=gleam(P,vec3(2.57,3.42,9.11),chop,V,.92)*1.47
          +gleam(P,vec3(-4.92,6.50,4.75),chop,V,1.31)
          +gleam(P,vec3(5.57,6.31,2.62),chop,V,1.24)
          +gleam(P,vec3(3.06,12.,-1.55),chop,V,1.85);
        float sheen=sat(dot(N,-uDir))*(.34+1.55*smoothstep(.29,.78,fleck));
        water+=honey*(sparks*1.27*power*smoothstep(.32,.77,fleck)+beamHit(P)*(.429+1.83*sheen));
        // A moving edge on the depth field swells into thin, holespun lace.
        float tide=W.x*.45+.19*sin(1.91*uTime+dot(p,vec2(.7,.33)));
        float u=d+.54*(bands.b-.5)+.61*(streak.r-.5)+.22*(grains.b-.5);
        float runup=1.-smoothstep(-.4,.53+tide*.49,u-.08);
        float rush=sin(3.1*d-2.73*uTime+1.77*bands.g+W.x*2.)*.5+.5;
        float lace=.416*streak.a+.316*grains.r+.268*bands.r;
        float froth=exp2(-.932*max(u,0.))*(1.05+.36*rush+tide);
        float foam=smoothstep(.765,.89,lace+froth*.52);
        foam*=max(smoothstep(.55,.89,crest),smoothstep(.02,.155,froth));
        foam=max(runup*(.5+.5*grains.a),foam);
        float breaker=smoothstep(.93,1.055,crest+fleck*.24)*smoothstep(.5,.76,fleck);
        foam=max(foam,breaker);
        float fizz=froth*.205+.285*foam+.13*breaker;
        water+=vec3(.27,.497,.45)*fizz;
        vec3 white=mix(vec3(.455,.745,.762),vec3(.918,.99,.947),sat(.15+lace*.84+tide));
        water=mix(water,white*vec3(.48,.68,.88)*(.66+.34*shadow),sat(foam*(.57+.38*rush)));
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
