import * as T from 'three'
import {attackPower} from './data/regions.js'
import {hurt,bearing} from './combat.js'
import {caution} from './marks.js'

// The warning footprint doubles as the collision mask and the persistent noise field.
export function signature(g,e,type){
 const p=g.p,angle=e.angle,breath=type==='breath'
 const radius=breath?7:type==='noise'?6: type==='cut'?12:8
 const x=type==='noise'?p.x:e.x,z=type==='noise'?p.z:e.z
 const geo=breath?new T.CircleGeometry(radius,48,-Math.PI/2-.79,1.58):new T.CircleGeometry(radius,64)
 const mesh=g.fx.make({x,z},geo,0xff1735,.47,.099)
 mesh.rotation.set(-Math.PI/2,angle,0,'YXZ');caution(mesh.material,radius)
 const test=q=>Math.hypot(q.x-x,q.z-z)<=radius&&(!breath||Math.cos(bearing({x,z},q)-angle)>Math.cos(.79))
 const duration={breath:1.32,oblivion:1.42,veil:7,noise:9,cut:1.62}[type]
 const field={owner:e,attack:e.attack,wind:e.timer,type,mesh,x,z,angle,test,delay:e.timer,life:duration,duration,radius,unique:true}
 g.hazards.push(field)
 const line=new T.Mesh(new T.RingGeometry(radius-.12,radius,64,1,breath?-Math.PI/2-.79:0,breath?1.58:Math.PI*2),
   new T.MeshBasicMaterial({color:0xff8464,transparent:true,opacity:.94,depthWrite:false}))
 line.position.z=.02;mesh.add(line)
}
export function strike(g,h){
 const p=g.p,b=g.boss
 const color={breath:0xff854b,oblivion:0x93afff,veil:0xa6ffdf,noise:0xffc235,cut:0xff3670}[h.type]
 h.mesh.material.color.set(color);h.mesh.children[0].material.color.set(color)
 b.castName=h.type;b.showFor=2.64
 g.fx.light?.(h,color,70,.5,2.4);g.fx.ripple?.(b,1.8,.03,1.5,.7)
 if(h.type!=='breath')g.fx.ring(h,h.radius,color,.75)
 if(h.type==='breath'||h.type==='oblivion'){
   const wave=h.type==='oblivion'
   if(h.test(p)&&!p.immune){
     if(wave){
       p.mp*=.5;p.eye=p.crit=p.chain=p.immune=0;p.combo=g.stroke?.combo||0;p.forgot=3
     }else p.oxide=5
   }
   if(wave)for(const t of [.68,1.05,1.45])g.fx.ring(h,h.radius,0x9edcff,t)
 }else if(h.type==='veil')b.mist=999
 else if(h.type==='cut'&&h.test(p)&&!p.immune){p.cut=6;g.fx.ring(p,5,color,.81)}
 if(h.test(p)&&!p.immune)hurt(g,attackPower(g),bearing(b,p),.73,false,true)
 g.ui.hint(5)
}
export function decay(g,dt){
 const p=g.p
 if(p.oxide){
   const old=p.oxide
   p.oxide=Math.max(0,old-dt)
   if(Math.ceil(old)>Math.ceil(p.oxide))hurt(g,2,0,0,true)
 }
 const b=g.boss
 if(b)for(const key of ['stripped','mist','showFor'])b[key]=Math.max(0,b[key]-dt)
}
// A single instanced mesh per field draws embers, fragments, fog, interference or arcs.
export function animateField(h){
 const {type,mesh,radius:r}=h
 const t=h.duration-h.life
 const fog=type==='veil',smoke=type==='breath',noise=type==='noise',wave=type==='oblivion'
 mesh.material.opacity=fog?.11:noise?.22:.36*(1-t/h.duration)
 if(!h.particles){
   const geom=fog?new T.IcosahedronGeometry(1,1):smoke?new T.OctahedronGeometry():new T.BoxGeometry()
   const mat=new T.MeshBasicMaterial({transparent:true,depthWrite:false,opacity:fog?.105:.87})
   const m=h.particles=new T.InstancedMesh(geom,mat,fog?32:85)
   m.frustumCulled=false;mesh.add(m)
   const colors=fog?[0xc6fff0,0x8ce6e3]:smoke?[0xff5d24,0xffdf68]:noise?[0xffcb37,0xff6746]:wave?[0xd1fcff,0x72a2ff]:[0xff3860,0xffdcc2]
   for(let j=0;j<m.count;j++)m.setColorAt(j,new T.Color(colors[j%2]))
 }
 const m=h.particles,o=new T.Object3D()
 for(let j=0;j<m.count;j++){
   const u=(j*.618+t*(smoke?1.32:noise?1.81:.54))%1
   const a=smoke?.71*Math.sin(j*71):j*2.4+t*(fog?.5:.24)
   let d=r*u,y=.1+u*2
   if(fog){d=1.56+2.07*Math.sin(j*73);y=.58+1.32*(1+Math.cos(j+t));o.scale.set(2.27,1.41,.62)}
   else if(noise){d=r*(.28+.69*Math.abs(Math.cos(j*37)));o.scale.set(.22+.68*u,.064,.065)}
   else if(smoke){y=2.6*(1-u)+.54*Math.sin(j*11);o.scale.set(.08+.14*u,.43,.144)}
   else if(wave){d=r*(t*.89+j*.002)%r;o.scale.set(.18,.11,.33)}
   else {d=2+4*(.5+.5*Math.sin(j*93));y=3.9*u;o.scale.set(.065,.08,.66)}
   o.rotation.set(0,noise?0:smoke?.36:.53*Math.sin(j*33),noise?-h.angle:a)
   o.position.set(d*Math.sin(a),-d*Math.cos(a),y)
   o.updateMatrix();m.setMatrixAt(j,o.matrix)
 }
 m.instanceMatrix.needsUpdate=true
}
