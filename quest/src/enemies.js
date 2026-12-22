import {contact,travel,friction,orient,placeFree,vacant,dissolve,arc} from './bodies.js'
import {segment,sealUp,sealTick,illusions,clearCopies} from './seals.js'
import {styles,attackPower} from './data/regions.js'
import {signature,strike,decay,animateField} from './signatures.js'
import * as T from 'three'
import {regions,arena,at,dist,restored} from './data/regions.js'
import {minions,endWave} from './special.js'
import {bearing,hurt} from './combat.js'
import {caution} from './marks.js'
export function populate(g){
 for(const e of g.foes)g.scene.remove(e.actor.root)
 g.foes=[];g.boss=null;g.release=null
 const p=g.p,r=regions[p.zone]
 if(!r||restored(p))return
 function spawn(data,index,boss=false){
   const actor=g.actor(data.kind);g.scene.add(actor.root);actor.root.visible=false
   const size=data.kind==='wraith'?1.4:data.kind==='golem'?1.2:1
   if(size!==1)actor.root.scale.setScalar(size)
   const e={...data,index,actor,size,boss,memory:p.zone===1,max:data.hp,home:{x:data.x,z:data.z},
     poise:100,stagger:0,breaks:boss?p.staggerCounts[p.zone]||0:0,angle:0,walk:0,flash:0,swing:0,timer:.65,state:'idle',phase:0,seen:false,stripped:0,mist:0,showFor:0}
   placeFree(g,e)
   if(data.minion)g.foes.splice(g.foes.indexOf(g.boss),0,e)
   else g.foes.push(e)
   return e
 }
 if(p.duel){
   const stageIndex=p.seals||0
   const b=g.boss=spawn({kind:'decay',level:12,hp:segment*6,...at(arena),final:true,order:p.order,stageIndex},-1,true)
   b.hp=segment*(6-stageIndex);b.spawn=spawn;b.seen=true
   sealUp(g,b)
   return
 }
 r.mobs.forEach((m,i)=>{if(!p.defeated.includes(i))spawn(m,i)})
 g.boss=spawn({kind:r.boss,level:r.level,hp:r.hp,...at(arena)},-1,true)
 g.boss.spawn=spawn
}
// Keep the boss last in the roster. Summons never occupy a road quest slot.
export function waves(g,dt){
 const b=g.boss
 if(!b?.seen||!b.hp||g.p.dead||g.finishing)return
 b.fightTime=(b.fightTime||0)+dt
 const n=b.waves||0
 if(b.final?!b.pendingWaves?.length:n===3||b.fightTime<3-1e-8||n===1&&b.hp>b.max*.66||n===2&&b.hp>b.max*.33)return
 // A full wave waits for four places, including when one blow crosses both thresholds.
 if(g.release||minions(g).length>4)return
 const r=regions[b.final?b.pendingWaves.shift():g.p.zone],angle=bearing(b,g.p)+.72+n*.76
 for(let j=0;j<4;j++){
   const base=angle+j*Math.PI/2,m=r.mobs[j],o={x:b.x,z:b.z}
   for(let k=0;k<48;k++){
     const a=base+Math.ceil(k/2)*(k%2?1:-1)*Math.PI/24
     o.x=b.x+4.35*Math.sin(a);o.z=b.z+4.35*Math.cos(a)
     if(vacant(g,{...m,minion:true},o.x,o.z))break
   }
   const e=b.spawn({...m,...o,minion:true,hp:m.hp*.46},-2-n*4-j)
   e.angle=bearing(e,g.p);e.rise=.47;e.timer=1.19+j*.14
   e.actor.root.scale.setScalar(.01)
   g.fx.summon(e,r.color)
 }
 g.horde?.surge((g.mobile?[18,22,26]:[30,38,46])[Math.min(2,n)],r.kind)
 b.waves=n+1
}
function move(g,e,d){
 const {x,z}=e
 travel(g,e,d*Math.sin(e.angle),d*Math.cos(e.angle))
 if(e.state==='idle'){
   const moved=dist(e,{x,z})
   if(moved>.00001){
     e.travel=Math.atan2(e.x-x,e.z-z)
     e.walk=(e.walk||0)+moved*(e.boss?1.48:3.82)
   }
 }
}
// The shape drawn and the hit test share the same origin, angle and dimensions.
function telegraph(g,e,duration){
 e.wind=duration;e.windLength=duration;e.attack={dodged:false};e.walk=0
 g.sound.play('warn',e.boss?.8:.57,e.boss?.7:1.08,e)
}
function fill(h){
 const m=h.mesh
 if(!h.fill){
   h.fill=new T.Mesh(m.geometry,m.material.clone())
   h.fill.position.z=.012;m.add(h.fill)
 }
 const t=1-Math.max(0,h.delay)/h.wind
 h.fill.scale.set(t,t,1);h.fill.material.opacity=.26+.5*t
 m.material.opacity=.21+.11*t
}
function warn(g,e){
 const p=g.p,i=e.final?e.seal:p.zone,attacks=regions[i].attacks
 const cycle=[...(!e.final?[attacks[0]]:[]),...(i===3?[]:['sweep']),...attacks.slice(1)]
 const type=cycle[e.phase++%cycle.length]
 e.state=type;e.timer=styles[i].wind
 if(i===2)e.mist=999
 telegraph(g,e,e.timer)
 if(type===attacks[0])return signature(g,e,type)
 function mark(o,geo,angle,test,delay=0,life=.22,area=null){
   const mesh=g.fx.make(o,geo,0xff1735,.55,.088+g.hazards.length*.005)
   mesh.rotation.order='YXZ';mesh.rotation.x=-Math.PI/2;mesh.rotation.y=angle
   mesh.visible=!delay
   if(area.r)caution(mesh.material,area.r)
   else caution(mesh.material,area.w,area.l)
   g.hazards.push({mesh,test,area,wind:e.timer,attack:e.attack,delay:e.timer+delay,life,cd:0,type,owner:e})
 }
 const circle=(x,z,r,inner=0,delay=0,life)=>mark({x,z},new T.RingGeometry(inner,r,52),0,
   q=>{const d=Math.hypot(q.x-x,q.z-z);return d<=r&&d>=inner},delay,life,{x,z,r,inner})
 const line=(x,z,w,l,a,delay=0)=>mark({x,z},new T.PlaneGeometry(w,l),a,
   q=>Math.abs((q.x-x)*Math.cos(a)-(q.z-z)*Math.sin(a))<w/2&&Math.abs((q.x-x)*Math.sin(a)+(q.z-z)*Math.cos(a))<l/2,delay,.22,{x,z,w,l,a})
 const {x,z}=p,t=Math.PI
 switch(type){
  case 'sweep':circle(e.x,e.z,i===0?7:5.4);break
  case 'acid':for(const j of [-1,0,1])circle(x+j*4,z-j*j*2,2.2,0,0,1.65);break
  case 'quake':circle(e.x,e.z,7);circle(e.x,e.z,10,7,.26);break
  case 'grid':for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++)line(x+j*4,z+k*4,2.7,2.7,0);break
  case 'wall':for(const j of [-1,0,1])line(x,z+j*5,2.6,17,t/2,j*.28+.28);break
  case 'spores':for(let j=0;j<6;j++)circle(x+Math.cos(j*1.25)*j,z+Math.sin(j*1.25)*j,1.68,0,j*.19,1.4);break
  case 'bloom':for(let j=0;j<5;j++)circle(e.x+3.62*Math.sin(j*1.257),e.z+3.62*Math.cos(j*1.257),1.97);break
  case 'pulse':for(let j=0;j<4;j++)line(x,z,1.8,26,j*t/4,j*.11);break
  case 'beams':for(const j of [-1,0,1])line(x+4*j,z,1.86,19,.16);break
  case 'storm':for(let j=0;j<7;j++)circle(x+Math.sin(j)*j,z+Math.cos(j)*j,2.35,0,j*.15);break
  case 'nova':circle(e.x,e.z,5.25);circle(e.x,e.z,12,7,.45);break
 }
}
function drift(g,b,a,d){
 const o={x:b.x,z:b.z}
 g.world.move(o,d*Math.sin(a),d*Math.cos(a),1.18)
 if(dist(o,b.home)>13)return false
 return travel(g,b,o.x-b.x,o.z-b.z)
}
function blink(g,b){
 g.fx.summon(b,0x64f6bc)
 const base=bearing(b,b.home)
 for(let j=0;j<12;j++){
   const a=base+(j+1)*2.4
   const o={x:b.x,z:b.z}
   g.world.move(o,10*Math.sin(a),10*Math.cos(a),1.18)
   if(dist(b,o)<8||dist(o,b.home)>12||dist(o,g.p)>13)continue
   const face=bearing(o,g.p)
   if(!vacant(g,b,o.x,o.z,face))continue
   if(g.companion&&contact(g.companion,{...b,...o,solidYaw:face})?.gap<2.5)continue
   b.x=o.x;b.z=o.z;b.angle=face;b.solidYaw=face;b.blinked=g.time;b.startX=b.x;b.startZ=b.z;break
 }
 b.angle=bearing(b,g.p);b.blink=4.5
 g.fx.summon(b,0x64f6bc)
 if(!g.p.eye)illusions(g,b,b.final?3:2)
}
function kite(g,b,d,dt){
 b.evade=Math.max(0,(b.evade||0)-dt)
 const face=bearing(b,g.p)
 if(b.retreat>0){
   const step=Math.min(b.retreat,dt*16)
   if(!drift(g,b,b.escapeAngle,step))b.retreat=0
   else b.retreat-=step
 }else if(d<6&&!b.evade){
   b.evade=3
   for(const side of [0,1,-1,1.55,-1.55,2.1,-2.1])
     if(dist({x:b.x+8*Math.sin(face+Math.PI+side),z:b.z+8*Math.cos(face+Math.PI+side)},b.home)<=13){
       b.escapeAngle=face+Math.PI+side;b.retreat=8
       g.fx.ring(b,3,0xffb860,.5);break
     }
 }else{
   const side=b.orbit||1
   const angle=face+side*(Math.PI/2+Math.max(-1.24,Math.min(1.4,(12.9-d)*.43)))
   if(!drift(g,b,angle,dt*7.55)){
     b.orbit=-side
     drift(g,b,bearing(b,b.home),dt*6)
   }
 }
 b.angle=bearing(b,g.p)
}
function bossAI(g,e,d,dt){
 const p=g.p
 if(!e.final&&(p.stage!==7||dist(p,e.home)>16)){
   if(e.seen){
     clearCopies(g,e);endWave(g);g.horde?.vanish();e.waves=e.fightTime=0
     g.sound.song?.('field');e.retreat=0
     Object.assign(e,{state:'idle',timer:.7,seen:false,phase:0,mist:0,showFor:0,chainIndex:0,blink:4.5,wind:0})
     for(const h of g.hazards)g.fx.remove(h.mesh)
     g.hazards=[]
   }
   const home=dist(e,e.home)
   if(home>.01){
     const u=Math.min(1,dt*7/home)
     travel(g,e,(e.home.x-e.x)*u,(e.home.z-e.z)*u)
   }
   return
 }
 if(!e.seen){
   if(d>10)return
   e.seen=true;g.sound.song?.('boss');e.timer=1.1;g.sound.play('boss',.68,1,e,true)
   g.ui.dialog('bossName',[g.s.threat[p.zone]],()=>{
     g.ui.play();g.ui.introBoss(p.zone)
     if(p.zone===2){e.mist=999;illusions(g,e,2)}
   })
   return
 }
 if(e.final&&sealTick(g,e,dt))return
 const i=e.final?e.seal:p.zone,profile=styles[i]
 e.reveal=Math.max(0,(e.reveal||0)-dt)
 if(i===2){
   e.blink=(e.blink??4.5)-dt
   if(e.blink<=0)blink(g,e)
   if(p.eye&&e.copies?.length)clearCopies(g,e)
 }
 if(i===3&&e.state!=='landed'&&(d>3.4||e.timer<=1.1))kite(g,e,d,dt)
 if(e.state==='idle'){
   const target=bearing(e,p)
   if(i===1){
     const a=target-e.angle,turn=dt*70*Math.PI/180
     e.angle+=Math.max(-turn,Math.min(turn,Math.atan2(Math.sin(a),Math.cos(a))))
   }else e.angle=target
   if(i===2){
     if(d>3.4)drift(g,e,e.angle+.85,dt*profile.speed)
   }else if(i!==3&&d>3.35){
     if(i===4&&d>6.4&&e.timer<.96){
       e.state='charge';e.timer=.3
     }else move(g,e,dt*profile.speed)
   }else e.walk=0
   if(e.timer<=0&&d<profile.range)warn(g,e)
 }else if(e.state==='charge'){
   move(g,e,Math.min(.3,Math.max(0,e.timer+dt),dt)*21)
   if(e.timer<=0){e.state='idle';e.timer=.13}
 }else if(e.timer<=0){
   if(['stuck','exposed','landed','rest'].includes(e.state)){
     e.state='idle';e.timer=profile.rest;return
   }
   e.swing=.5
   if(i===0){
     e.state='stuck';e.timer=1.6;g.fx.ring(e,7,0xffaf51,.59)
     g.fx.ripple?.({x:e.x+3*Math.sin(e.angle),z:e.z+3*Math.cos(e.angle)},.4,.02,1.3,.5)
   }
   if(i===1){e.state='exposed';e.timer=2}
   if(i===2){e.state='idle';e.timer=profile.rest;e.reveal=1.5}
   if(i===3||i===4){
     e.chainIndex=((e.chainIndex||0)+1)%3
     if(e.chainIndex){e.state='idle';e.timer=profile.rest}
     else{e.state=i===3?'landed':'rest';e.timer=i===3?2:1.2}
   }
 }
}
function smallAI(g,e,d,dt){
 const fly=e.kind==='bat'||e.kind==='drone',p=g.p
 if(e.state==='leap'){
   const t=1-Math.max(0,e.timer)/.415
   e.lift=fly?-.45*Math.sin(t*Math.PI):arc(t*.415,.415)
   if(d>1)move(g,e,dt*(fly?9:6))
   if(d<1.58&&!e.touched){
     e.touched=true
     hurt(g,+((4+e.level)*1.6).toFixed(1),e.angle)
   }
   if(e.timer<=0){e.state='idle';e.timer=1.6;e.lift=0}
 }else if(e.state==='ready'){
   e.lift=-.06;e.touched=false
   if(e.timer<=0){e.state='leap';e.timer=.415;e.touched=false;g.sound.play('cry',.38,fly?1.17:.64,e)}
 }else if(e.minion||d<10&&dist(e,e.home)<16){
   e.angle=bearing(e,p)
   if(d>2.42){move(g,e,dt*2.88)}
   else if(e.timer<=0){
     e.state='ready';e.timer=fly?.58:.54
     telegraph(g,e,e.timer)
     const reach=(fly?9:6)*.415
     const o={x:e.x+Math.sin(e.angle)*reach/2,z:e.z+Math.cos(e.angle)*reach/2}
     const mesh=g.fx.make(o,new T.PlaneGeometry(3.16,reach+3.16),0xff132e,.38,.105)
     mesh.rotation.set(-Math.PI/2,e.angle,0,'YXZ');caution(mesh.material,3.16,reach+3.16)
     g.hazards.push({owner:e,melee:true,type:'leap',mesh,delay:e.timer,wind:e.timer,test:()=>false})
   }
 }else if(dist(e,e.home)>.21){
   e.angle=bearing(e,e.home);move(g,e,dt*2.55)
 }
}
export function updateEnemies(g,dt){
 const p=g.p
 decay(g,dt)
 if(p.dead)return
 dissolve(g)
 g.hazards=g.hazards.filter(h=>{
   h.delay-=dt
   if(!h.owner.hp||h.owner.caught||h.owner.stagger&&h.delay>0){g.fx.remove(h.mesh);return false}
   if(h.delay>h.wind)return true
   h.mesh.visible=true
   if(h.delay>0){fill(h);return true}
   if(h.melee){g.fx.remove(h.mesh);return false}
   if(h.fill)h.fill.visible=false
   if(!h.fired){
     h.fired=true
     g.sound.play(h.unique?'boss':'heavy',h.unique?.75:.36,1,h.unique?h.owner:h.mesh.position,h.unique)
     g.fx.erupt?.(h,g.p.duel?h.owner.seal:g.p.zone)
     if(h.unique)strike(g,h)
   }
   h.life-=dt
   if(h.life<=0){g.fx.remove(h.mesh);return false}
   if(h.unique){
     h.mesh.visible=h.type!=='veil'||!p.eye
     if(h.mesh.visible){animateField(h);g.fx.field?.(h,dt)}
     return true
   }
   h.mesh.material.color.set(h.type==='acid'?0xa7ec48:0xffad54);h.mesh.material.opacity=.8
   h.cd-=dt
   if(h.test(p)&&h.cd<=0){hurt(g,attackPower(g),g.boss.angle);h.cd=.94}
   return true
 })
 for(const e of g.foes){
   if(!e.clone)friction(g,e,dt)
   const d=dist(p,e),heading=e.angle
   e.travel=null
   e.wind=Math.max(0,(e.wind||0)-dt)
   e.timer-=dt;e.swing=Math.max(0,e.swing-dt);e.squash=Math.max(0,(e.squash||0)-dt)
   if(e.boss)e.solidYaw=heading
   if(e.clone){
     if(e.hp&&e.owner.hp){
       e.angle=bearing(e,p)
       e.actor.pose(e,g.time)
     }
     continue
   }
   if(e.hp<=0)e.fall=Math.min(1,e.fall+dt*2.33)
   else if(e.caught){e.walk=0;e.lift=.19+.09*Math.sin(g.time*16)}
   else if(e.rise>0){
     e.rise=Math.max(0,e.rise-dt)
     e.actor.root.scale.setScalar(.75*(1-(e.rise/.47)**3))
   }
   else if(e.stagger){
     e.stagger=Math.max(0,e.stagger-dt)
     if(e.stagger<1e-8){e.stagger=0;e.poise=100;e.state='idle';e.timer=1.1}
   }
   else if(e.boss)bossAI(g,e,d,dt)
   else if(d<36||dist(e,e.home)>.25)smallAI(g,e,d,dt)
   if(e.boss&&e.hp>0&&e.blinked!==g.time)orient(g,e,heading,dt)
   if(e.boss)e.solidYaw=undefined
   if(e.travel==null||e.state!=='idle')e.walk=0
   if(e.hp>0&&d<15&&e.walk&&e.state==='idle'&&g.time>=(e.stepAt||0)){
     g.sound.play('step',e.boss?.47:.26,e.boss?.67:1.2,e)
     e.stepAt=g.time+(e.boss?.44:.33)
   }
   if(e.boss&&e.walk&&d<16){
     const beat=Math.floor(e.walk/Math.PI+.5)
     if(beat>0&&beat!==e.footBeat){
       const side=(beat%2?1:-1)*.5
       g.fx.rollDust?.({x:e.x+side*Math.cos(e.angle),z:e.z-side*Math.sin(e.angle),angle:e.angle})
     }
     e.footBeat=beat
   }else e.footBeat=0
   e.actor.root.visible=d<38&&e.fall!==1
   e.weak=p.eye>0||e.reveal>0

 }
 dissolve(g)
 for(const e of g.foes)if(!e.clone&&e.actor.root.visible)e.actor.pose(e,g.time+e.home.x)
 if(g.foes.some(e=>(e.minion||e.clone)&&!e.hp))g.foes=g.foes.filter(e=>{
   if(!(e.minion||e.clone)||e.hp)return true
   g.scene.remove(e.actor.root)
   return false
 })
}
