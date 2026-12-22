import * as T from 'three'
import {height} from './world.js'
import {air,breathe,noise} from './atmosphere.js'

// Glowing drawings on the ground, light columns, domes, bolts and crystals.
// Every family keeps one prototype alive so its shader program is never rebuilt.
export const mark={shock:0,seal:1,crack:2,hex:3,lattice:4,dial:5,swirl:6}
const {sin,cos,PI,random}=Math
const tone=(c,k=1)=>new T.Color(c).multiplyScalar(k)
const pattern=`varying vec2 p;uniform vec3 a,b;uniform float u,kind,seed,power,size,clock;
 ${noise}
 float line(float d,float w){return smoothstep(w,0.,abs(d));}
 mat2 turn(float t){return mat2(cos(t),sin(t),-sin(t),cos(t));}
 vec4 hexagons(vec2 q){
  const vec2 s=vec2(1.,1.7320508);
  vec4 id=floor(vec4(q,q-vec2(.5,1.))/s.xyxy)+.5;
  vec4 h=vec4(q-id.xy*s,q-(id.zw+.5)*s);
  return dot(h.xy,h.xy)<dot(h.zw,h.zw)?vec4(h.xy,id.xy*s):vec4(h.zw,(id.zw+.5)*s);
 }
 void main(){
  float r=length(p),th=atan(p.y,p.x),glow=0.,cover=0.,fade=1.;vec3 c=a;
  if(r>1.)discard;
  if(kind<.5){
   float front=.97*(1.-(1.-u)*(1.-u))+.02;
   float n=vnoise(p/max(r,.01)*3.4+vec2(r*5.-u*3.,seed));
   float tail=smoothstep(front-.4,front,r)*step(r,front);
   glow=pow(tail,3.)*(.2+.85*n)+1.9*line(r-front,.016+.03*(1.-u));
   c=mix(b,a,tail*tail);fade=pow(max(0.,1.-u),1.25);
  }else if(kind<1.5){
   vec2 q=turn(u*2.1+seed)*p,o=turn(-u*3.)*p;
   glow=line(r-.95,.014)+.5*line(r-.89,.008)+line(r-.6,.012)+.4*line(r-.3,.01);
   float e=-1.,f=-1.;
   for(int i=0;i<3;i++){float k=float(i)*2.0944;vec2 d=vec2(cos(k),sin(k));e=max(e,dot(q,d));f=max(f,dot(q,-d));}
   glow+=(line(e-.3,.012)+line(f-.3,.012))*step(r,.605);
   float t=atan(o.y,o.x)/6.28318+.5,cell=floor(t*30.),slot=floor((r-.65)*26.);
   if(r>.65&&r<.85)glow+=step(.46,hash(vec2(cell+seed,slot)))*line(fract(t*30.)-.5,.4)*.8;
   glow*=step(fract(th/6.28318+.5+seed),u*7.);glow+=.1*(1.-r);
   c=mix(a,b,step(.62,r)*.8);fade=1.-smoothstep(.62,1.,u);
  }else if(kind<2.5){
   float w=vnoise(p*4.+seed),ray=abs(fract(th/6.28318*9.+w*.9+seed)-.5);
   float n=abs(vnoise(p*7.+seed)-.5),reach=smoothstep(0.,.13,u);
   glow=(smoothstep(.1*(1.-r)+.012,0.,ray)*1.5+smoothstep(.05,0.,n)*.7)*smoothstep(reach,reach*.45,r);
   glow+=pow(max(0.,1.-r),3.)*1.1*(1.-smoothstep(0.,.35,u));
   cover=.55*smoothstep(1.,.25,r+.25*w)*reach;c=mix(b,a,(1.-u)*(1.-r));fade=pow(max(0.,1.-u),1.4);
  }else if(kind<3.5){
   vec4 h=hexagons(p*size*.8);vec2 g=abs(h.xy);float edge=max(g.x,dot(g,vec2(.5,.8660254)));
   float far=length(h.zw)/(size*.8),wave=exp(-sq((far-u*1.2)*5.)),late=smoothstep(far,far+.12,u*1.2);
   glow=smoothstep(.40,.49,edge)*(wave*2.+.3*late)+wave*.42*(.3+hash(h.zw+seed))+late*.12*step(.8,hash(h.zw+seed+floor(clock*6.)));
   c=mix(a,b,wave);fade=(1.-smoothstep(.55,1.,u))*smoothstep(1.,.82,r);
  }else if(kind<4.5){
   vec2 q=p*size*.55,i=floor(q+.5),f=q-i;
   float far=length(i)/(size*.55),wave=exp(-sq((far-u*1.2)*4.6)),late=smoothstep(far,far+.1,u*1.2);
   float d=abs(f.x)+abs(f.y);
   glow=line(d-.47,.045)*(wave*2.+.35*late)+smoothstep(.13,0.,length(f))*(wave*2.4+.5*late);
   vec2 e=abs(f)-.5;glow+=smoothstep(.12,.03,length(e))*(wave*1.6+.3*late)+step(d,.47)*wave*.35;
   c=mix(a,b,smoothstep(.2,0.,length(f))+wave*.4);fade=(1.-smoothstep(.6,1.,u))*smoothstep(1.,.85,r);
  }else if(kind<5.5){
   float t=th/6.28318+.5+u*.35,m=abs(fract(t*60.)-.5),k=abs(fract(t*12.)-.5);
   glow=line(r-.96,.014)+.6*line(r-.72,.009)+.4*line(r-.36,.008);
   glow+=smoothstep(.36,.44,m)*step(.89,r)*step(r,.95)+smoothstep(.42,.47,k)*step(.77,r)*step(r,.95)*1.5;
   vec2 q=turn(u*u*14.+seed)*p,s=turn(u*u*3.4+seed+1.)*p;
   glow+=2.*smoothstep(.022*(1.1-q.y),0.,abs(q.x))*step(0.,q.y)*step(q.y,.82);
   glow+=2.*smoothstep(.034*(1.1-s.y),0.,abs(s.x))*step(0.,s.y)*step(s.y,.54);
   float sweep=fract(-atan(q.x,q.y)/6.28318);glow+=.5*pow(sweep,5.)*step(r,.88);
   c=mix(a,b,step(.76,r));fade=smoothstep(0.,.07,u)*(1.-smoothstep(.72,1.,u));
  }else{
   float s=fract(th/6.28318*3.+log(r+.06)*1.25+clock*.55+seed),n=vnoise(p*5.+clock);
   glow=pow(s,3.)*smoothstep(1.,.55,r)*smoothstep(.02,.2,r)*(.5+n)*1.5+pow(max(0.,1.-r*1.5),3.)*1.5+.7*line(r-.93,.03);
   c=mix(a,b,pow(s,2.)*(1.-r));cover=.32*smoothstep(1.,.7,r);fade=smoothstep(0.,.12,u)*(1.-smoothstep(.7,1.,u));
  }
  glow=glow/(1.+.38*glow);
  gl_FragColor=vec4(c*glow*fade*power*.72,min(1.,cover*fade+.22*glow*fade));
 }`
const blend={transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor}
export function drawing(kind,a,b,power=1,size=1){
 return new T.ShaderMaterial({...blend,side:T.DoubleSide,defines:{OCTAVES:2},polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,
   uniforms:{a:{value:tone(a)},b:{value:tone(b)},u:{value:0},kind:{value:kind},seed:{value:random()},power:{value:power},size:{value:size},clock:air.clock},
   vertexShader:'attribute vec2 place;varying vec2 p;void main(){p=place;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:pattern})
}
// A vertical disc for the portal, with the same pattern coordinates.
export function disc(radius){
 const geo=new T.CircleGeometry(radius,40),v=geo.attributes.position,place=new Float32Array(v.count*2)
 for(let i=0;i<v.count;i++){place[i*2]=v.getX(i)/radius;place[i*2+1]=v.getY(i)/radius}
 geo.setAttribute('place',new T.BufferAttribute(place,2))
 return geo
}
// Follow the height field so that a wide circle does not cut through a slope.
function carpet(x,z,r,lift){
 const rows=Math.max(3,Math.min(10,Math.round(r/1.3))),n=Math.max(20,Math.min(48,Math.round(12+r*4)))
 const pos=[0,lift,0],place=[0,0],index=[],base=height(x,z)
 for(let i=1;i<=rows;i++)for(let j=0;j<n;j++){
   const k=i/rows,a=j*2*PI/n,dx=cos(a)*r*k,dz=sin(a)*r*k
   pos.push(dx,height(x+dx,z+dz)-base+lift,dz);place.push(cos(a)*k,sin(a)*k)
 }
 for(let j=0;j<n;j++){
   const e=(j+1)%n
   index.push(0,1+j,1+e)
   for(let i=0;i<rows-1;i++){const o=1+i*n;index.push(o+j,o+n+j,o+n+e,o+j,o+n+e,o+e)}
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('place',new T.Float32BufferAttribute(place,2));geo.setIndex(index)
 return geo
}
const facing=`varying vec3 n,eye;varying vec2 w;
 void main(){w=uv;n=normalize(normalMatrix*normal);vec4 m=modelViewMatrix*vec4(position,1.);eye=m.xyz;gl_Position=projectionMatrix*m;}`
export function column(a,b,power){
 return new T.ShaderMaterial({...blend,side:T.DoubleSide,defines:{OCTAVES:2},
   uniforms:{a:{value:tone(a)},b:{value:tone(b)},u:{value:0},power:{value:power},clock:air.clock},vertexShader:facing,
   fragmentShader:`varying vec3 n,eye;varying vec2 w;uniform vec3 a,b;uniform float u,power,clock;${noise}
    void main(){float soft=pow(abs(dot(normalize(n),normalize(eye))),1.7);
     float s=vnoise(vec2(w.x*26.,w.y*2.4-clock*4.5)),t=vnoise(vec2(w.x*61.,w.y*5.-clock*7.));
     float glow=(.25+s*.9+.8*smoothstep(.7,.95,t))*soft*pow(max(0.,1.-w.y),1.5)*smoothstep(0.,.03,w.y);
     float fade=smoothstep(0.,.1,u)*pow(max(0.,1.-u),1.2);
     gl_FragColor=vec4(mix(b,a,s)*glow*fade*power*.55,.12*glow*fade);}`})
}
function shell(a,b,power){
 return new T.ShaderMaterial({...blend,side:T.DoubleSide,defines:{OCTAVES:2},
   uniforms:{a:{value:tone(a)},b:{value:tone(b)},u:{value:0},power:{value:power},cells:{value:0},clock:air.clock},
   vertexShader:facing,
   fragmentShader:`varying vec3 n,eye;varying vec2 w;uniform vec3 a,b;uniform float u,power,cells,clock;${noise}
    void main(){float rim=pow(max(0.,1.-abs(dot(normalize(n),normalize(eye)))),2.6),glow=rim*.95;
     if(cells>0.){
      vec2 q=vec2(w.x*cells*2.,w.y*cells*.8);const vec2 s=vec2(1.,1.7320508);
      vec4 id=floor(vec4(q,q-vec2(.5,1.))/s.xyxy)+.5,h=vec4(q-id.xy*s,q-(id.zw+.5)*s);
      vec2 g=dot(h.xy,h.xy)<dot(h.zw,h.zw)?h.xy:h.zw,cell=q-g;g=abs(g);
      float edge=smoothstep(.41,.49,max(g.x,dot(g,vec2(.5,.8660254))));
      float scan=exp(-sq((w.y-fract(u*2.2)*1.2+.1)*9.));
      glow+=edge*(.16+rim*.8+scan*1.5)+scan*.12+.3*step(.93,hash(floor(cell*7.)+floor(clock*5.)))*(.3+rim);
     }
     gl_FragColor=vec4(mix(a,b,rim*.5)*glow*power*.5*smoothstep(0.,.08,u)*(1.-smoothstep(.45,1.,u)),0.);}`})
}
// Faceted solids that glow from the inside. They ignore scene lights and fog.
export function crystal(dark,hot,power=1){
 return new T.ShaderMaterial({uniforms:{a:{value:tone(dark)},b:{value:tone(hot)},power:{value:power}},
   vertexShader:`varying vec3 eye;varying float h;
    void main(){h=position.y;vec4 q=vec4(position,1.);
     #ifdef USE_INSTANCING
      q=instanceMatrix*q;
     #endif
     q=modelViewMatrix*q;eye=q.xyz;gl_Position=projectionMatrix*q;}`,
   fragmentShader:`varying vec3 eye;varying float h;uniform vec3 a,b;uniform float power;
    void main(){vec3 n=normalize(cross(dFdx(eye),dFdy(eye)));
     float lit=.34+.66*max(dot(n,normalize(vec3(-.35,.8,.5))),0.),rim=pow(max(0.,1.-abs(dot(n,normalize(eye)))),2.2);
     float k=smoothstep(.05,1.,h);
     gl_FragColor=vec4((mix(a,b,k*k)*lit*1.35+b*(rim*.7+k*k*k*.55))*power,1.);}`})
}
// Danger zones keep their colour. Moving bands and a lit border show the shape.
export function caution(mat,w,l=0){
 const span={value:new T.Vector2(w,l)}
 mat.onBeforeCompile=shader=>{
   breathe(shader);shader.uniforms.span=span;shader.uniforms.clock=air.clock
   shader.vertexShader='varying vec2 zone;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n zone=uv*2.-1.;')
   shader.fragmentShader='varying vec2 zone;uniform vec2 span;uniform float clock;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec2 gap=(1.-abs(zone))*span*.5;
    float edge=span.y>0.?min(gap.x,gap.y):(1.-length(zone))*span.x;
    float way=span.y>0.?(zone.x*span.x+zone.y*span.y)*.42:length(zone)*span.x*.75;
    float band=smoothstep(.42,.5,abs(fract(way-clock*1.3)-.5)*2.*.75);
    float rim=smoothstep(.17,.03,edge)*step(0.,edge);
    diffuseColor.a*=.72+.55*band+.5*smoothstep(1.2,0.,edge);
    diffuseColor.a=mix(diffuseColor.a,min(1.,opacity*3.4),rim);
    diffuseColor.rgb*=1.+2.1*rim+.35*band;`)
 }
 mat.customProgramCacheKey=()=>'caution'
 return mat
}
export function marks(scene,anim){
 function decal(o,r,kind,a,b,time,{power=1,lift=.07,delay=0}={}){
   const m=new T.Mesh(carpet(o.x,o.z,r,lift),drawing(kind,a,b,power,r))
   m.position.set(o.x,height(o.x,o.z),o.z);m.renderOrder=3;m.visible=!delay;scene.add(m)
   const total=time+delay,v=m.material.uniforms.u
   anim(m,total,k=>{const t=k*total-delay;m.visible=t>=0;v.value=Math.max(0,t/time)})
   return m
 }
 function pillar(o,a,b,r,h,time,power=1){
   const geo=new T.CylinderGeometry(r*.82,r,h,28,1,true).translate(0,h/2,0),m=new T.Mesh(geo,column(a,b,power))
   m.position.set(o.x,height(o.x,o.z)+(o.y||0),o.z);m.renderOrder=5;m.frustumCulled=false;scene.add(m)
   anim(m,time,u=>{m.material.uniforms.u.value=u;m.scale.x=m.scale.z=.55+.6*Math.sqrt(u)})
   return m
 }
 function dome(o,a,b,r,time,cells=0,power=1){
   const half=cells>0,geo=new T.SphereGeometry(1,40,half?16:24,0,2*PI,0,half?PI/2:PI),m=new T.Mesh(geo,shell(a,b,power))
   m.material.uniforms.cells.value=cells
   m.position.set(o.x,height(o.x,o.z)+(o.y||0),o.z);m.renderOrder=5;m.frustumCulled=false;scene.add(m)
   anim(m,time,u=>{m.material.uniforms.u.value=u;m.scale.setScalar(Math.max(.01,r*(1-(1-u)**3)))})
   return m
 }
 // Two rebuilt paths alternate while the bolt lives.
 function bolt(from,to,color,width=.05,time=.34,forks=2){
   const group=new T.Group(),mat=new T.MeshBasicMaterial({color:tone(color,2.6),transparent:true,depthWrite:false,fog:false})
   const v=new T.Vector3(),x=new T.Vector3(),y=new T.Vector3(),up=new T.Vector3(0,1,0)
   for(let k=0;k<2;k++){
     const pos=[],index=[]
     function path(a,b,w,n,level){
       const span=a.distanceTo(b),dir=b.clone().sub(a).normalize()
       x.crossVectors(dir,Math.abs(dir.y)>.9?v.set(1,0,0):up).normalize();y.crossVectors(dir,x)
       const X=x.clone(),Y=y.clone(),start=pos.length/3,points=[]
       for(let i=0;i<=n;i++){
         const t=i/n,j=span*.085*Math.min(1,sin(t*PI)*2.2),q=a.clone().lerp(b,t).addScaledVector(X,(random()-.5)*2*j).addScaledVector(Y,(random()-.5)*2*j)
         points.push(q);const s=w*(level?1-t:.6+.4*sin(t*PI))+.004
         for(let c=0;c<3;c++){const e=c*2.0944;pos.push(...v.copy(q).addScaledVector(X,cos(e)*s).addScaledVector(Y,sin(e)*s).toArray())}
         if(i)for(let c=0;c<3;c++){const p=start+(i-1)*3,d=(c+1)%3;index.push(p+c,p+3+c,p+3+d,p+c,p+3+d,p+d)}
       }
       if(!level)for(let f=0;f<forks;f++){
         const q=points[2+Math.floor(random()*(n-3))],e=q.clone().addScaledVector(dir,span*(.16+.16*random())).addScaledVector(X,(random()-.5)*span*.36).addScaledVector(Y,(random()-.5)*span*.36)
         path(q,e,w*.5,4,1)
       }
     }
     path(from,to,width,Math.max(6,Math.min(16,Math.round(from.distanceTo(to)*1.6))),0)
     const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(index)
     const m=new T.Mesh(geo,k?mat.clone():mat);m.frustumCulled=false;m.renderOrder=6;group.add(m)
   }
   scene.add(group)
   anim(group,time,u=>{
     const k=Math.floor(u*7)%2
     group.children.forEach((m,i)=>{m.visible=i===k;m.material.opacity=1-u*u})
   })
 }
 // Kept in the scene, hidden, so the first real use never waits for a compiler.
 // Programs also depend on the attributes of a shape, so real shapes are used.
 const keep=new T.Group();keep.visible=false;keep.name='Shaders'
 const thread=new T.BufferGeometry();thread.setAttribute('position',new T.Float32BufferAttribute([0,0,0,0,1,0,1,0,0],3))
 keep.add(new T.Mesh(thread,new T.MeshBasicMaterial({transparent:true,depthWrite:false,fog:false})),new T.Mesh(carpet(0,0,1,0),drawing(0,0,0)),new T.Mesh(disc(1),drawing(0,0,0)),new T.Mesh(new T.PlaneGeometry(),column(0,0,1)),new T.Mesh(new T.PlaneGeometry(),shell(0,0,1)))
 scene.add(keep)
 return {decal,pillar,dome,bolt}
}
