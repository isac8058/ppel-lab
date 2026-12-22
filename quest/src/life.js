import {resetWalk,patrol,approach} from './locomotion.js'
import {placeFree} from './bodies.js'
import * as T from 'three'
import {dist,at,clamp,village,restored,destination,smithPos} from './data/regions.js'
import {bearing} from './combat.js'
import {height} from './world.js'
import {target} from './quests.js'
import {disc,drawing,mark} from './marks.js'
const {sin,cos,PI}=Math
export function inhabitants(g){
 const scene=g.scene,tmp=new T.Object3D()
 function group(parent=scene){const o=new T.Group();parent.add(o);return o}
 function mesh(parent,geo,col,x,y,z,lit=true){
   const m=new T.Mesh(geo,lit?new T.MeshBasicMaterial({color:col}):new T.MeshLambertMaterial({color:col,flatShading:true}))
   m.position.set(x,y,z);parent.add(m);return m
 }
 const bead=new T.IcosahedronGeometry(1,1),cube=new T.BoxGeometry()
 function orb(root,x,y,z,s,c){const m=mesh(root,bead,c,x,y,z);m.scale.setScalar(s);return m}
 function box(root,x,y,z,w,h,d,c,lit=false){const m=mesh(root,cube,c,x,y,z,lit);m.scale.set(w,h,d);return m}
 const aqua=0x72fff6,gold=0xffbd48,ink=0x15344d
 const sprite=group()
 orb(sprite,0,0,0,.203,0xfff2be)
 orb(sprite,0,0,.105,.164,ink).scale.y=.105
 for(const j of [-1,1]){
   orb(sprite,j*.062,.015,.25,.033,aqua)
   box(sprite,j*.24,.035,0,.19,.072,.13,gold).rotation.z=j*.39
   mesh(sprite,new T.TorusGeometry(.122,.024,5,12),aqua,j*.292,.12,0).rotation.x=PI/2
 }
 const halo=mesh(sprite,new T.TorusGeometry(.276,.014,5,18),aqua,0,.259,0)
 halo.rotation.x=PI/2
 const light=orb(sprite,0,0,0,.44,0x56eeff)
 Object.assign(light.material,{transparent:true,opacity:.16,depthWrite:false})
 const gateway=group()
 const gate=mesh(gateway,new T.TorusGeometry(1.53,.156,6,32),gold,0,1.91,0,false)
 const ring=mesh(gateway,new T.TorusGeometry(1.275,.058,6,32),aqua,0,1.91,0)
 // The disc turns with the shared clock. Its colour stays that of the road.
 const mist=new T.Mesh(disc(1.32),drawing(mark.swirl,0x2ad4ff,0xf2ffff,1.15))
 mist.position.set(0,1.91,0);mist.material.uniforms.u.value=.4;gateway.add(mist)
 ring.material.color.multiplyScalar(3.5)
 const beam=mesh(gateway,new T.CylinderGeometry(.64,1.08,12,16,1,true),aqua,0,6,0)
 Object.assign(beam.material,{transparent:true,depthWrite:false,opacity:.14,blending:T.AdditiveBlending})
 const stone=mesh(gateway,new T.OctahedronGeometry(.54),aqua,0,1.96,0);stone.scale.y=1.51
 for(const j of [-1,1])box(gateway,1.13*j,.47,0,.62,1,.81,ink)
 mesh(gateway,new T.CylinderGeometry(1.77,1.95,.24,12),0x345c6f,0,.12,0,false)
 const bots=Array.from({length:3},()=>g.actor('helper'))
 for(const b of bots)scene.add(b.root)
 // Reuse shared geometry. Background residents use their ground shadows.
 for(const actor of bots)actor.root.traverse(o=>o.castShadow=false)
 const cargo=group(bots[0].root)
 box(cargo,0,.536,.534,.73,.567,.539,0xb8642d)
 for(const j of [-1,1])box(cargo,.219*j,.54,.539,.068,.62,.602,gold)
 const farm=group()
 box(farm,4.4,.079,71,2.18,.16,2.3,0x895637)
 for(let j=0;j<6;j++)box(farm,3.7+j%3*.63,.25,70.4+Math.floor(j/3)*1.03,.44,.28,.45,0x61b644).rotation.z=.57
 const drops=Array.from({length:6},()=>orb(farm,0,0,0,.059,0x79efff))
 const arm=group(farm);arm.position.set(-12.66,1.82,64.15)
 box(farm,-12.66,.92,64.15,.394,1.86,.4,ink)
 orb(arm,0,0,0,.314,gold)
 box(arm,.519,0,0,1.27,.206,.226,0xf99a3e)
 box(arm,1.191,-.137,0,.451,.612,.472,0x364766)
 const residents=[g.actor('smith'),g.actor('hero')]
 for(const actor of residents){actor.root.scale.setScalar(.89);actor.root.traverse(o=>o.castShadow=false);scene.add(actor.root)}
 let villagePeople,workers,smith,sage,spirit
 g.settleTown=()=>{
   g.people=[]
   villagePeople=[];workers=[];smith=sage=spirit=null
   if(g.p.zone>=0)return
   sage={...at(village.sage),kind:'sage',angle:-.24}
   smith={...smithPos(g.p),kind:'smith',angle:0}
   for(const h of [sage,smith]){placeFree(g,h);g.people.push(h)}
   for(const [x,z,r] of [[-1,69.5,2.12],[4,69.56,0],[-8.65,66,1]]){
     const h={x,z,homeX:x,homeZ:z,r,angle:0,direction:1,kind:'helper',smile:true}
     resetWalk(h,g.p);placeFree(g,h);g.people.push(h);workers.push(h)
   }
   residents.forEach((actor,i)=>{
     const homeX=i?7.9:-6.04,homeZ=i?72:63.4
     const h={actor,x:homeX,z:homeZ,homeX,homeZ,kind:'resident',angle:PI,direction:-1,sword:0}
     resetWalk(h,g.p);placeFree(g,h);g.people.push(h);villagePeople.push(h)
   })
 }
 g.walkTown=dt=>{
   for(const h of villagePeople)patrol(g,h,dt)
   for(const [i,h] of workers.entries()){
     if(g.p.zone<0){
       if(h.r)patrol(g,h,dt)
       else h.angle=.16*sin(g.time)
     }else{
       const goal=destination(g.p),a=g.time*.73+i*2.1,d=4.66+i*.77
       g.world.move(goal,sin(a)*d,cos(a)*d)
       approach(g,h,dt,goal,5)
     }
   }
 }
 const path=new T.InstancedMesh(cube,new T.MeshBasicMaterial({color:0x84ffff}),42)
 const plant=new T.InstancedMesh(bead,new T.MeshBasicMaterial(),560)
 const cap=new T.InstancedMesh(new T.ConeGeometry(1,1,8),new T.MeshLambertMaterial({flatShading:true}),95)
 for(const m of [plant,path,cap]){m.frustumCulled=false;scene.add(m)}
 const col=new T.Color()
 function item(m,x,y,z,w,h,d,angle,c){
   tmp.position.set(x,y,z);tmp.rotation.set(0,angle,0);tmp.scale.set(w,h,d);tmp.updateMatrix()
   m.setMatrixAt(m.count,tmp.matrix)
   if(c!==undefined)m.setColorAt(m.count,col.set(c))
   m.count++
 }
 let gardenTime=-1,lastZone
 function garden(p,k,t,town){
   if(g.mobile&&g.display.level&&p.zone===lastZone&&t>=gardenTime&&t-gardenTime<.085)return
   lastZone=p.zone;gardenTime=t
   cap.count=plant.count=0
   function flower(x,z,j){
     if(Math.abs(z-p.z)>18||Math.abs(x-p.x)>19)return
     const y=height(x,z),near=clamp((5-dist({x,z},p))/2.3,0,1),u=.18+.82*Math.max(k,near),h=.23+u*.224
     item(plant,x,y+h*.5,z,.047,h*.58,.048,0,0x34674c)
     const lit=near>.16?0x85fffd:k>.41?(j%2?0xff9c72:0xffde81):0x808798
     if(j%3===0){
       item(cap,x,y+h,z,.32,.36*u,.32,0,lit)
       item(plant,x,y+h-.105*u,z,.29,.046,.29,0,near>.16?0xffefaf:0xebd4c4)
     }else{
       for(let i=0;i<5;i++){
         const a=i*1.257
         item(plant,x+.135*u*sin(a),y+h,z+.135*u*cos(a),.086*u,.064*u,.144*u,a,lit)
       }
       item(plant,x,y+h+.034,z,.081,.085,.081,t,near>.16?0xffffff:0xffe071)
     }
   }
   for(let j=0;j<78;j++)for(const side of [-1,1]){
     const z=town?78-j*1.32:68-j*1.57
     if(z<(town?50:-51))break
     flower(side*(3.42+.49*sin(j*234)),z,j+side)
   }
   if(!town)for(let i=0;i<44;i++){
     const a=i*2.4,r=7.8+3*sin(i*91)
     flower(sin(a)*r,-66+cos(a)*r,i)
   }
   for(const m of [plant,cap]){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true}
 }
 return (p,t,k,title)=>{
   if(!villagePeople)g.settleTown()
   const town=p.zone<0,healed=restored(p)&&k>.46
   const goal=title?null:target(g)
   sprite.visible=!g.ceremony&&!title&&p.met&&g.mode!=='dialog'
   const sx=p.x-(town?-1.02:.93)*cos(g.yaw),sz=p.z+(town?-1.02:.93)*sin(g.yaw)
   if(!spirit||t<spirit.t||dist(p,spirit)>35)spirit={x:sx,z:sz,t,vx:0,vz:0}
   const dt=Math.min(.06,t-spirit.t),decay=Math.exp(-16*dt)
   spirit.t=t
   for(const [axis,goal] of [['x',sx],['z',sz]]){
     const off=spirit[axis]-goal,v=spirit['v'+axis]+16*off
     spirit[axis]=goal+(off+v*dt)*decay
     spirit['v'+axis]=(v-16*(off+v*dt))*decay
   }
   sprite.position.set(spirit.x,height(spirit.x,spirit.z)+2.136+.108*sin(t*3),spirit.z)
   sprite.rotation.set(0,g.yaw-PI,.103*sin(t*2));halo.rotation.y=t
   path.count=0
   if(sprite.visible&&goal&&!g.boss?.seen&&!g.restoring){
     const d=dist(p,goal),a=Math.atan2(goal.x-p.x,goal.z-p.z)
     for(let j=0;j<42;j++){
       const r=.58+j*.41
       if(r>d-.53)break
       const x=p.x+sin(a)*r,z=p.z+cos(a)*r
       item(path,x,height(x,z)+.081,z,.071+.051*(1+cos(t*5-j*.74)),.058,.36,a)
     }
     path.instanceMatrix.needsUpdate=true
   }
   const o=town?at(village.gate):destination(p)
   gateway.visible=(town||healed||p.duel&&!!g.finishing)&&!g.ceremony
   if(p.duel&&g.finishing){
     const u=Math.min(1,(1.2-g.slow)*1.6)
     gateway.position.set(0,-1,-81);gateway.scale.setScalar(.05+u*3.18)
   }else{
     gateway.scale.setScalar(1);gateway.position.set(o.x,height(o.x,o.z),o.z)
   }
   gate.rotation.z=t*.32;ring.rotation.z=-t*.69;stone.rotation.y=t*1.42
   stone.position.y=1.91+.144*sin(t*2);mist.material.uniforms.power.value=1.05+.25*sin(t*3)
   farm.visible=town;arm.rotation.z=.45+.814*sin(t*4.19)
   drops.forEach((m,j)=>{const a=(t*1.47+j/6)%1;m.position.set(4+.32*sin(j),.96+a*.72-1.3*a*a,69.95+1.12*a)})
   residents.forEach((actor,i)=>{
     actor.root.visible=town&&!g.ceremony
     if(town&&villagePeople[i])actor.pose(villagePeople[i],t)
   })
   bots.forEach((b,i)=>{
     b.root.visible=!g.ceremony&&(town||healed)
     if(!b.root.visible)return
     const a=t*.73+i*2.1,d=4.66+i*.77
     if(!workers[i]){
       const h={...o,kind:'helper',smile:true,angle:a+PI*.5}
       g.world.move(h,sin(a)*d,cos(a)*d)
       placeFree(g,h);resetWalk(h,g.p)
       g.people.push(h);workers[i]=h
     }
     b.pose(workers[i],t+i)
   })
   g.sage.root.visible=town;g.smith.root.visible=town||(healed&&p.zone<4)
   if(town)g.sage.pose({...sage,angle:-.24,smile:g.mode==='dialog'&&g.p.met,talking:g.mode==='dialog'},t+(g.talkClock||0))
   if(g.smith.root.visible){
     if(!smith){
       smith={...o,kind:'smith'}
       g.world.move(smith,2.38,.54)
       placeFree(g,smith);g.people.push(smith)
     }
     const pos=smith
     g.smith.pose({...pos,angle:town?0:bearing(pos,p),swing:g.mode!=='dialog'&&(t%1.5)<.5?t%1.5:0,talking:g.mode==='dialog'},t+(g.talkClock||0))
   }
   cap.visible=plant.visible=!p.duel
   if(!p.duel)garden(p,k,t,town)
 }
}
