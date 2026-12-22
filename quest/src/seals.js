import {dissolve,calm} from './bodies.js'
import {assigned} from './data/helpers.js'
import {regions,dist} from './data/regions.js'
import {spells} from './magic.js'
import {maxHP,maxMP} from './player.js'
import {signature} from './signatures.js'
import {endWave,finishRelease} from './special.js'
import {finish} from './quests.js'
import {cease} from './ultimate.js'

export const segment=880
export function drawOrder(random=Math.random){
 const order=[0,1,2,3,4]
 for(let i=4;i>1;i--){
   const j=1+Math.floor(random()*i)
   ;[order[i],order[j]]=[order[j],order[i]]
 }
 return order
}
export const missing=p=>regions.findIndex((_,i)=>!p.books.includes(i)||!p.unsealed[i])
export function introduction(g){
 const {p,ui,s}=g
 const read=()=>{
   const i=missing(p)
   if(i<0)return ui.play()
   ui.offer(i,()=>ui.book(i,read))
 }
 ui.dialog('sage',s.challenge,read)
}
export function gate(g){
 if(g.p.cleared===5&&!g.p.finished)return g.enterDuel()
}
export function clearCopies(g,e){
 for(const c of e.copies||[]){c.hp=0;g.scene.remove(c.actor.root)}
 g.foes=g.foes.filter(c=>!c.clone)
 e.copies=[]
}
export function illusions(g,b,count){
 clearCopies(g,b)
 for(let j=0;j<count;j++){
   const a=Math.atan2(g.p.x-b.x,g.p.z-b.z)
   const side=count===3?[-6.45,5.4,11.9][j]:j?5:-5,back=j===2?2.25:0
   const o={x:b.x,z:b.z}
   g.world.move(o,Math.cos(a)*side-Math.sin(a)*back,-Math.sin(a)*side-Math.cos(a)*back,1)
   const actor=g.actor(b.kind)
   g.scene.add(actor.root)
   const c={...o,home:o,kind:b.kind,clone:true,owner:b,actor,order:b.order,stageIndex:b.stageIndex,seal:b.seal,angle:b.angle,hp:1,wind:0,swing:0,timer:1,mist:1}
   actor.pose(c,g.time);g.foes.splice(g.foes.indexOf(b),0,c);b.copies.push(c)
   dissolve(g)
 }
}
function clean(g,b){
 clearCopies(g,b);calm(b)
 for(const h of g.hazards)g.fx.remove(h.mesh)
 g.hazards=[];b.nodes=null;b.mist=b.wind=b.showFor=b.swing=b.stagger=b.walk=b.reveal=0
 g.p.cut=g.p.forgot=g.p.oxide=0
}
export function sealUp(g,b,retry=false){
 const {p}=g,i=b.order[b.stageIndex]
 clean(g,b)
 Object.assign(b,{state:'idle',timer:.92,phase:0,chainIndex:0,seal:i??-1,open:0,
   elapsed:0,hinted:false,blink:4.5,evade:0,shattered:null,attack:null,epoch:(b.epoch||0)+1})
 if(i==null){
   g.ui.toast(g.s.finishNow)
   return
 }
 if(!retry)(b.pendingWaves??=[]).push(i)
 p.cd[i]=0
 if(i===4){
   p.charge=p.mp=0;p.cut=999
 }else p.mp=Math.max(spells[i].mp,p.mp)
 if(i===1){b.snapshot={hp:p.hp,mp:p.mp};b.pulse=0}
 if(i===2){p.eye=0;b.mist=999;illusions(g,b,3)}
 if(i===3){
   b.nodes=[0,1,2].map(()=>({hp:1,x:b.x,z:b.z}))
   signature(g,b,'noise')
   const h=g.hazards.at(-1)
   h.life=h.duration=999;h.delay=.01;h.fired=true;h.mesh.material.color.set(0xffb860)
 }
}
export function sealTick(g,b,dt){
 const {p}=g,i=b.seal
 if(b.stageIndex===5)return true
 if(b.open>0){
   // The opening waits while the hero carries out a finisher.
   if(!g.act)b.open=Math.max(0,b.open-dt)
   if(!b.open)sealUp(g,b,true)
   return true
 }
 b.elapsed+=dt
 if(b.elapsed>=4&&!b.hinted){
   b.hinted=true;g.ui.say(assigned(g.books[i]),g.s.advice[i])
 }
 if(i===1){
   b.pulse-=dt
   if(b.pulse<=0){
     b.pulse=1;g.fx.ring(b,13,0x7abfff,1)
     p.hp=Math.max(1,p.hp-2);p.mp=Math.max(12,p.mp-3)
   }
 }
 if(i===3)b.nodes.forEach((n,j)=>{
   const a=g.time*2+j*2*Math.PI/3+b.angle
   n.x=b.x+2.8*Math.sin(a);n.z=b.z+2.8*Math.cos(a)
 })
 if(i===4){p.mp=0;p.cut=999}
 return false
}
export function openSeal(g,b,i){
 const {p}=g
 if(!b.final||b.seal!==i||!p.books.includes(i)||i===3&&b.nodes.some(n=>n.hp))return false
 clean(g,b)
 if(i===1){
   p.hp=Math.min(maxHP(p),Math.max(p.hp,b.snapshot.hp))
   p.mp=Math.min(maxMP(p),Math.max(p.mp,b.snapshot.mp))
 }
 if(i===4)p.mp=Math.max(p.mp,14)
 Object.assign(b,{state:'down',seal:-1,shattered:i,open:6,hinted:false})
 const a=g.time*.32+i*1.257+.25,dx=3.04*Math.cos(a)
 g.fx.ring(b,6,regions[i].color,.72)
 g.fx.spark({x:b.x+dx*Math.cos(b.angle)-Math.sin(b.angle),z:b.z-dx*Math.sin(b.angle)-Math.cos(b.angle),y:3.56+3.04*Math.sin(a)},regions[i].color,true)
 g.sound.play('unlock',.53,1.11)
 const floor=segment*(5-b.stageIndex)
 const bonus=p.unsealed[i]?Math.min(segment*.125,b.hp-floor):0
 if(bonus){
   b.hp=+(b.hp-bonus).toFixed(3)
   g.ui.showPower(i)
   g.ui.toast(g.s.broken[i]+'  ·  '+g.s.magicPower+' '+g.books[i].impactFactor.toFixed(1)+' (IF)  −'+bonus)
   if(b.hp===floor)nextSeal(g,b)
 }else{
   g.ui.toast(g.s.broken[i])
   if(!p.hints.watchBoost){
     p.hints.watchBoost=true
     g.ui.say(assigned(g.books[i]),g.s.watchBoost)
     g.commit()
   }
 }
 return true
}
export function repel(g,b){
 if(g.time<(b.bounceUntil||0))return
 b.bounceUntil=g.time+.23
 g.sound.play('clang',.48,1.55,b);g.fx.spark(b,0x91dfff,false)
 g.ui.float(b,g.s.blocked,'heal',3.8)
}
export function nextSeal(g,b){
 g.p.seals=++b.stageIndex
 sealUp(g,b)
 g.commit()
}
export function victory(g,b){
 const {p}=g
 g.sound.endBattle();cease(g)
 g.ui.clearNotice?.()
 clean(g,b);finishRelease(g);endWave(g);g.horde?.clear(b)
 g.director.clear()
 p.kills++;b.fall=0;b.state='fallen';p.slash=0;g.stroke=null;g.pending=null
 g.input.reset();g.freeze=0;g.slow=1.2;g.trauma=.75
 g.fx.ring(b,12,0xffe68b,1.18)
 for(let j=0;j<5;j++){
   const a=j*Math.PI*.4
   g.fx.spark({x:b.x+3*Math.cos(a),z:b.z,y:3.4+3*Math.sin(a)},regions[j].color,true)
 }
 g.finishing=()=>{
   p.duel=false
   g.enter(-1)
   finish(g)
 }
}
