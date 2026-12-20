import * as T from 'three'
import {height} from '../src/world.js'
import {stepPlayer} from '../src/player.js'
import {accompany} from '../src/companions.js'
import {roll,damage} from '../src/combat.js'
import {updateEnemies} from '../src/enemies.js'
import {beginMotion,contact,friction} from '../src/bodies.js'
import {steer,land} from './r9.js'
const {PI,sin,cos}=Math,dt=1/60
const names=['king','golem','mist','wraith','tyrant','decay']
export async function stage(g,name){
 const {p}=g
 let frames=0,subject,b,i=names.indexOf(name),follow=name.startsWith('follow')
 g.input.reset();g.time=0
 if(follow){
   await land(g)
   subject=g.companion
   Object.assign(p,{x:-1,z:44,angle:PI,stage:3,level:1,sword:0})
   Object.assign(subject,{x:-2.72,z:44.67,px:p.x,pz:p.z,course:PI,angle:PI,side:1})
 }else if(name==='villager'){
   await g.enter(-1)
   subject=g.people.find(q=>q.kind==='resident'&&q.x>0)
 }else{
   if(i===5)await __game.final()
   else{
     i=Math.max(i,0)
     Object.assign(p,{zone:i,duel:false,met:true,cleared:i,books:[0,1,2,3,4],defeated:name==='knock'?[1,2,3,4]:[0,1,2,3,4],sword:i,x:0,z:-60})
     await g.enter(i,true)
   }
   b=g.boss
   Object.assign(b,{seen:true,timer:20,angle:0,state:'idle',walk:0,contact:0})
   p.angle=PI;p.stage=7;p.immune=0
   if(g.mobile){p.books=[0,1];p.hints.hello=true;p.hints.fieldDodge=true}
   subject=b
   if(name==='king')p.z=-61.4
   if(name==='decay')p.z=-61.8
   if(name==='golem'){
     if(g.mobile){p.x=.98;p.z=-61;p.level=4}
     else{p.x=-2.47;p.z=-63.64;p.angle=PI-.087}
   }
   if(name==='wraith'){p.z=-65.78;b.state='landed'}
   if(name==='tyrant'){p.z=-62.9;b.state='charge';b.timer=.3}
   if(name==='knock'){
     subject=g.foes[0];subject.x=0;subject.z=39;subject.state='idle';subject.hp=100
     p.z=42;b.seen=false
   }
 }
 const side=['follow_walk','follow_run','follow_stop','knock','villager'].includes(name)
 g.mode='review';g.input.reset();g.sound.clear();g.display.reset()
 g.hero.root.visible=!side
 for(const q of g.locals)q.actor.root.visible=follow
 g.life(p,g.time,0,false)
 if(b)b.actor.root.visible=name!=='knock'
 subject.actor.root.visible=true
 subject.actor.pose(subject,0);g.hero.pose(p,0)
 g.ui.setup()
 if(name==='knock'){
   damage(g,subject,2,PI)
   g.fx.step(g.freeze);subject.flash-=g.freeze;subject.actor.pose(subject,0)
 }
 if(['king','decay','golem'].includes(name)){roll(g);g.hero.pose(p,0)}
 function step(){
   frames++;g.time=frames*dt;beginMotion(g,dt)
   if(follow){
     const turn=name==='follow_game'
     const speed=name==='follow_walk'?.29:name==='follow_stop'?.39:.88
     const a=turn&&frames>115?PI-.71:PI
     steer(g,a,(name==='follow_stop'&&frames>95&&frames<149||turn&&frames>159)?0:speed)
     stepPlayer(g,dt)
     accompany(g,dt)
     subject.actor.pose(subject,g.time)
   }else if(name==='villager'){
     g.walkTown(dt);g.life(p,g.time,1,false)
   }else if(name==='knock'){
     friction(g,subject,dt);subject.flash=Math.max(0,subject.flash-dt)
     subject.squash=Math.max(0,subject.squash-dt)
     subject.actor.pose(subject,g.time)
   }else{
     if(name==='golem'&&frames>27)steer(g,1.85)
     stepPlayer(g,dt)
     if(name==='tyrant'||name==='wraith')updateEnemies(g,dt)
     else b.actor.pose(b,g.time)
   }
   g.hero.pose(p,g.time)
   if(name!=='villager')g.life(p,g.time,0,false)
   g.fx.step(dt)
 }
 return n=>{
   while(frames<n)step()
   const {cam}=g
   if(side){
     const o=subject,h=height(o.x,o.z),mob=name==='knock'
     const z=mob?38.86:o.z
     cam.position.set(o.x+(mob?3.4:4.6),h+(mob?.98:1.17),z)
     cam.fov=mob?31:33;cam.updateProjectionMatrix()
     cam.lookAt(g.scene.localToWorld(new T.Vector3(o.x,h+(mob?.52:1.03),z)))
   }else{
     const yaw=g.mobile?PI+(follow?-.45:.76):name==='king'?PI+.72:name==='decay'?PI+.73:name==='golem'?PI-1.07-Math.min(1,frames/34)*1.41:
       name==='wraith'?PI+.44:name==='tyrant'?PI+1.02:PI-.3
     g.world.camera(cam,p,yaw,g.mobile?(follow?.72:.99):name==='wraith'?.87:b?.final?.41:follow?.23:.43,false,false,.2)
   }
   if(p.duel)g.arena.update(g)
   else g.world.lightScene(p,cam,g.time,false,p.zone<0?1:0)
   g.display.draw(0)
   if(g.mobile){
     g.mode='play';g.ui.tick();g.mode='review'
   }
   const feet=[]
   if(side&&subject.actor.gait){
     for(const f of subject.actor.gait.feet){
       const v=subject.actor.root.localToWorld(f.sole.clone())
       const local=g.scene.worldToLocal(v.clone())
       if(local.y-height(local.x,local.z)<=.022){
         v.project(cam);feet.push([.5+.5*v.x,.5-.5*v.y])
       }
     }
   }
   return {image:g.mobile?null:document.getElementById('view').toDataURL('image/png').split(',')[1],
     feet,x:subject.x,z:subject.z,px:p.x,pz:p.z,angle:subject.angle,t:g.time,
     v:Math.hypot(subject.vx||0,subject.vz||0),gap:b?contact(p,b)?.gap:null}
 }
}
