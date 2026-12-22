import * as T from 'three'
import {height} from './world.js'
import {air,noise} from './atmosphere.js'
import {crystal,column,mark} from './marks.js'
import {kind} from './particles.js'

// Beams, swarms of bullets, rising blocks and falling lances. Bosses and the
// strong spells of the hero draw from the same few shapes.
const {sin,cos,PI,random,min,max,hypot,sqrt}=Math
const tone=(c,k=1)=>new T.Color(c).multiplyScalar(k)
const smooth=(t,a,b)=>T.MathUtils.smoothstep(t,a,b)
const pop=t=>t<=0?0:t>=1?1:1+2.7*(t-1)**3+1.7*(t-1)**2
const blend={transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor}

// A tube of light along local +Z with a white core and matter flowing outwards.
export function energy(a,b,power=1){
 return new T.ShaderMaterial({...blend,side:T.DoubleSide,defines:{OCTAVES:2},
   uniforms:{a:{value:tone(a)},b:{value:tone(b)},power:{value:power},span:{value:1},clock:air.clock},
   vertexShader:`varying vec3 n,eye;varying vec2 w;
    void main(){w=uv;n=normalize(normalMatrix*normal);vec4 m=modelViewMatrix*vec4(position,1.);eye=m.xyz;gl_Position=projectionMatrix*m;}`,
   fragmentShader:`varying vec3 n,eye;varying vec2 w;uniform vec3 a,b;uniform float power,span,clock;${noise}
    void main(){float f=abs(dot(normalize(n),normalize(eye)));
     float s=vnoise(vec2(w.x*18.,w.y*span*.9-clock*17.)),core=pow(f,7.);
     float glow=pow(f,1.6)*(.35+.9*s)+core*2.3;
     float ends=smoothstep(0.,.02,w.y)*smoothstep(1.,.9,w.y);
     gl_FragColor=vec4(mix(a,b,min(1.,core*1.6+.3*s))*glow*ends*power,.25*min(1.,power)*glow*ends);}`})
}
const tube=()=>new T.CylinderGeometry(1,1,1,14,1,true).translate(0,.5,0).rotateX(PI/2)
const crescent=()=>{
 // A blade of wind, thick in the middle and sharp at both ends.
 const pos=[],index=[],n=20
 for(let i=0;i<=n;i++){
   const t=i/n*2-1,a=t*1.18,w=.52*sqrt(max(0,1-t*t)),y=.05*(1-t*t)
   for(const [r,h] of [[1.5,0],[1.5-w,y],[1.5-w*.9,-y]])pos.push(sin(a)*r,h,cos(a)*r-1.1)
   if(i)for(const [c,d] of [[0,1],[1,2],[2,0]]){const p=(i-1)*3;index.push(p+c,p+3+c,p+3+d,p+c,p+3+d,p+d)}
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(index);return geo
}
const flat=geo=>{const g=geo.index?geo.toNonIndexed():geo,out=new T.BufferGeometry();out.setAttribute('position',g.attributes.position);return out}
const shapes={
 dart:()=>flat(new T.OctahedronGeometry(1).scale(.42,.42,1.35)),
 orb:()=>flat(new T.IcosahedronGeometry(1,1)),
 crescent,
 disc:()=>flat(new T.CylinderGeometry(1,1,.24,6)),
 spike:()=>flat(new T.ConeGeometry(.5,1,5).translate(0,.5,0)),
 block:()=>flat(new T.BoxGeometry(1,1,1).translate(0,.5,0)),
 lance:()=>flat(new T.CylinderGeometry(.24,.0,1,6).translate(0,.5,0))
}
const cache={}
export const shape=name=>cache[name]??=shapes[name]()

export function arsenal(scene,{anim,decal,pillar,dome,dust,light,ripple,remove}){
 const pose=new T.Object3D(),v=new T.Vector3()
 function many(name,n,dark,hot,power=1.4){
   const m=new T.InstancedMesh(shape(name),crystal(dark,hot,power),n)
   m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.frustumCulled=false;m.userData.shared=true
   pose.position.set(0,-99,0);pose.rotation.set(0,0,0);pose.scale.setScalar(.001);pose.updateMatrix()
   for(let i=0;i<n;i++)m.setMatrixAt(i,pose.matrix)
   return m
 }
 function put(m,i,x,y,z,sx,sy=sx,sz=sx,rx=0,ry=0,rz=0){
   pose.position.set(x,y,z);pose.rotation.set(rx,ry,rz,'YXZ');pose.scale.set(max(.001,sx),max(.001,sy),max(.001,sz))
   pose.updateMatrix();m.setMatrixAt(i,pose.matrix);m.instanceMatrix.needsUpdate=true
 }
 const hide=(m,i)=>put(m,i,0,-99,0,.001)
 function beam(color,core=0xffffff,power=1){
   const m=new T.Mesh(shape.tube??=tube(),energy(color,core,power))
   m.frustumCulled=false;m.renderOrder=6;m.userData.shared=true;scene.add(m)
   m.aim=(a,b,r)=>{
     const d=v.subVectors(b,a),len=max(.01,d.length())
     m.position.copy(a);m.rotation.set(-Math.asin(max(-1,min(1,d.y/len))),Math.atan2(d.x,d.z),0,'YXZ')
     m.scale.set(r,r,len);m.material.uniforms.span.value=len
   }
   return m
 }
 // One shot of light between two points.
 function ray(from,to,color,{r=.4,time=.32,core=0xffffff,power=1.5}={}){
   const m=beam(color,core,power);m.aim(from,to,r)
   anim(m,time,u=>{const k=(1-u)**1.5;m.scale.x=m.scale.y=r*(.25+.9*k)*(1+.25*sin(u*60));m.material.uniforms.power.value=power*k})
   return m
 }
 const above=(o,y)=>new T.Vector3(o.x,height(o.x,o.z)+y,o.z)

 // Blocks or spikes break out of the ground, stand for a moment and sink.
 function grow(list,{name='spike',dark=0x2c0c22,hot=0xff5a2c,time=1.1,power=1.2}={}){
   if(!list.length)return
   const m=many(name,list.length,dark,hot,power);scene.add(m)
   anim(m,time,u=>list.forEach((s,j)=>{
     const t=u*time-(s.delay||0),up=pop(t/.13)*(1-smooth(t,time*.62-(s.delay||0)*.5,time*.98-(s.delay||0)))
     put(m,j,s.x,height(s.x,s.z)-.08,s.z,s.w*(.4+.6*up),s.h*up,s.w*(.4+.6*up),s.rx||0,s.ry||0,s.rz||0)
   }))
 }
 // Thrown matter follows an arc and trails light until it lands.
 function lob(list,{name='orb',dark=0x7a1a08,hot=0xffb040,size=.5,trail=0xff7a30,sort=kind.ember,power=2.2}={}){
   const m=many(name,list.length,dark,hot,power),total=max(...list.map(s=>s.delay+s.time));scene.add(m)
   let last=0
   anim(m,total,u=>{
     const now=u*total,step=now-last;last=now
     list.forEach((s,j)=>{
       const t=(now-s.delay)/s.time
       if(t<0||t>=1)return hide(m,j)
       const y0=s.from.y,y1=height(s.to.x,s.to.z)+.2,x=s.from.x+(s.to.x-s.from.x)*t,z=s.from.z+(s.to.z-s.from.z)*t
       const y=y0+(y1-y0)*t+4*(s.rise??4)*t*(1-t),k=(s.size||size)*min(1,t*8)
       put(m,j,x,y,z,k,k,k,now*7+j,now*5,0)
       for(let q=dust.many(90)*step;q>0;q--)if(q>=1||random()<q)
         dust.put(x+(random()-.5)*k,y+(random()-.5)*k,z+(random()-.5)*k,(random()-.5)*1.4,random(),(random()-.5)*1.4,.35+random()*.3,.1+.14*k,random()<.6?trail:hot,random()<.5?sort:kind.glow,{power:2,drag:1})
     })
   })
 }
 // Lances of light fall from the sky, stand in the ground and fade.
 function lances(list,{dark=0x0c5a48,hot=0xa8fff0,glow=0x55ffd1}={}){
   const m=many('lance',list.length,dark,hot,1.9),total=max(...list.map(s=>s.delay))+.95,done=new Set();scene.add(m)
   anim(m,total,u=>list.forEach((s,j)=>{
     const t=u*total-s.delay,fall=.17,len=s.len||5,w=s.w||1
     if(t<0)return hide(m,j)
     const o=s.target||s,x=done.has(j)?s.x:s.x=o.x,z=done.has(j)?s.z:s.z=o.z,y=height(x,z)
     const k=min(1,t/fall),out=1-smooth(t,.6,.92)
     put(m,j,x+(1-k)*3,y-.35+(1-k)*17,z+(1-k)*2,w*out,len*(.4+.6*out),w*out,0,j,-.17*(1-k)-.05*sin(j*7))
     if(k<1){for(let q=0;q<2;q++)dust.put(x+(1-k)*3+(random()-.5)*w,y+(1-k)*17+random()*len,z+(1-k)*2+(random()-.5)*w,0,3,0,.3,.09,random()<.6?glow:0xffffff,kind.streak,{power:2.6})}
     else if(!done.has(j)){
       done.add(j)
       decal({x,z},1.9*w,mark.hex,glow,0xffffff,.8,{power:1.5,lift:.13});decal({x,z},2.4*w,mark.crack,glow,0x0c3a34,.7)
       pillar({x,z},glow,0xffffff,.55*w,7,.5,.8);light({x,z},glow,34*w,.25,1.4)
       for(let q=0,n=dust.many(10*w);q<n;q++)dust.put(x,y+.2,z,(random()-.5)*9,2+random()*7,(random()-.5)*9,.55,.11,q%2?glow:0xffffff,q%3?kind.hex:kind.streak,{power:2.4,gravity:11,drag:.8})
       s.hit?.(o)
     }
   }))
 }
 // Bolts leave in all directions and bend into their targets at a set time.
 function salvo(from,list,{dark=0xc4560c,hot=0xffe08a,glow=0xffa721,time=.5}={}){
   const m=many('dart',list.length,dark,hot,2.6),total=max(...list.map(s=>s.delay))+time+.02,done=new Set(),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),q=new T.Vector3();scene.add(m)
   let last=0
   anim(m,total,u=>{
     const now=u*total,step=now-last;last=now
     list.forEach((s,j)=>{
       const t=(now-s.delay)/time
       if(t<0||done.has(j))return hide(m,j)
       const o=s.target
       a.set(from.x,height(from.x,from.z)+(from.y??2.6),from.z);c.set(o.x,height(o.x,o.z)+(s.aim??1),o.z)
       b.copy(a).lerp(c,.35);b.x+=sin(s.turn)*s.wide;b.z+=cos(s.turn)*s.wide;b.y+=s.rise
       const at=k=>{const e=1-k;return q.set(e*e*a.x+2*e*k*b.x+k*k*c.x,e*e*a.y+2*e*k*b.y+k*k*c.y,e*e*a.z+2*e*k*b.z+k*k*c.z)}
       if(t>=1){
         done.add(j);hide(m,j)
         dust.put(c.x,c.y,c.z,0,0,0,.2,1.5,glow,kind.flare,{power:1.7});dust.put(c.x,c.y,c.z,0,0,0,.3,1.2,glow,kind.bubble,{power:1.3})
         for(let w=0,n=dust.many(5);w<n;w++)dust.put(c.x,c.y,c.z,(random()-.5)*10,random()*6,(random()-.5)*10,.35,.07,w%2?glow:0xffffff,kind.streak,{power:3,gravity:8,drag:2})
         s.hit?.(o);return
       }
       const k=t*t*(1.6-.6*t);at(min(1,k+.02));const nx=q.x,ny=q.y,nz=q.z;at(k)
       const dx=nx-q.x,dy=ny-q.y,dz=nz-q.z
       put(m,j,q.x,q.y,q.z,.31,.31,.4,-Math.atan2(dy,hypot(dx,dz)),Math.atan2(dx,dz))
       for(let w=dust.many(95)*step;w>0;w--)if(w>=1||random()<w)dust.put(q.x,q.y,q.z,(random()-.5)*.6,(random()-.5)*.6,(random()-.5)*.6,.34+random()*.22,.19,random()<.65?glow:0xfff4c8,kind.glow,{power:2.4})
     })
   })
 }
 // The heavy landing of a body or a hammer.
 function slam(o,color,hot,size=1,sort=kind.ember,soil=0x6a5a62){
   const y=height(o.x,o.z)
   decal(o,4.4*size,mark.crack,color,0x24121c,1.7,{power:1.3,lift:.12});decal(o,5.4*size,mark.shock,hot,color,.55,{power:1.2,lift:.14})
   pillar(o,color,hot,1.15*size,7*size,.55,.9);dome(o,color,hot,3.6*size,.42,0,.6);light(o,color,90*size,.4,2);ripple(o,.6,.04*size,1.7,.6)
   dust.put(o.x,y+.8,o.z,0,0,0,.28,3.6*size,hot,kind.flare,{power:1.6})
   for(let j=0,n=dust.many(34*size);j<n;j++){
     const a=j*2.4,s=5+random()*8*size
     dust.put(o.x+sin(a)*.6,y+.15,o.z+cos(a)*.6,sin(a)*s,1+random()*8,cos(a)*s,.5+random()*.5,j%3?.08:.17,j%2?hot:color,j%3?sort:kind.shard,{power:2.2,gravity:13,drag:1.1})
     if(j%2)dust.put(o.x+sin(a),y+.2,o.z+cos(a),sin(a)*s*.7,.6+random(),cos(a)*s*.7,.7+random()*.5,.6+random()*.6,soil,kind.smoke,{power:.9,drag:2.4})
   }
 }
 // A wall of light that runs outwards. The caller moves it.
 function crest(color,hot){
   const g=new T.Group(),wall=new T.Mesh(new T.CylinderGeometry(1,1,1,56,1,true).translate(0,.5,0),column(color,hot,1.6))
   const line=new T.Mesh(new T.RingGeometry(.955,1,64).rotateX(-PI/2),new T.MeshBasicMaterial({color:tone(hot,1.7),transparent:true,opacity:.95,side:T.DoubleSide,depthWrite:false}))
   line.position.y=.12;wall.renderOrder=5;wall.frustumCulled=line.frustumCulled=false;g.add(wall,line);scene.add(g)
   g.widen=(r,fade)=>{wall.scale.set(r,1.25,r);line.scale.set(r,1,r);wall.material.uniforms.u.value=.12+.6*fade;line.material.opacity=.95*(1-fade)}
   return g
 }
 // Prototypes keep each shader ready. They stay hidden.
 const keep=new T.Group();keep.visible=false;keep.name='Shaders'
 keep.add(new T.Mesh(shape.tube??=tube(),energy(0,0)),many('spike',1,0,0),many('crescent',1,0,0),new T.Mesh(new T.CylinderGeometry(1,1,1,8,1,true),column(0,0,1)),
   new T.Mesh(new T.RingGeometry(.9,1,8),new T.MeshBasicMaterial({transparent:true,side:T.DoubleSide,depthWrite:false})))
 scene.add(keep)
 return {laser:beam,ray,grow,lob,lances,salvo,slam,crest,many,put,hide,above}
}
