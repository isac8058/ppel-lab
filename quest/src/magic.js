import {openSeal,repel} from './seals.js'
import {rank,radius,colors} from './special.js'
import {overlaps} from './boundaries.js'
import * as T from 'three'
import {height} from './world.js'
import {maxHP} from './player.js'
import {dist} from './data/regions.js'
import {aim,volley,bearing} from './combat.js'
import {activePower} from './items.js'
import {hues} from './spellfx.js'
import {begin,hold} from './ultimate.js'
export const spells=[
 {mp:8,cd:.6,icon:'arrow'},{mp:12,cd:15,icon:'rewind'},{mp:10,cd:14,icon:'eye'},
 {mp:14,cd:4,icon:'bolts'},{mp:0,cd:10,icon:'storm'}]
export function value(g,i){
 const f=activePower(g,i),l=g.p.level
 return [Math.round((6+l*2)*(1+f/10)),Math.round(f*2),Math.min(60,f*2.5),
  Math.round((5+l*2)*(1+f/12)),Math.round((10+l*3)*(1+f/10))][i]
}
const nearest=(g,b)=>g.foes.filter(e=>e.hp>0&&!e.clone&&(!e.boss||e.seen)).sort((x,y)=>dist(x,b)-dist(y,b))[0]
export function cast(g,i){
 const p=g.p,s=spells[i]
 if(g.finishing||g.act)return
 const b=g.boss
 if(b?.final&&b.seal>=0&&b.seal!==i){
   repel(g,b);return g.ui.toast(g.s.wrong)
 }
 if(!p.books.includes(i))return g.ui.toast(g.s.wait)
 g.ui.showPower(i)
 if(p.cd[i]||p.roll||p.dead)return
 if(i===4&&p.charge<1)return g.ui.toast(g.s.walkCharge)
 if(p.mp<s.mp)return g.ui.toast(g.s.noMP)
 const strong=rank(p),cut=!!strong||!p.shown[i]
 // A finisher first plays its own scene and strikes at its high point.
 const release=()=>strong?begin(g,i,strong,()=>perform(g,i,strong,cut)):perform(g,i,strong,cut)
 if(cut&&g.director)return g.director.run('skill',1.19,release,i)
 release()
}
function perform(g,i,strong,cut){
 const p=g.p,s=spells[i]
 const first=!p.shown[i]
 p.shown[i]=true
 if(strong)p.special=p.held=0
 if(cut){
   g.director?.burst(i,strong)
   g.sound.play('boss',.43,1.2,p,true)
 }else g.fx.chant?.(i,p)
 p.mp-=s.mp;p.cd[i]=s.cd;p.cast=.52;p.shout=!!strong;g.sound.play('spell')
 if(!p.duel&&!p.unsealed[i]&&!p.hints.sealed){p.hints.sealed=true;g.ui.hint(4)}
 if(first||strong)g.commit()
 const n=value(g,i)
 const boss=g.boss,match=boss?.final&&boss.seal===i
 const breaksNow=match&&i!==0&&i!==3
 if(i===1||i===2){
   if(i===2)p.eye=8
   if(!strong)g.horde?.wave(p,8,{tone:hues[i][0]})
   if(!strong)for(const e of g.foes)if(!(match&&e===boss)&&dist(p,e)<=8)volley(g,e,value(g,0),bearing(p,e),'magic',strong)
 }
 if(i===1){
   // MP is paid to cast. The stored state then replaces current resources and buffs.
   const prior=p.history[0]
   if(prior&&!match){
     for(const key of ['hp','mp','eye','crit','immune','combo','chain'])p[key]=prior[key]
   }
   if(g.stroke)p.combo=g.stroke.combo
   p.forgot=0;p.hp=Math.min(maxHP(p),p.hp+n)
   g.fx.ring(p,2.5,0x75ffbf,.7)
 }else if(i===2){
   p.eye=8;p.crit=n;g.fx.ring(p,8,0xffec72,.9)
 }else if(i===4){
   p.charge=0;g.fx.lightning(p)
   if(!strong)g.horde?.wave(p,8.5,{power:1.3,tone:hues[4][0]})
   if(!strong)for(const e of g.foes)if(!(match&&e===boss)&&dist(p,e)<=6)volley(g,e,n,bearing(p,e),'magic',strong)
 }else{
   if(strong&&!match)return unleash(g,i,n,strong)
   const homing=i===3
   if(!homing){
     p.oxide=0
     if(match)p.angle=bearing(p,boss)
     else aim(g,23)
   }
   const shotAngle=p.angle
   if(g.stroke)p.angle=g.stroke.angle
   const salvo={remaining:homing?3:1,targets:new Map(),seal:match?i:null,epoch:boss?.epoch}
   for(const side of homing?[-1,0,1]:[0]){
     const m=new T.Group()
     for(let j=0;j<3;j++){
       const c=(homing?[0xffe590,0xf39734,0xe15562]:[0xffffe3,0x39fdff,0x2aaaff])[j]
       const b=new T.Mesh(new T.OctahedronGeometry(),new T.MeshBasicMaterial({color:c,transparent:true,opacity:1-j*.33}))
       b.scale.set(.16+.064*j,.16+.064*j,.63+.37*j);b.position.z=-j*.32;b.material.color.multiplyScalar(j?1.6:3);m.add(b)
     }
     g.scene.add(m)
     g.arrows.push({x:p.x,z:p.z,angle:shotAngle+side*.92,m,time:match?2.45:1.65,power:n,strong,salvo,homing,side,target:match?(homing?boss.nodes[side+1]:boss):boss?.kind==='wraith'&&boss.seen?boss:nearest(g,p)})
   }
 }
 if(strong)unleash(g,i,i===4?n:value(g,0),strong)
 if(breaksNow)openSeal(g,boss,i)
}
function unleash(g,i,n,level){
 const p=g.p,r=radius(level)
 const foes=g.foes.filter(e=>e.hp>0&&!e.clone&&(!e.boss||e.seen)&&dist(p,e)<=r)
 const targets=foes.filter(e=>e.minion),main=foes.filter(e=>!e.minion&&(!e.final||e.seal<0))
 if(g.boss?.seen&&['mist','wraith'].includes(g.boss.kind)&&!main.includes(g.boss))main.push(g.boss)
 const record={level,spell:i,cleared:0,near:targets.length}
 if(g.boss?.seen)(g.boss.casts??=[]).push(record)
 if(i===0){
   p.oxide=0
   for(const e of main)if(e.kind==='king')e.stripped=6
 }
 if(i===3)g.hazards=g.hazards.filter(h=>{
   if(h.type!=='noise'||h.delay>0||!h.test(p)&&!foes.some(q=>h.test(q)))return true
   g.fx.remove(h.mesh);return false
 })
 g.fx.ring(p,r,colors[level],.88)
 // Hold summoned enemies until the shared last beat. Sword and ally hits
 // cannot take individual targets out of this group early.
 for(const e of targets){
   e.caught=true;e.wind=e.walk=e.rise=0;e.flash=.065;e.state='caught'
   e.actor.root.scale.setScalar(.75)
 }
 g.horde?.gather(r,level,hold[i])
 g.release={spell:i,targets,main:main.length,level,index:1,wait:.112,record}
 for(const e of main)volley(g,e,n*(i===3?3:1),bearing(p,e),i===3?'bolt':'magic',level)
}
export function projectiles(g,dt){
 g.arrows=g.arrows.filter(b=>{
   b.time-=dt
   const seal=b.salvo.seal,lord=g.boss
   if(seal!=null&&(lord?.epoch!==b.salvo.epoch||lord.seal!==seal)){g.fx.remove(b.m);return false}
   if(b.homing||seal===0||b.target?.kind==='wraith'){
     if(!b.target?.hp)b.target=nearest(g,b)
     if(b.target)b.angle=bearing(b,b.target)+b.side*Math.max(0,(b.time-(seal!=null?2.16:1.36))*3.4)
   }
   b.x+=Math.sin(b.angle)*dt*20;b.z+=Math.cos(b.angle)*dt*20
   b.m.rotation.y=b.angle
   b.m.position.set(b.x,height(b.x,b.z)+1.16+b.side*.34,b.z)
   g.fx.trace?.(b,dt)
   g.horde?.pierce(b,b.homing?1.3:1.6)
   if(seal!=null){
     const t=b.target
     b.m.position.y=height(b.x,b.z)+(seal===0?3:2.2)
     if(dist(t,b)<(seal===0?1.69:1)){
       if(seal===3){t.hp=0;g.fx.spark(t,0xffb860,true)}
       if(!--b.salvo.remaining)openSeal(g,lord,seal)
       g.fx.remove(b.m);return false
     }
     if(b.time>0)return true
     g.fx.remove(b.m);return false
   }
   const hit=b.target?.kind==='wraith'&&b.target.hp?(dist(b,b.target)<1.84*b.target.size?b.target:null):g.foes.find(e=>e.hp>0&&(!e.boss||e.seen)&&dist(b,e)<(e.boss?1.84*(e.size||1):1.16))
   if(hit){
     if(!b.homing&&hit.kind==='king')hit.stripped=6
     if(b.homing)g.hazards=g.hazards.filter(h=>{
       if(h.type!=='noise'||h.delay>0||(!h.test(b)&&!h.test(hit)&&!(hit.kind==='wraith'&&h.test(g.p))))return true
       g.fx.remove(h.mesh);g.fx.ring(hit,5,0xffdb78,.6);return false
     })
     const targets=b.salvo.targets
     targets.set(hit,(targets.get(hit)||0)+b.power);b.time=0
     g.horde?.wave(b,b.homing?2.4:3.6,{tone:hues[b.homing?3:0][0]})
   }
   if(b.time>0&&!g.world.blocks.some(v=>v.h>1.1&&overlaps(v,b.x,b.z,.06)))return true
   if(!--b.salvo.remaining)for(const [e,total] of b.salvo.targets)volley(g,e,total,bearing(g.p,e),b.homing?'bolt':'magic',b.strong)
   g.fx.remove(b.m);return false
 })
}
