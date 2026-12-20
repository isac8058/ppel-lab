import {sealUp,sealTick,illusions,segment} from '../src/seals.js'
import {updateEnemies,waves} from '../src/enemies.js'
import {damage,advanceHits} from '../src/combat.js'
import {cast,projectiles} from '../src/magic.js'
import {advance} from './r8step.js'

export function scene(g,i,k){
 const {p,boss:b}=g
 if(k===0){
   g.input.reset()
   g.mode='review'
   g.fx.step(99);g.hazards.forEach(h=>g.fx.remove(h.mesh));g.hazards=[]
   for(const e of g.foes)if(e!==b)g.scene.remove(e.actor.root)
   g.foes=[b];g.hits=[];g.arrows=[];g.red=g.shock=g.freeze=g.slow=0;g.finishing=null
   Object.assign(p,{hp:100+12*(p.level-1),mp:40+6*(p.level-1),streak:0,x:0,z:-59,angle:Math.PI,slash:0,eye:0,cast:0,charge:1,walk:0,immune:0,
     shown:Array(5).fill(true),special:0,held:0,cd:[0,0,0,0,0]})
   Object.assign(b,{x:0,z:-66,seen:true,phase:0,timer:0,angle:0,wind:0,state:'idle',stagger:0,walk:0,swing:0,flash:0,mist:0})
   g.yaw=Math.PI
   if(b.final){
     b.stageIndex=i;b.hp=segment*(6-i);b.order=[0,1,2,3,4];b.pendingWaves=[]
     sealUp(g,b)
     if(i===4)p.charge=.61
     if(i===3)sealTick(g,b,.017)
     if(i===1)sealTick(g,b,.017)
   }else{
     p.z=i===3?-55:i===4?-57:-60.8
     if(i===1)p.z=-62
     if(i===2){illusions(g,b,2);b.blink=.67;b.mist=999;b.timer=1.39}
     if(i===4)b.timer=.35
     if(i===1)b.timer=1.1
     if(i===3)b.timer=.37
   }
   g.ui.setup()
   for(const id of ['notice','introBoss'])document.getElementById(id).className=''
   document.getElementById('notice').textContent=''
   if(i===5&&b.final)g.ui.toast(g.s.finishNow)
 }
 const run=dt=>advance(g,dt)
 if(!b.final){
   if(i===1){
     if(k===4)b.angle=Math.PI
     if(k===1||k===4){
       p.slash=.12;p.combo=1
       damage(g,b,100,Math.PI)
     }
     if(k===5)b.angle=0
   }
   const times=[
     [0,.14,.29,.44,.6,.77,.95,1.04,1.14,1.38,1.79,2.41],
     [0,.08,.19,.39,.54,.73,1.14,1.56,1.86,2,2.51,3.14],
     [0,.28,.57,.69,.83,1.21,1.43,1.71,1.98,2.31,2.79,3.12],
     [0,.43,.88,1.12,1.54,2.1,2.56,2.97,3.18,3.48,4.11,4.81],
     [0,.11,.26,.55,.83,1.06,1.94,2.21,2.39,3.47,3.77,4.28]][i]
   run(k===0?.015:times[k]-times[k-1])
   if(i===2&&k===9){p.eye=8;g.fx.ring(p,8,0xffec72,.9);run(.1)}
 }else if(i<5){
   if(k===0)run(.14)
   if(k===1){
     if(i===4)p.charge=1
     cast(g,i);run(.13)
   }
   if(k===2)run(.79)
   if(k===3)run(.62)
 }
 paint(g)
}
const iPitch=b=>b.kind==='king'?.22:.41
export function paint(g){
 const {boss:b,p,cam}=g
 g.mode='play'
 b.actor.root.visible=true;b.actor.pose(b,g.time)
 g.yaw=Math.atan2(b.x-p.x,b.z-p.z);p.angle=g.yaw
 g.world.camera(cam,p,g.yaw,b.final?.35:iPitch(b),false,false,.2)
 g.hero.pose(p,g.time);g.life(p,g.time,0,false)
 if(p.duel)g.arena.update(g)
 else g.world.lightScene(p,cam,g.time,false,0)
 g.display.draw(0)
 g.ui.tick()
 g.mode='review'
}
export function kill(g,k){
 const b=g.boss
 if(!k)damage(g,b,segment,Math.PI)
 b.fall=k/5;g.slow=1.2*(1-k/5)
 g.time+=.061;g.fx.step(k?.235:.016)
 paint(g)
}
