import {stepPlayer,player} from '../src/player.js'
import {roll,guarded,bearing} from '../src/combat.js'
import {actors,beginMotion,contact,shapes,friction,impulse,travel,inReach,vacant,orient,arc} from '../src/bodies.js'
import {patrol,resetWalk} from '../src/locomotion.js'
import {wrap} from '../src/motion.js'
import {dist} from '../src/data/regions.js'
import {sandbox} from './r9.js'
const {sin,cos,hypot,abs,PI}=Math
function traps(g){
 let seed=1219
 const random=()=> (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
 const records=[]
 for(let i=0;i<200;){
   const sim=sandbox(g,['king','golem','mist','wraith','tyrant','decay'][i%6])
   const {p,target:b}=sim,a=.48+random()*(2*PI-.96),side=random()>.5?1:-1
   const x=sin(a),z=cos(a),r=14.35+random()*.28
   p.x=x*r;p.z=-66+z*r
   if(!g.world.valid(p.x,p.z,.37))continue
   b.angle=a+(random()-.5)*.46
   let d=5.6
   do{
     b.x=x*(r-d);b.z=-66+z*(r-d)
     d-=.015
   }while(contact(p,b).gap>.08&&d>0)
   if(!g.world.valid(b.x,b.z,1.18))continue
   for(const side of [1,-1])for(const k of [0,1]){
     const angle=a+side*(PI/2+random()*.34)
     for(let j=0;j<18;j++){
       const r=.83+.92*k+j*.07
       const enemy={kind:'slime',angle,hp:10,minion:true,x:p.x+r*sin(angle),z:p.z+r*cos(angle)}
       if(vacant(sim,enemy,enemy.x,enemy.z)){sim.foes.push(enemy);break}
     }
   }
   if(sim.foes.length<3)continue
   // Prefer the side away from the wider arm. Keep steering along the rim.
   function room(sign){
     let least=10
     for(let j=1;j<=25;j++){
       const phi=a+sign*j*.013
       const probe={x:r*sin(phi),z:-66+r*cos(phi)}
       least=Math.min(least,contact(probe,b)?.gap??10)
     }
     return least
   }
   let way=room(side)>=room(-side)?side:-side
   const start={x:p.x,z:p.z},init=actors(sim).map(o=>[o.x,o.z]),fps=i%2?60:20
   let peak=0,elapsed=0
   for(let j=0;j<fps*2;j++){
     const phi=Math.atan2(p.x,p.z+66)
     sim.yaw=phi+way*(PI/2+(dist(p,start)>3.7?.49:.02))
     if(j===0||j===Math.ceil(fps*.8))roll(sim)
     sim.time+=1/fps;beginMotion(sim,1/fps)
     stepPlayer(sim,1/fps)
     for(const o of sim.foes)peak=Math.max(peak,-(contact(p,o)?.gap??1))
     if(dist(p,start)>3&&contact(p,b)?.gap>.55){elapsed=sim.time;break}
   }
   records.push({end:actors(sim).map(o=>[o.x,o.z,contact(p,o)?.gap]),i,a,init,way,final:[p.x,p.z],kind:b.kind,peak,elapsed,fps})
   i++
 }
 return records
}
function village(g){
 const sim=sandbox(g,'resident'),h=sim.target
 sim.p.x=8;sim.p.z=-63
 Object.assign(h,{homeX:h.x,homeZ:h.z,direction:1})
 resetWalk(h,sim.p)
 let peak=0,t=0
 const turns=[]
 for(let j=0;j<1200;j++){
   const a=h.angle
   patrol(sim,h,1/60)
   const u=abs(wrap(h.angle-a))*180/PI
   peak=Math.max(peak,u)
   if(u>.01)t++
   else if(t){turns.push(t/60);t=0}
 }
 return {peak,turns}
}
function knock(g){
 const data=[]
 for(const [kind,r] of [['hero',.46],['hero',.73],['slime',.27],['slime',.61],['golem',.046],['bat',.08],['wolf',.28]])for(const fps of [20,60]){
   const sim=sandbox(g,kind),o=kind==='hero'?sim.p:sim.target,origin={x:o.x,z:o.z}
   impulse(o,PI/2,r)
   const samples=[]
   for(let j=0;j<.3*fps;j++){
     const x=o.x
     friction(sim,o,1/fps)
     samples.push([(j+1)/fps,dist(origin,o),(o.x-x)*fps])
   }
   data.push({kind,fps,r,actual:dist(origin,o),samples})
 }
 return data
}
function dynamic(g){
 const cases=[]
 for(const fps of [20,60]){
   for(const kind of ['tyrant','wraith']){
     const s=sandbox(g,kind),{p,target:b}=s
     p.z=b.z+(kind==='wraith'?.15:3)
     if(kind==='wraith')b.contact=0
     let jump=0,through=0,max=0
     const start=p.z
     for(let j=0;j<fps*.4;j++){
       const z=p.z
       s.time+=1/fps;beginMotion(s,1/fps)
       if(kind==='wraith')orient(s,b,b.angle,1/fps)
       else travel(s,b,0,21/fps)
       const n=contact(p,b)
       max=Math.max(max,-(n?.gap??1))
       if(p.z<b.z)through++
       jump=Math.max(jump,p.z-z)
     }
     cases.push({kind,fps,jump,max,through,distance:p.z-start})
   }
 }
 const a=sandbox(g,'king'),p=a.p
 a.yaw=PI
 roll(a)
 let min=10
 for(let j=0;j<27;j++){stepPlayer(a,1/60);min=Math.min(min,dist(p,a.target))}
 const blocked={bounce:dist(p,a.target)-min,immune:p.immune}
 const air=sandbox(g,'wraith')
 air.target.state='idle'
 travel(air,air.p,0,-6)
 const under=air.p.z<air.target.z
 return {cases,blocked,under,apex:arc(.415/2,.415)}
}
function scenarios(g){
 const smoke=[]
 for(const kind of ['mist','decay']){
   const s=sandbox(g,kind),b=s.target
   let bursts=0
   s.fx.summon=()=>bursts++
   Object.assign(b,{clone:true,actor:{root:{visible:true}}})
   for(let n=0;n<12;n++)travel(s,s.p,0,-.55,'roll')
   smoke.push({kind,bursts,vanished:!b.hp&&!b.actor.root.visible,passed:s.p.z<b.z})
 }
 const shield=sandbox(g,'golem'),{p,target:b}=shield
 p.x=-2.47;p.z=-63.64
 shield.yaw=PI-.087;roll(shield)
 let smallest=10
 for(let j=0;j<40;j++){
   if(j>=27)shield.yaw=1.85
   shield.time+=1/60;beginMotion(shield,1/60)
   stepPlayer(shield,1/60)
   smallest=Math.min(smallest,contact(p,b).gap)
 }
 const rear={gap:smallest,behind:p.z<b.z,blocked:guarded(shield,b,bearing(p,b)),reach:inReach(p,b,3.6)}
 const wall=sandbox(g,'slime')
 wall.p.z=-66;wall.p.x=14.45
 impulse(wall.p,PI/2,.73)
 for(let j=0;j<17;j++)friction(wall,wall.p,1/60)
 const stopped=wall.p.x<15&&wall.world.valid(wall.p.x,wall.p.z,.37)&&!wall.p.kicks.length
 const center=sandbox(g,'wraith')
 center.p.z=center.target.z
 center.target.contact=0
 let step=0
 for(let j=0;j<30;j++){
   const prev=center.p.z
   center.time+=1/60;beginMotion(center,1/60)
   orient(center,center.target,0,1/60)
   step=Math.max(step,center.p.z-prev)
 }
 return {smoke,rear,stopped,center:{step,body:center.target.contact,gap:contact(center.p,center.target)?.gap}}
}
export function checks(g){
 const trapped=traps(g)
 const failures=trapped.filter(q=>!q.elapsed||q.peak>.03)
 return {extra:scenarios(g),shapes,trapped,failures:failures.length,worst:Math.max(...trapped.map(r=>r.elapsed)),knock:knock(g),village:village(g),dynamic:dynamic(g)}
}
