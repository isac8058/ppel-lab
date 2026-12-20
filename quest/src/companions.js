import {helpers,assigned} from './data/helpers.js'
import {at,dist,destination,restored,clamp} from './data/regions.js'
import {maxHP,power} from './player.js'
import {bearing,damage} from './combat.js'

// The portal and the helper both keep their final position across revisits.
export function station(g){
 const p=g.p
 g.team??=[]
 for(const data of helpers){
   if(g.team.some(h=>h.data===data)||g.actor.available&&!g.actor.available(data.model))continue
   const actor=g.actor(data.model)
   actor.root.traverse(m=>m.castShadow=false)
   g.scene.add(actor.root)
   g.team.push({actor,data})
 }
 g.team.sort((a,b)=>helpers.indexOf(a.data)-helpers.indexOf(b.data))
 for(const h of g.team)h.actor.root.visible=false
 if(p.duel){g.companion=null;g.locals=[];return}
 const member=p.zone>=0?assigned(g.books[p.zone]):null
 g.locals=g.team.filter(h=>member?h.data===member:h.data.region==='village')
 g.companion=member?g.locals[0]:null
 for(const h of g.locals){
   const town=h.data.line==='guide'?[-2.65,62.65]:[-1.92,74.7]
   const site=restored(p)?destination(p):null
   const pos=site||at(member?[1.09,65.65]:town)
   if(site)g.world.move(pos,-2.55,.6)
   Object.assign(h,pos,{walk:0,swing:0,cast:0,wait:0,angle:0})
   h.actor.root.visible=true
 }
}
export function poseHelpers(g){
 for(const h of g.locals||[]){
   if(!g.started){h.actor.root.visible=false;continue}
   h.actor.root.visible=dist(h,g.p)<35
   if(!h.actor.root.visible)continue
   if(!h.walk&&(h!==g.companion||restored(g.p)||g.p.stage===2))h.angle=bearing(h,g.p)
   h.guard=h===g.companion&&g.foes.some(e=>e.hp>0&&(e.x-h.x)**2+(e.z-h.z)**2<64)
   h.talking=g.mode==='dialog';h.smile=h.talking||restored(g.p)
   h.actor.pose(h,g.time+(g.talkClock||0))
 }
}
export function accompany(g,dt){
 const p=g.p,h=g.companion
 if(!h||!p.books.includes(p.zone)||p.dead)return
 const won=restored(p),o=won?destination(p):p
 const goal=won?{x:o.x-2.55,z:o.z+.6}:{
   x:clamp(p.x+1.79*Math.cos(g.yaw)-.54*Math.sin(g.yaw),-12,12),
   z:p.z-1.79*Math.sin(g.yaw)-.54*Math.cos(g.yaw)}
 if(!won&&p.z>-49)goal.x=clamp(goal.x,-3.85,3.85)
 const d=dist(goal,h)
 h.swing=Math.max(0,h.swing-dt);h.cast=Math.max(0,h.cast-dt)
 h.wait=Math.max(0,h.wait-dt)
 if(d>.06){
   h.angle=bearing(h,goal)
   const step=d>35?d:Math.min(d,dt*(won?6.4:7.6))
   g.world.move(h,Math.sin(h.angle)*step,Math.cos(h.angle)*step)
   h.walk=1
 }else h.walk=0
 if(won){h.cast=g.restoring>1?1:0;return}
 if(p.hp<maxHP(p)*.4&&!p.healed[p.zone]){
   p.healed[p.zone]=true
   p.hp=+(p.hp+maxHP(p)*.3).toFixed(1);h.cast=.62
   g.fx.link(h,p,0x67ffd5);g.fx.ring(p,2.2,0x74ffb9,.8)
   g.ui.say(h.data,g.s.heal);g.sound.play('get',.55,1,h);g.commit()
 }
 const target=g.foes.filter(e=>e.hp>0&&!e.clone&&(!e.boss||e.seen)&&dist(e,h)<=6.6&&dist(e,p)<7)
    .sort((a,b)=>dist(a,h)-dist(b,h))[0]
 if(!target)return
 const aim=bearing(h,target)
 if(!h.walk)h.angle=aim
 if(h.wait||h.cast)return
 h.swing=.5;h.wait=1.24;g.sound.play('spell',.22,1.32,h)
 g.fx.link(h,target,0x8cfaff)
 damage(g,target,power(p)*.4,aim,'helper')
}
