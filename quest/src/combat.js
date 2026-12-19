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
 if(g.freeze||g.finishing||g.restoring||p.slash||p.roll||p.dead||g.mode!=='play')return
 aim(g,4.4);p.combo=p.chain?(p.combo%3)+1:1;p.chain=.91;p.slash=.25
 g.sound.play('swing');g.fx.arc(p,blades[p.sword].color)
 for(const e of g.foes){
   const r=(e.boss?4.65:3.45)+(p.combo===3?.59:0)
   if(e.hp>0&&dist(e,p)<r&&Math.cos(bearing(p,e)-p.angle)>(p.combo===3?-.46:.09))
    damage(g,e,power(p)*[0,1,1.13,1.5][p.combo],p.angle,'sword',false,p.perfect)
 }
 p.perfect=false
}
export function shake(g,n){
 g.trauma=Math.min(1,(g.trauma||0)+n)
}
export function roll(g){
 const p=g.p
 if(p.roll||p.immune||g.freeze||g.finishing)return
 const danger=g.hazards.some(h=>h.delay>0&&h.delay<=.15&&h.test(p))||g.foes.some(e=>{
   if(!e.hp||e.boss||e.touched&&e.state==='leap'||!['leap','ready'].includes(e.state))return false
   const wait=e.state==='ready'?e.timer:0
   const eta=wait+Math.max(0,dist(e,p)-1.58)/(['bat','drone'].includes(e.kind)?9:6)
   return eta<=.15&&eta<=(wait?wait+.415:e.timer)
 })
 g.sound.play('roll');p.roll=.45;p.immune=.69;p.slash=0
 if(danger){
   p.perfect=true;g.slow=.4;g.ui.toast(g.s.perfect);g.trail=.4;g.director?.afterimage();g.sound.play('cut')
 }
}
export function treasure(g){
 const p=g.p
 if(p.zone<0||p.chests[p.zone]||dist(p,{x:.63,z:13})>2.24)return
 p.chests[p.zone]=true;p.materials++;p.gold+=25;p.special=Math.min(1,p.special+.5)
 g.fx.ring(p,2.8,0xffcf54,.64);g.sound.play('get')
 g.ui.toast(g.s.chest+' · '+g.s.gold+' +25 · '+g.s.ore+' +1 · '+g.s.special+' +50%')
 g.commit()
}
export function stagger(g,e,amount){
 if(!e.boss||e.stagger>0||e.breaks>=2)return
 e.poise=Math.max(0,(e.poise??100)-amount)
 if(e.poise)return
 e.breaks=(e.breaks||0)+1;g.p.staggerCounts[g.p.zone]=e.breaks
 e.stagger=3;e.state='down';e.timer=3;e.walk=e.swing=0
 g.hazards=g.hazards.filter(h=>{if(h.delay<=0)return true;g.fx.remove(h.mesh);return false})
 g.fx.ring(e,4,0xffec77,.57);g.sound.play('heavy')
}
export const noisy=g=>g.hazards?.some(h=>h.type==='noise'&&h.delay<=0&&h.test(g.p))
export function damage(g,e,n,a,source='sword',strong=false,forced=false,breakHit=true){
 const p=g.p
 if(!e.hp||e.boss&&!e.seen)return
 if(source==='sword'){
   if(p.oxide>0)n*=.5
   if(e.kind==='king'&&!e.stripped)n*=.3
 }
 if(e.mist>0&&!p.eye)n*=.25
 if(source==='magic'&&noisy(g))n*=.5
 const sword=source==='sword',last=sword&&p.combo===3,helper=source==='helper'
 const crit=forced||(!helper&&p.eye>0&&Math.random()*100<p.crit)
 if(crit)n*=2
 if(e.stagger>0)n*=1.5
 if(strong)n*=2.5
 n=+n.toFixed(3);e.hp=Math.max(0,+(e.hp-n).toFixed(3))
 e.flash=.08;e.squash=.23
 if(!helper){
   p.streak=g.time-p.lastHit<=2?p.streak+1:1;p.lastHit=g.time;p.maxCombo=Math.max(p.maxCombo,p.streak)
   p.special=Math.min(1,p.special+(sword?.008:.012))
   if(e.hp&&breakHit)stagger(g,e,strong?54:last?4.6:2.6)
   shake(g,strong?.77:crit?.62:last?.47:sword?.31:.2)
   if(sword){
     g.freeze=Math.max(g.freeze||0,last||crit?.11:.07)
     if(g.mobile&&navigator.vibrate)navigator.vibrate(crit?30:15)
   }
 }
 g.sound.play(helper?'cut':'hit',helper?.18:.52)
 g.ui.float(e,(crit?'✦ ':'')+n,crit?'critical':'hit',e.boss?2.85:1.56)
 g.fx.spark(e,blades[p.sword].color,last||crit||strong)
 const push=e.boss?.046:helper?.08:last?.61:.27
 g.world.move(e,push*Math.sin(a),push*Math.cos(a),e.boss?1.18:.42)
 e.actor?.pose(e,g.time)
 if(e.hp)return
 e.fall=0;e.state='fallen';e.lift=0;p.kills++
 if(e.boss){
   p.cleared=p.zone+1;p.portal=p.portals[p.zone]=[e.x,e.z];e.seen=false;p.oxide=p.cut=p.forgot=0
   g.hazards.forEach(h=>g.fx.remove(h.mesh));g.hazards=[]
 }else p.defeated.push(e.index)
 loot(g,e);gain(g,e.boss?100:20);g.commit()
 if(e.boss){
   g.sound.song?.('victory');g.slow=.6;shake(g,.94)
   g.finishing=()=>g.ui.dialog('bossName',[g.s.defeat[p.zone]],()=>{
   g.restoring=4
   g.ui.setup();g.ui.play()
   g.ui.say(g.companion.data,g.s.victory)
   g.sound.play('unlock');g.fx.ring(e,16,0xffe786,3.4)
   })
 }
}
export function impact(g,a,large=false,push=.46){
 const p=g.p
 p.immune=.6;p.flash=.1;p.special=Math.min(1,p.special+.043)
 g.red=.38;shake(g,large?.85:.61)
 if(large){g.shock=.4;g.sound.dull?.()}
 g.sound.play('heavy',.76,.74)
 g.world.move(p,(large?.73:push)*Math.sin(a),(large?.73:push)*Math.cos(a))
}
export function hurt(g,n,a,push=.46,tick=false){
 const p=g.p
 if((p.immune&&!tick)||p.dead)return false
 p.hp=Math.max(0,p.hp-n)
 if(!tick)impact(g,a,false,push)
 else {g.red=.22;p.flash=.08;g.sound.play('heavy',.26)}
 g.ui.float(p,'−'+n,'hurt',2.26)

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
   const wide=o.combo===3,tier=o.sword
   const outside=(wide?3.6:2.66)+tier*.13,angle=wide?4.53:2.95
   const vertices=[],colors=[],tint=new T.Color(tier?col:0xffcd71)
   function point(i,j){
     const t=i/32,a=(t-.5)*angle,r=outside-j*(.17+tier*.078+(wide?.38:0))*Math.sin(t*Math.PI)
     vertices.push(r*Math.sin(a),.54*Math.sin(a*1.3),r*Math.cos(a))
     const c=tint.clone().multiplyScalar(j?.82:3.9)
     colors.push(c.r,c.g,c.b)
   }
   for(let i=0;i<32;i++){point(i,0);point(i+1,0);point(i,1);point(i,1);point(i+1,0);point(i+1,1)}
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
   const m=make(o,geo,0xffffff,.95,1.18),a=o.angle,dir=o.combo===2?-1:1
   m.material.vertexColors=true;m.rotation.y=a
   anim(m,.25,u=>{m.rotation.y=a+(u-.34)*dir*angle*.64;m.material.opacity=.96*(1-u*u)})
 }
 function spark(o,color=0xffba35,big=false){
   const m=new T.InstancedMesh(new T.OctahedronGeometry(),new T.MeshBasicMaterial(),big?36:21)
   m.position.set(o.x,height(o.x,o.z)+(o.boss?2:1.14),o.z);scene.add(m)
   const tmp=new T.Object3D()
   for(let j=0;j<m.count;j++)m.setColorAt(j,new T.Color(j%4?color:0xfff6bb).multiplyScalar(4))
   function burst(u){
     for(let j=0;j<m.count;j++){
       const a=j*2.4,d=(.16+u*(big?4.6:3))*(.6+.44*Math.sin(j*67))
       tmp.position.set(d*Math.sin(a),d*Math.cos(a)-u*u*.65,d*Math.cos(j))
       tmp.scale.set(.05,.34*(1-u)+.04,.06).multiplyScalar(1-u)
       tmp.rotation.set(0,0,-a);tmp.updateMatrix();m.setMatrixAt(j,tmp.matrix)
     }
     m.instanceMatrix.needsUpdate=true
   }
   burst(.025);anim(m,.39,burst)
   const flash=make(o,new T.RingGeometry(.926,1,48),color,1,o.boss?2:1.14)
   flash.material.color.multiplyScalar(4);flash.rotation.y=o.angle||0
   anim(flash,.28,u=>{flash.scale.setScalar(.17+u*(big?2.7:1.66));flash.material.opacity=1-u})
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
