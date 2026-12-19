import * as T from 'three'
import {dist,at,entrance,regions} from './data/regions.js'
import {height} from './world.js'
import {power,gain,maxHP,maxMP} from './player.js'
import {loot,blades} from './items.js'
export const bearing=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z)
export function aim(g,r){
 const p=g.p
 let best,score=Infinity
 for(const e of g.foes){
   if(e.hp<=0||e.boss&&!e.seen)continue
   const d=dist(e,p),a=bearing(p,e),dot=Math.max(Math.cos(p.angle-a),Math.cos(g.yaw-a))
   if(d>r||d>3&&dot<.67)continue
   if(d-dot*1.4<score){best=e;score=d-dot*1.4}
 }
 if(best)p.angle=bearing(p,best)
}
export function attack(g){
 const p=g.p
 if(p.slash||p.roll||p.dead||g.mode!=='play')return
 aim(g,4.4);p.combo=p.chain?(p.combo%3)+1:1;p.chain=.91;p.slash=.34
 g.sound.play('swing');g.fx.arc(p,blades[p.sword].color)
 for(const e of g.foes){
   const r=e.boss?4.65:3.45
   if(e.hp>0&&dist(e,p)<r&&Math.cos(bearing(p,e)-p.angle)>(p.combo===3?-.46:.09))
    damage(g,e,Math.round(power(p)*[0,1,1.13,1.59][p.combo]),p.angle)
 }
}
export const noisy=g=>g.hazards?.some(h=>h.type==='noise'&&h.delay<=0&&h.test(g.p))
export function damage(g,e,n,a,source='sword'){
 const p=g.p
 if(!e.hp||e.boss&&!e.seen)return
 if(source==='sword'){
   if(p.oxide>0)n*=.5
   if(e.kind==='king'&&!e.stripped)n*=.3
 }
 if(e.mist>0&&!p.eye)n*=.25
 if(source==='magic'&&noisy(g))n*=.5
 const crit=source!=='helper'&&p.eye>0&&Math.random()*100<p.crit
 if(crit)n*=2
 n=+n.toFixed(3);e.hp=Math.max(0,+(e.hp-n).toFixed(3));e.flash=.105
 g.sound.play('hit');g.ui.float(e,(crit?'✦ ':'')+n,'hit',e.boss?3.1:1.42);g.fx.spark(e)
 if(!e.boss)g.world.move(e,.14*Math.sin(a),.14*Math.cos(a))
 if(e.hp)return
 e.fall=0;e.state='fallen';e.lift=0;p.kills++
 if(e.boss){
   p.cleared=p.zone+1;p.portal=p.portals[p.zone]=[e.x,e.z];e.seen=false;p.oxide=p.cut=p.forgot=0
   g.hazards.forEach(h=>g.fx.remove(h.mesh));g.hazards=[]
 }else p.defeated.push(e.index)
 loot(g,e);gain(g,e.boss?100:20);g.commit()
 if(e.boss)g.ui.dialog('bossName',[g.s.defeat[p.zone]],()=>{
   g.restoring=4
   g.ui.setup();g.ui.play()
   g.ui.say(g.companion.data,g.s.victory)
   g.sound.play('unlock');g.fx.ring(e,16,0xffe786,3.4)
 })
}
export function hurt(g,n,a,push=.16,tick=false){
 const p=g.p
 if((p.immune&&!tick)||p.dead)return false
 p.hp=Math.max(0,p.hp-n);if(!tick)p.immune=.55;p.flash=.17
 g.sound.play('hit');g.ui.float(p,'−'+n,'hurt',2.26)
 g.world.move(p,push*Math.sin(a),push*Math.cos(a))
 if(!p.hp){
   p.dead=1.8;p.roll=0;p.deaths++
   g.input.reset();g.ui.toast(g.s.dead)
 }
 return true
}
export function revive(g,dt){
 const p=g.p
 p.dead=Math.max(0,p.dead-dt);p.fall=Math.min(1,(1.8-p.dead)*2.8)
 if(!p.dead){
   Object.assign(p,at(entrance),{hp:maxHP(p),mp:maxMP(p),immune:2,angle:Math.PI,fall:0,flash:0})
   g.enter(p.zone,true)
 }
}
export function effects(scene){
 let list=[]
 function remove(m){scene.remove(m);m.traverse(o=>{if(o.isInstancedMesh)o.dispose();o.geometry?.dispose();o.material?.dispose()})}
 function make(o,geo,color,opacity,h=0){
   const m=new T.Mesh(geo,new T.MeshBasicMaterial({color,opacity,transparent:true,side:T.DoubleSide,depthWrite:false}))
   m.position.set(o.x,height(o.x,o.z)+h,o.z);scene.add(m);return m
 }
 function anim(m,time,fn){list.push({m,time,total:time,fn})}
 function ring(o,r,col,t){
   const m=make(o,new T.RingGeometry(.86,1,36),col,.82,.13);m.rotation.x=-Math.PI/2
   anim(m,t,u=>{m.scale.setScalar(r*u);m.material.opacity=1-u})
 }
 function arc(o,col){
   const m=make(o,new T.RingGeometry(1.47,2.84,36,1,-1.47,2.94),o.sword?col:0xffedab,.75,1.14)
   m.rotation.order='YXZ';m.rotation.x=-Math.PI/2;m.rotation.z=-Math.PI/2
   const a=o.angle
   anim(m,.34,u=>{m.rotation.y=a+(u-.5)*(o.combo===2?-2.4:2.4);m.rotation.x=-1.57+.33*Math.cos(u*3);m.material.opacity=.75*(1-u)})
 }
 function spark(o){
   for(let j=0;j<4;j++){
     const m=make(o,new T.OctahedronGeometry(.116),j%2?0xffba35:0xfff8d3,1,1.04)
     const x=m.position.x,z=m.position.z
     anim(m,.29,u=>{m.position.x=x+Math.sin(j)*u*1.42;m.position.z=z+Math.cos(j)*u;m.position.y=1.12+height(x,z)+u*Math.sin(j*71);m.scale.setScalar(1-u)})
   }
 }
 function beam(o){
   const m=make(o,new T.CylinderGeometry(.68,1.09,8,14,1,true),0xffdc65,.56,4)
   anim(m,1.25,u=>{m.material.opacity=.68*(1-u);m.scale.x=m.scale.z=1-u*.63})
   ring(o,3.3,0xffef6e,1)
 }
 function step(dt){
   list=list.filter(a=>{a.time-=dt;if(a.time<=0){remove(a.m);return false}a.fn(1-a.time/a.total);return true})
 }
 function lightning(o){
   ring(o,6,0x8cdcff,.65)
   for(let j=0;j<7;j++){
     const x=o.x+4.7*Math.sin(j*6.28/7),z=o.z+4.7*Math.cos(j*6.28/7)
     const m=make({x,z},new T.CylinderGeometry(.048,.151,2.65,5),0xffffac,1,1.33)
     m.rotation.z=(j%2?1:-1)*.34
     const bolt=make({x,z},new T.CylinderGeometry(.047,.133,4.3,5),0xd0faff,1,4.57)
     bolt.rotation.z=-m.rotation.z*.616
     for(const v of [m,bolt])anim(v,.55,u=>v.material.opacity=1-u*u)
   }
 }
 function link(from,to,color){
   const a=new T.Vector3(from.x,height(from.x,from.z)+1.37,from.z)
   const b=new T.Vector3(to.x,height(to.x,to.z)+(to.boss?2.41:1.1),to.z)
   const m=make(from,new T.OctahedronGeometry(1),color,.96)
   m.position.lerpVectors(a,b,.5);m.lookAt(b)
   m.scale.set(.09,.09,a.distanceTo(b)/2)
   anim(m,.26,u=>{m.material.opacity=1-u;m.scale.x=m.scale.y=.1*(1-u)})
 }
 return {arc,ring,beam,spark,remove,make,step,lightning,link}
}
