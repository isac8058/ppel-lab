import * as T from 'three'

// One set of uniforms is shared by every material in the outdoor scenes.
// The frame loop writes them once and all shaders read the same air.
export const air={
 clock:{value:0},sunView:{value:new T.Vector3(0,0,-1)},sunHaze:{value:new T.Color(0,0,0)},
 rim:{value:new T.Color(0,0,0)},hero:{value:new T.Vector3()},shade:{value:0},
 life:{value:1},wave:{value:new T.Vector3(0,0,999)},vein:{value:1}
}
export const sunDirection=new T.Vector3(.56,.27,-1).normalize()
const share=(shader,...names)=>{for(const n of names)shader.uniforms[n]=air[n]}
export const breathe=shader=>share(shader,'sunView','sunHaze')

// Low mist hugs the road and thins with height. It warms towards the sun.
T.ShaderChunk.fog_pars_vertex='#ifdef USE_FOG\n varying float vFogDepth;varying vec3 vFogRay;\n#endif'
T.ShaderChunk.fog_vertex='#ifdef USE_FOG\n vFogDepth=-mvPosition.z;vFogRay=mvPosition.xyz;\n#endif'
T.ShaderChunk.fog_pars_fragment=`#ifdef USE_FOG
 uniform vec3 fogColor;varying float vFogDepth;varying vec3 vFogRay;
 uniform vec3 sunView;uniform vec3 sunHaze;
 #ifdef FOG_EXP2
  uniform float fogDensity;
 #else
  uniform float fogNear;uniform float fogFar;
 #endif
#endif`
T.ShaderChunk.fog_fragment=`#ifdef USE_FOG
 #ifdef FOG_EXP2
  float fogRise=cameraPosition.y+dot(vFogRay,vec3(viewMatrix[1][0],viewMatrix[1][1],viewMatrix[1][2]));
  float fogThick=mix(1.22,.5,smoothstep(-.5,15.,fogRise));
  float fogFactor=1.-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth*fogThick);
 #else
  float fogFactor=smoothstep(fogNear,fogFar,vFogDepth);
 #endif
 float fogSun=max(dot(normalize(vFogRay),sunView),0.);
 gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor+sunHaze*(fogSun*fogSun*.35+pow(fogSun,9.)),fogFactor);
#endif`
// Materials without their own patch still receive the shared sun.
T.Material.prototype.onBeforeCompile=breathe

export const noise=`
 float sq(float x){return x*x;}
 float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
 float vnoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
 float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<OCTAVES;i++){s+=a*vnoise(p);p=p*2.03+17.3;a*=.5;}return s;}`

// The landscape shares a painted ground, drifting cloud shade and a sunlit rim.
// Grass and leaves add wind. The colour wave of a restored land starts at its boss.
export function landscape(mat,{floor=false,wind=0,fade=false,wild=false}={}){
 mat.onBeforeCompile=shader=>{
   share(shader,'clock','sunView','sunHaze','rim','hero','shade','life','wave')
   shader.vertexShader='uniform float clock;uniform vec3 hero;varying vec3 spot;\n'+
     (fade?'attribute float faded;varying float veil;\n':'')+
     shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+(fade?' veil=faded;':''))
     .replace('#include <project_vertex>',`
      vec4 mvPosition=vec4(transformed,1.);
      #ifdef USE_INSTANCING
       mvPosition=instanceMatrix*mvPosition;
      #endif
      ${wind?`
       vec3 root=instanceMatrix[3].xyz;
       float bend=${wind===1?'max(0.,mvPosition.y-root.y+.12)':'.22'};
       float gust=sin(clock*1.55+root.x*.36+root.z*.29)*.6+sin(clock*3.7+root.x*1.3-root.z*.9)*.4;
       mvPosition.x+=gust*bend*${wind===1?'.3':'.42'};mvPosition.z+=gust*bend*.17;
       ${wind===1?`vec2 away=mvPosition.xz-hero.xz;float near=length(away);
       mvPosition.xz+=away/max(near,.05)*bend*1.15*(1.-smoothstep(.15,1.35,near));`:''}`:''}
      spot=mvPosition.xyz;
      mvPosition=modelViewMatrix*mvPosition;
      gl_Position=projectionMatrix*mvPosition;`)
   shader.fragmentShader=`#define OCTAVES 2
    uniform float clock,shade,life;uniform vec3 rim,wave;varying vec3 spot;
    ${fade?'varying float veil;':''}${noise}\n`+shader.fragmentShader
     .replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\n'+(fade?
      'if(veil>.5&&fract(dot(floor(gl_FragCoord.xy),vec2(.5,.25)))>.24)discard;':''))
     .replace('#include <color_fragment>',`#include <color_fragment>
      ${floor?`
       float grain=vnoise(spot.xz*vec2(3.1,1.7)),patches=vnoise(spot.xz*.41+7.);
       float fleck=smoothstep(.76,.9,vnoise(spot.xz*7.3));
       diffuseColor.rgb*=.87+.17*grain+.13*patches+.16*fleck;`:''}
      float edge=0.;
      ${wild?`
       float span=distance(spot.xz,wave.xy);
       float healed=1.-smoothstep(wave.z-7.,wave.z,span);
       edge=exp(-sq((span-wave.z+3.)/2.4))*step(.01,life)*(1.-step(.999,life));
       float gray=dot(diffuseColor.rgb,vec3(.299,.587,.114));
       diffuseColor.rgb=mix(gray*vec3(.68,.72,.86),diffuseColor.rgb,.62+.38*healed);`:''}`)
     .replace('#include <opaque_fragment>',`
      float drift=smoothstep(.36,.66,vnoise(spot.xz*.047+vec2(clock*.021,clock*.013)));
      outgoingLight*=mix(1.,.74+.33*drift,shade);
      float skim=1.-abs(dot(normalize(normal),normalize(vViewPosition)));
      outgoingLight+=rim*(skim*skim*skim)*(.35+.65*diffuseColor.rgb);
      outgoingLight+=vec3(1.3,1.05,.55)*edge;
      #include <opaque_fragment>`)
 }
 mat.customProgramCacheKey=()=>['land',floor,wind,fade,wild].join()
 return mat
}

// Printed traces keep their own colour. A bright signal runs along them.
export function circuit(mat,pulse=true){
 mat.onBeforeCompile=shader=>{
   share(shader,'clock','sunView','sunHaze','vein')
   shader.vertexShader='attribute float faded;varying float veil;varying vec3 spot;\n'+shader.vertexShader
    .replace('#include <begin_vertex>','#include <begin_vertex>\n veil=faded;')
    .replace('#include <project_vertex>',`#include <project_vertex>
     vec4 place=vec4(transformed,1.);
     #ifdef USE_INSTANCING
      place=instanceMatrix*place;
     #endif
     spot=place.xyz;`)
   shader.fragmentShader='uniform float clock,vein;varying float veil;varying vec3 spot;\n'+shader.fragmentShader
    .replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
     if(veil>.5&&fract(dot(floor(gl_FragCoord.xy),vec2(.5,.25)))>.24)discard;`)
    .replace('#include <color_fragment>',`#include <color_fragment>
     ${pulse?`float run=fract(spot.z*.055+abs(spot.x)*.031+spot.y*.12+clock*.33);
     float head=pow(smoothstep(.62,1.,run),3.)*(1.-smoothstep(.985,1.,run));
     diffuseColor.rgb*=vein*(.6+2.1*head);`:''}`)
 }
 mat.customProgramCacheKey=()=>'circuit'+pulse
 return mat
}

export function skyDome(mobile){
 const uniforms={clock:air.clock,sunDir:{value:sunDirection},
   zenith:{value:new T.Color()},middle:{value:new T.Color()},horizon:{value:new T.Color()},
   sunTone:{value:new T.Color()},cloudLit:{value:new T.Color()},cloudDark:{value:new T.Color()},
   cover:{value:.5},stars:{value:0},aurora:{value:0}}
 const mesh=new T.Mesh(new T.SphereGeometry(380,40,24),new T.ShaderMaterial({
   side:T.BackSide,depthWrite:false,uniforms,defines:{OCTAVES:mobile?3:5},
   vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`varying vec3 d;uniform vec3 sunDir,zenith,middle,horizon,sunTone,cloudLit,cloudDark;
    uniform float clock,cover,stars,aurora;${noise}
    void main(){
     vec3 v=normalize(d);float h=v.y,s=max(dot(v,sunDir),0.);
     vec3 c=mix(horizon,middle,smoothstep(-.02,.2,h));c=mix(c,zenith,smoothstep(.13,.72,h));
     float glow=pow(s,5.)*.2+pow(s,34.)*.42+pow(s,420.)*1.6;
     float shut=0.;
     if(stars>.01&&h>0.){
      vec2 g=vec2(atan(v.x,v.z)*34.,h*62.),cell=floor(g);float r=hash(cell);
      vec2 o=fract(g)-.5-.32*(vec2(hash(cell+3.1),hash(cell+7.7))-.5);
      float twinkle=.55+.45*sin(clock*(1.4+r*3.)+r*60.);
      c+=vec3(.82,.9,1.)*stars*step(.74,r)*smoothstep(.13*r,0.,length(o))*twinkle*2.1*smoothstep(0.,.14,h);
     }
     if(aurora>.01&&h>0.){
      float x=atan(v.x,-v.z),w=fbm(vec2(x*2.6+clock*.03,clock*.04));
      float band=exp(-sq((h-.2-.17*w)*7.5))*(.45+.55*vnoise(vec2(x*26.+w*7.,clock*.35)));
      c+=mix(vec3(.05,.9,.66),vec3(.52,.24,1.),smoothstep(.16,.4,h))*band*aurora;
     }
     if(h>.004){
      vec2 q=v.xz/(h+.16)*.62+vec2(clock*.0055,clock*.002);
      float n=fbm(q),m=smoothstep(.62-cover*.32,.86-cover*.22,n)*smoothstep(.01,.15,h);
      float side=clamp(.5+(n-fbm(q+sunDir.xz*.13))*4.2,0.,1.);
      vec3 cloud=mix(cloudDark,cloudLit,side)+sunTone*pow(s,7.)*.55*(1.-m*.6);
      c=mix(c,cloud,m*.93);shut=m*.8;
     }
     c+=sunTone*glow*(1.-shut*.7);
     c+=sunTone*smoothstep(.9986,.9991,s)*5.*(1.-shut);
     // Alpha is the light that can reach the lens. The shafts read it.
     gl_FragColor=vec4(c,1.-(1.-shut)*(.22+.78*pow(s,2.5)));
     #include <colorspace_fragment>
    }`
 }))
 mesh.renderOrder=-2;mesh.frustumCulled=false
 return mesh
}

// Wading depth follows the same bank profile as the height field of the marsh.
export function lagoon(){
 const geo=new T.PlaneGeometry(130,214,1,1).rotateX(-Math.PI/2)
 const uniforms=T.UniformsUtils.merge([T.UniformsLib.fog,{deep:{value:new T.Color(0x0b5c70)},shallow:{value:new T.Color(0x2fb8ac)},sky:{value:new T.Color(0x66b8b4)}}])
 Object.assign(uniforms,{clock:air.clock,sunView:air.sunView,sunHaze:air.sunHaze,life:air.life})
 const m=new T.Mesh(geo,new T.ShaderMaterial({uniforms,fog:true,defines:{OCTAVES:3},
   vertexShader:`varying vec3 spot,eye;
    #include <fog_pars_vertex>
    void main(){spot=position;vec4 mvPosition=modelViewMatrix*vec4(position,1.);eye=mvPosition.xyz;
     gl_Position=projectionMatrix*mvPosition;
     #include <fog_vertex>
    }`,
   fragmentShader:`varying vec3 spot,eye;uniform float clock,life;uniform vec3 deep,shallow,sky;
    #include <fog_pars_fragment>
    ${noise}
    void main(){
     vec2 p=spot.xz;float t=clock*.6;
     float calm=exp(-length(eye)*.03);
     float a=fbm(p*.42+vec2(t*.22,t*.11)),b=fbm(p*.95-vec2(t*.16,t*.3)+a);
     vec2 slope=vec2(fbm(p*.95-vec2(t*.16,t*.3)+a+vec2(.35,0.)),fbm(p*.95-vec2(t*.16,t*.3)+a+vec2(0.,.35)))-b;
     float k=smoothstep(17.,24.,length(p+vec2(0.,66.)))*(1.-smoothstep(55.,61.,p.y));
     float depth=-.47+1.6*smoothstep(3.9,6.4,abs(p.x))*k;
     vec3 n=normalize(vec3(slope.x*1.5*calm,1.,slope.y*1.5*calm));
     vec3 vn=normalize((viewMatrix*vec4(n,0.)).xyz),v=normalize(eye);
     float f=pow(max(0.,1.-max(dot(-v,vn),0.)),4.);
     vec3 c=mix(shallow,deep,smoothstep(-.1,1.,depth))*(.7+.6*(b-.4)*calm);
     c=mix(c,sky*(.8+.5*(a-.4)),.05+.5*f);
     float shine=pow(max(dot(reflect(v,vn),sunView),0.),90.);
     c+=(sunHaze*3.+vec3(.45,.5,.4))*shine*2.2;
     float caustic=pow(max(0.,1.-abs(2.*fbm(p*1.35+vec2(t*.4,-t*.3))-1.)),14.);
     c+=vec3(.4,.95,.8)*caustic*calm*(.3-.16*smoothstep(.2,1.2,depth));
     float bank=1.-smoothstep(.02,.34+.1*sin(clock*1.3+p.y*.7),depth);
     c+=vec3(.75,.95,.9)*bank*smoothstep(.42,.62,vnoise(p*3.3+vec2(t*.5,t)))*.75;
     float gray=dot(c,vec3(.3,.59,.11));
     gl_FragColor=vec4(mix(gray*vec3(.72,.9,1.),c,.6+.4*life),1.);
     #include <fog_fragment>
    }`
 }))
 m.position.y=-.47
 return m
}

// Each land has a cursed and a restored mood. Every entry is a pair of those.
const c=(...v)=>v.map(h=>new T.Color(h))
export const moods={
 '-1':{zenith:c(0x1f62c4,0x1f62c4),middle:c(0x6db9ec,0x6db9ec),horizon:c(0xffdfae,0xffdfae),sun:c(0xffdc9a,0xffdc9a),
  cloudLit:c(0xfff4dc,0xfff4dc),cloudDark:c(0xb9b9d6,0xb9b9d6),fog:c(0xffe2b6,0xffe2b6),haze:c(0x7a4a1c,0x7a4a1c),
  key:c(0xffdca6,0xffdca6),sky:c(0xd5e6ff,0xd5e6ff),earth:c(0xc79a86,0xc79a86),rim:c(0x4a3c22,0x4a3c22),
  density:[.0115,.0115],light:[2.95,2.95],fill:[1.2,1.2],cover:[.5,.5],stars:[0,0],aurora:[0,0],shade:[.8,.8],rays:[.5,.5]},
 0:{zenith:c(0x2a2a62,0x2a62b4),middle:c(0x7c4a78,0x86b6dc),horizon:c(0xff9a5e,0xffd592),sun:c(0xff8a44,0xffd890),
  cloudLit:c(0xffa684,0xfff0d2),cloudDark:c(0x54386a,0xc7a9b4),fog:c(0x7d5478,0xf6cf98),haze:c(0x8a3c1c,0x80521e),
  key:c(0xffc49a,0xffdca4),sky:c(0xa8b0f4,0xdce6ff),earth:c(0x6e4a6c,0xc08a5c),rim:c(0x3c3466,0x4a3a1e),
  density:[.0205,.0145],light:[2.7,3],fill:[1.12,1.2],cover:[.78,.42],stars:[0,0],aurora:[0,0],shade:[.9,.8],rays:[.72,.55]},
 1:{zenith:c(0x0a0720,0x0d1444),middle:c(0x231648,0x2f3f90),horizon:c(0x5c3a94,0x8f8ae6),sun:c(0x9a6cff,0xa8c0ff),
  cloudLit:c(0x6a48a0,0x9a92e6),cloudDark:c(0x1a1038,0x2c2a6c),fog:c(0x2c2354,0x4a4c98),haze:c(0x7a34a0,0x6a68d0),
  key:c(0xd6d2ff,0xe8ecff),sky:c(0x8f96d8,0xb4c4f4),earth:c(0x7a3c8c,0x6c5ca8),rim:c(0x1c7494,0x2f8cb0),
  density:[.0245,.02],light:[2.1,2.6],fill:[1.36,1.6],cover:[.5,.4],stars:[1,1],aurora:[.35,.8],shade:[0,0],rays:[.3,.34]},
 2:{zenith:c(0x0f3c54,0x1f72b0),middle:c(0x2f7f86,0x74cfe0),horizon:c(0x9fd6b8,0xe6f8d0),sun:c(0xd8ffc0,0xfff0b8),
  cloudLit:c(0xb8e6d2,0xf6fff0),cloudDark:c(0x35707a,0x94c0cc),fog:c(0x5aa39c,0xb0e4d6),haze:c(0x3f6a34,0x5c6a34),
  key:c(0xe2ffd8,0xfff0c4),sky:c(0xa6e6e2,0xd2f2ff),earth:c(0x2e7468,0x68a888),rim:c(0x1e5a48,0x345a40),
  density:[.0205,.0145],light:[2.3,2.85],fill:[1.2,1.28],cover:[.66,.45],stars:[0,0],aurora:[0,0],shade:[.85,.75],rays:[.78,.6]},
 3:{zenith:c(0x060a2c,0x0a1c58),middle:c(0x1c2270,0x3450b4),horizon:c(0x8a3f9c,0xf0a08c),sun:c(0xff9c5c,0xffc484),
  cloudLit:c(0xa85ca8,0xf0b0a8),cloudDark:c(0x1a1850,0x3c3c8c),fog:c(0x33307c,0x5a6cc4),haze:c(0x86386c,0x9a5a54),
  key:c(0xc4b4ff,0xffdcc0),sky:c(0x8c9cf4,0xb8ccff),earth:c(0x453a7c,0x6a5c94),rim:c(0x583080,0x6a4c78),
  density:[.0195,.0145],light:[1.95,2.5],fill:[1.34,1.42],cover:[.52,.4],stars:[1,.8],aurora:[.28,.5],shade:[0,0],rays:[.5,.5]},
 4:{zenith:c(0x54508c,0x4c78cc),middle:c(0xb8709c,0xc4a8dc),horizon:c(0xffb09c,0xffdcc4),sun:c(0xffa088,0xffe0b0),
  cloudLit:c(0xffc8c4,0xfff2ec),cloudDark:c(0x885a88,0xd4a8c4),fog:c(0xc4809c,0xf8cccc),haze:c(0x90422c,0x885038),
  key:c(0xffc4b0,0xffe2c4),sky:c(0xd0b8f0,0xf0e0ff),earth:c(0x8a5a74,0xc08c94),rim:c(0x60304c,0x5a3a44),
  density:[.0185,.0135],light:[2.45,2.9],fill:[1.22,1.26],cover:[.64,.46],stars:[0,0],aurora:[0,0],shade:[.85,.75],rays:[.7,.58]}
}
const eye=new T.Quaternion()
export function weatherfront({zone,sky,fog,sun,hemi,cam,time,k,hero}){
 const m=moods[zone],u=sky.material.uniforms,n=name=>T.MathUtils.lerp(...m[name],k)
 const blend=(out,name)=>out.copy(m[name][0]).lerp(m[name][1],k)
 for(const [key,name] of [['zenith','zenith'],['middle','middle'],['horizon','horizon'],['sunTone','sun'],['cloudLit','cloudLit'],['cloudDark','cloudDark']])blend(u[key].value,name)
 u.cover.value=n('cover');u.stars.value=n('stars');u.aurora.value=n('aurora')
 blend(fog.color,'fog');fog.density=n('density')
 blend(sun.color,'key');sun.intensity=n('light')
 blend(hemi.color,'sky');blend(hemi.groundColor,'earth');hemi.intensity=n('fill')
 blend(air.sunHaze.value,'haze');blend(air.rim.value,'rim')
 air.shade.value=n('shade');air.clock.value=time
 air.hero.value.set(hero.x,0,hero.z)
 air.sunView.value.copy(sunDirection).applyQuaternion(eye.copy(cam.quaternion).invert())
 return n('rays')
}
