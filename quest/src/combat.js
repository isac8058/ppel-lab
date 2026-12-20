import {impulse,inReach,arc as flight} from './bodies.js'
import {segment,nextSeal,victory,repel,clearCopies} from './seals.js'
import {charge,beats,scatter,endWave,finishRelease,colors} from './special.js'
import {reach,halfArc,atAngle,cut,wrap,progress} from './motion.js'
import * as T from 'three'
import {dist,at,entrance,regions} from './data/regions.js'
import {height} from './world.js'
import {moveAngle,power,gain,need,maxHP,maxMP} from './player.js'
import {loot,blades} from './items.js'
export const bearing=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z)
export function aim(g,r){
 const p=g.p
 let best,score=Infinity
 for(const e of g.foes){
   if(e.hp<=0||e.clone||e.boss&&!e.seen)continue
   const d=dist(e,p),a=bearing(p,e),dot=Math.max(Math.cos(p.angle-a),Math.cos(g.yaw-a))
   if(d>r||d>3&&dot<.67)continue
   if(d-dot*1.4<score){best=e;score=d-dot*1.4}
 }
 if(best)p.angle=bearing(p,best)
}
export function attack(g,buffer=false){
 const p=g.p
 if(g.finishing||g.restoring||p.dead||g.mode!=='play')return
 if(g.freeze||p.slash||p.roll){if(buffer)p.buffer=.21;return}
 let nearest=4,heading=p.angle
 for(const e of g.foes){
   if(!e.hp||e.boss&&!e.seen)continue
   const d=dist(p,e),a=bearing(p,e)
   if(d<=nearest&&Math.abs(wrap(a-p.angle))<=Math.PI/3){
     nearest=d;heading=a
   }
 }
 p.angle=heading
 p.previousCombo=p.recovery>.065?p.combo:0
 p.combo=p.chain?(p.combo%3)+1:1;p.chain=.91;p.slash=.25;p.winding=true;p.buffer=0
 // Keep the heading through the stroke, even if another action turns the caster.
 g.stroke={combo:p.combo,angle:heading,hits:new Set(),cursor:-1}
}
export function resolveSwing(g){
 const {p,stroke}=g
 if(!stroke)return
 const {angle,combo,hits}=stroke
 if(p.winding){
   p.winding=false
   stroke.critical=p.perfect;p.perfect=false
   g.sound.play('swing');g.fx.arc(p,stroke)
 }
 const end=progress(p.slash)
 for(const e of g.foes){
   if(!e.hp||e.boss&&!e.seen||hits.has(e))continue
   const a=bearing(p,e),relative=wrap(a-angle),d=dist(p,e)
   if(!inReach(p,e,reach(combo,e.boss)+1.84*((e.size||1)-1))||Math.abs(relative)>=halfArc(combo))continue
   const u=atAngle(combo,relative)
   if(u>end||u<stroke.cursor)continue
   hits.add(e)
   // Hold the blade on the contact point during hit stop, even at low fps.
   p.contactPhase??=u
   const edge=cut(combo,u,p.sword)
   const range=Math.min(d,Math.max(edge.r,d-(e.boss?1.4:.49)))
   if(range>edge.r){
     const from={x:p.x+edge.r*Math.sin(a),z:p.z+edge.r*Math.cos(a)}
     g.fx.extend(from,range-edge.r,a,edge.tip.y,blades[p.sword].color)
   }
   const contact={x:p.x+range*Math.sin(a),z:p.z+range*Math.cos(a),y:edge.tip.y,angle:a}
   damage(g,e,power(p)*[0,1,1.13,1.5][combo],a,'sword',false,stroke.critical,true,null,contact)
 }
 stroke.cursor=end
 stroke.visibleUntil=p.contactPhase??end
 if(end===1)g.stroke=null
}
export function shake(g,n){
 g.trauma=Math.min(1,(g.trauma||0)+n)
}
// A delayed wave, grid and bloom can each contain several overlapping marks.
// All pieces of one warning share a single reward.
export function threats(g){
 const p=g.p,list=[]
 for(const h of g.hazards){
   if(h.delay>0&&!h.fired&&!h.melee&&!h.attack?.dodged&&h.owner?.hp!==0&&h.test(p))
     list.push({delay:h.delay,attack:h.attack||h,type:h.type})
 }
 for(const e of g.foes){
   if(!e.hp||e.caught||e.boss||e.attack?.dodged||!['leap','ready'].includes(e.state)||e.state==='leap'&&e.touched)continue
   // Entry into the moving contact disc, including the transverse offset.
   const x=p.x-e.x,z=p.z-e.z,dx=Math.sin(e.angle),dz=Math.cos(e.angle)
   const along=x*dx+z*dz,cross=x*dz-z*dx
   if(Math.abs(cross)>=1.58)continue
   const half=Math.sqrt(1.58**2-cross*cross)
   if(along< -half)continue
   const travel=Math.max(0,along-half)/(['bat','drone'].includes(e.kind)?9:6)
   if(travel>(e.state==='ready'?.415:e.timer))continue
   list.push({delay:travel+(e.state==='ready'?e.timer:0),attack:e.attack||e,type:'leap'})
 }
 return list
}
export function roll(g){
 const p=g.p
 if(p.roll||p.immune||p.dead||g.freeze||g.finishing)return
 const danger=threats(g).filter(h=>h.delay<=(g.mobile?.25:.2)+1e-8)
 p.angle=moveAngle(g)??p.angle
 p.bump=null;g.sound.play('roll');p.roll=.45;p.immune=.69;p.recovery=0;p.slash=0;p.winding=false;g.stroke=null
 if(!danger.length)return
 for(const h of danger)h.attack.dodged=true
 const b=g.boss
 if((b?.kind==='tyrant'||b?.seal===4)&&b.attack?.dodged){
   b.stagger=1.5;b.state='down';b.timer=1.5;b.wind=b.swing=b.chainIndex=0
 }
 const old=p.hp
 p.hp=Math.min(maxHP(p),+(old+maxHP(p)*.05).toFixed(2))
 charge(g,.5)
 p.perfectDodges++;p.maxPerfectDodges=Math.max(p.maxPerfectDodges,p.perfectDodges)
 p.perfect=true;g.slow=.4;g.ui.toast(g.s.perfect);g.trail=.4;g.director?.afterimage();g.sound.play('cut')
 if(p.hp>old)g.ui.float(p,'+'+(+(p.hp-old).toFixed(2))+' HP','heal',2.48)
 g.commit()
}
export function treasure(g){
 const p=g.p
 if(p.zone<0||p.chests[p.zone]||dist(p,{x:.63,z:13})>2.24)return
 p.chests[p.zone]=true;p.materials++;p.gold+=25;charge(g,10)
 g.fx.ring(p,2.8,0xffcf54,.64);g.sound.play('get')
 g.ui.toast(g.s.chest+' · '+g.s.gold+' +25 · '+g.s.ore+' +1 · '+g.s.special+' +50%')
 g.commit()
}
export function stagger(g,e,amount){
 if(!e.boss||e.final||e.stagger>0||e.breaks>=2)return
 e.poise=Math.max(0,(e.poise??100)-amount)
 if(e.poise)return
 e.breaks=(e.breaks||0)+1;g.p.staggerCounts[g.p.zone]=e.breaks
 e.stagger=3;e.state='down';e.timer=3;e.walk=e.swing=0
 g.hazards=g.hazards.filter(h=>{if(h.delay<=0||h.owner!==e)return true;g.fx.remove(h.mesh);return false})
 g.fx.ring(e,4,0xffec77,.57);g.sound.play('heavy',.58,1,e)
}
export const noisy=g=>g.hazards?.some(h=>h.type==='noise'&&h.delay<=0&&h.test(g.p))
export function guarded(g,e,a){
 return e.kind==='golem'&&!e.stagger&&e.state!=='exposed'&&Math.cos((a??bearing(g.p,e))+Math.PI-e.angle)>=.5
}
function amount(g,e,n,source,strong,forced,a){
 const p=g.p
 if(source==='sword'){
   if(p.oxide>0)n*=.5
   if(e.kind==='king'&&!e.stripped)n*=.3
 }
 if(!strong&&guarded(g,e,a))n*=.25
 if(e.state==='stuck')n*=1.5
 // Guided bolts strike the exposed receiver even with zero IF.
 if(e.kind==='wraith'&&source==='bolt')n*=p.unsealed[3]?3.6:6.2
 if(e.state==='landed')n*=2
 if(!strong&&!e.final&&e.mist>0&&!p.eye&&!e.reveal)n*=.25
 if(source==='magic'&&noisy(g))n*=.5
 const sword=source==='sword',last=sword&&p.combo===3,helper=source==='helper'
 const crit=forced||(!helper&&p.eye>0&&Math.random()*100<p.crit)
 if(crit)n*=2
 if(e.stagger>0)n*=1.5
 if(strong)n*=2.5*(1+(Number(strong)-1)*.5)
 return {n:+n.toFixed(3),crit}
}
// Freeze the modifiers once per spell. Round cumulative damage so the final HP
// matches a single hit even for very small attacks and fractional debuffs.
export function volley(g,e,n,a,source,strong){
 if(!e.hp||e.boss&&!e.seen)return
 if(e.clone||e.final&&e.seal>=0)return damage(g,e,n,a,source,strong)
 const hit={epoch:e.epoch,...amount(g,e,n,source,strong,false,a),e,a,source,strong,count:beats(Number(strong)),index:0,sum:0,wait:0}
 ;(g.hits??=[]).push(hit)
 beat(g,hit)
}
function beat(g,h){
 const last=++h.index===h.count
 const sum=last?h.n:+(h.n*h.index/(h.count+2)).toFixed(3)
 const part=+(sum-h.sum).toFixed(3)
 h.sum=sum;h.wait+=.112
 damage(g,h.e,part,h.a,h.source,h.strong,h.crit,last,h)
}
export function advanceHits(g,dt){
 const r=g.release
 if(r){
   r.wait-=dt
   if(r.wait<=0){
     r.wait+=.112;r.index++
     for(const e of r.targets){e.flash=.065;e.squash=.18}
     if(r.index===beats(r.level)){
       finishRelease(g)
       if(!r.main)shake(g,.52+.16*r.level)
     }else if(r.targets.length&&!r.main){
       g.sound.play('hit',.45,.82+r.index*.082,r.targets[0])
       shake(g,.1+.04*r.level)
     }
   }
 }
 if(!g.hits?.length)return
 g.hits=g.hits.filter(h=>{
   if(!h.e.hp||g.p.dead||h.e.epoch!==h.epoch)return false
   h.wait-=dt
   if(h.wait<=0)beat(g,h)
   return h.index<h.count&&h.e.hp>0
 })
}
export function damage(g,e,n,a,source='sword',strong=false,forced=false,breakHit=true,hit=null,contact=null){
 const p=g.p
 if(!e.hp||e.caught||e.boss&&!e.seen)return
 if(e.clone){
   if(!e.owner.final){e.hp=0;e.actor.root.visible=false;g.fx.summon(e,0x64f6bc)}
   return
 }
 if(e.final&&e.seal>=0){repel(g,e);return}
 if(!strong&&guarded(g,e,a))repel(g,e)
 const sword=source==='sword',helper=source==='helper'
 const score=hit?{n,crit:forced}:amount(g,e,n,source,strong,forced,a)
 const crit=score.crit;n=score.n
 const last=hit?hit.index===hit.count:sword&&p.combo===3
 const floor=e.final?segment*(5-e.stageIndex):0
 n=Math.min(e.hp-floor,+n.toFixed(3));e.hp=Math.max(floor,+(e.hp-n).toFixed(3))
 if(e.final&&!e.hp)return victory(g,e)
 if(e.boss&&!e.hp)g.sound.landVictory?.(p.level<12&&p.xp+100>=need(p))
 e.hitAngle=a;e.flash=.08;e.squash=e.kind==='king'?0:.23
 if(!helper){
   p.streak=g.time-p.lastHit<=2?p.streak+1:1;p.lastHit=g.time;p.maxCombo=Math.max(p.maxCombo,p.streak)
   if(!strong)charge(g,.5)
   if(e.hp&&breakHit&&!(sword&&e.kind==='king'&&!forced))stagger(g,e,sword&&forced?48:strong?54+18*(strong-1):hit?2.6:last?4.6:2.6)
   const force=hit&&strong?(last?.50+.16*strong:.1+.045*strong):hit?(last?.89:.19):crit?.62:last?.47:sword?.31:.2
   shake(g,force)
   if(sword){
     g.freeze=Math.max(g.freeze||0,last||crit?.11:.07)
     if(g.mobile&&navigator.vibrate)navigator.vibrate(crit?30:15)
   }
 }
 if(hit){
   g.freeze=Math.max(g.freeze||0,last?.12:.035)
   g.sound.play('hit',last?.8:.46,.82+hit.index*.082,e)
   if(last){
     g.fx.ring(e,strong?3.9+1.3*strong:3.4,colors[+strong]||0xffe086,.58)
     g.sound.play('boss',strong?.48:.25,1.4,e,true)
   }
   g.ui.impacts?.(hit,n,last)
 }else{
   g.sound.play(helper?'cut':'hit',helper?.18:.52,1,e)
   g.ui.float(e,(crit?'✦ ':'')+n,crit?'critical':'hit',e.boss?2.85:1.56)
 }
 g.fx.spark(contact||e,hit?0x86ebff:blades[p.sword].color,last||!hit&&(crit||strong))
 const push=hit?(last?.28:.055)*(e.boss?.26:1):e.boss?.046:helper?.08:last?.61:.27
 if(!e.final&&e.kind!=='king')impulse(e,a,push)
 e.actor?.pose(e,g.time)
 if(e.final&&e.hp===floor)return nextSeal(g,e)
 if(e.hp)return
 if(e.minion){scatter(g,e);return}
 e.fall=0;e.state='fallen';e.lift=0;p.kills++
 if(e.boss){
   clearCopies(g,e);finishRelease(g);endWave(g)
   p.cleared=p.zone+1;p.portal=p.portals[p.zone]=[e.x,e.z];e.seen=false;p.oxide=p.cut=p.forgot=0
   g.hazards.forEach(h=>g.fx.remove(h.mesh));g.hazards=[]
 }else p.defeated.push(e.index)
 loot(g,e);gain(g,e.boss?100:20);g.commit()
 if(e.boss){
   g.sound.song?.('victory');g.slow=.6;shake(g,.94)
   g.finishing=()=>g.ui.dialog('bossName',[g.s.defeat[p.zone]],()=>{
   g.restoring=3.2
   g.ui.setup();g.ui.play()
   g.ui.say(g.companion.data,g.s.victory)
   // The reward queue already played unlock, even if this dialogue stayed open.
   g.fx.ring(e,16,0xffe786,3.4)
   })
 }
}
export function impact(g,a,large=false,push=.46){
 const p=g.p
 p.hitAngle=a;p.immune=.6;p.flash=.1
 g.red=.38;shake(g,large?.85:.61)
 if(large){g.shock=.4;g.sound.dull?.()}
 g.sound.play('heavy',.76,.74)
 impulse(p,a,large?.73:push)
}
export function hurt(g,n,a,push=.46,tick=false,large=false){
 const p=g.p
 if((p.immune&&!tick)||p.dead)return false
 p.hp=Math.max(0,+(p.hp-n).toFixed(2));if(!tick)p.hitsTaken++
 if(!tick)impact(g,a,large,push)
 else {g.red=.22;p.flash=.08;g.sound.play('heavy',.26)}
 g.ui.float(p,'−'+n,'hurt',2.26)

 if(!p.hp){
   p.dead=1.8;p.roll=0;p.deaths++
   g.input.reset();g.ui.toast(p.duel?g.s.retry:g.s.dead)
 }
 return true
}
export function revive(g,dt){
 const p=g.p
 p.dead=Math.max(0,p.dead-dt);p.fall=Math.min(1,(1.8-p.dead)*2.8)
 if(!p.dead){
   Object.assign(p,at(entrance),{hp:maxHP(p),mp:maxMP(p),immune:2,angle:Math.PI,fall:0,flash:0})
   if(p.duel)return g.enterDuel()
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
 function arc(o,stroke){
   const tier=o.sword,combo=o.combo,wide=combo===3
   const angle=halfArc(combo)*2,r=1.8+tier*.237
   const vertices=[],colors=[],samples=[],origin={x:o.x,z:o.z},yaw=o.angle
   function vertex(t,dr,y,c){
     const {a,r,tip}=cut(combo,t,tier)
     samples.push({t,x:(r+dr)*Math.sin(a),y:y+tip.y,z:(r+dr)*Math.cos(a)})
     vertices.push(0,0,0)
     colors.push(c.r,c.g,c.b)
   }
   function ribbon(n,offset,y,width,color,bright,pattern=0){
     const hue=new T.Color(color),edge=hue.clone().multiplyScalar(bright)
     function point(i,j){
       const t=i/n,w=Math.sin(t*Math.PI)**.55
       const curl=pattern===1?.15*Math.sin(22*t+y*23):0
       const fire=pattern===2&&j?(.2+.19*Math.cos(i*39))*w:0
       vertex(t,offset-w*width*j-fire+curl*.47,y+curl,j?hue:edge)
     }
     for(let i=0;i<n;i++){
       point(i,0);point(i+1,0);point(i,1);point(i,1);point(i+1,0);point(i+1,1)
     }
   }
   if(!tier){
     ribbon(24,0,0,.48,0xa65024,1.82)
     ribbon(24,.016,.018,.056,0xffce79,1.5)
   }else if(tier===1){
     ribbon(49,0,0,.22,0xfd5012,3.2,2)
     ribbon(44,.035,.014,.098,0xffcc41,3)
     ribbon(33,-.38,.08,.052,0xf74409,3,1)
   }else if(tier===2){
     for(let j=-2;j<=2;j++)ribbon(60,.16*j,.112*j,.044,0xc3efff,4,1)
   }else if(tier===3){
     for(let j=0;j<3;j++)ribbon(36,-.28*j,.12*j,.19,[0x3dffe4,0x027881,0x07a19a][j],2.8)
     for(let j=0;j<24;j++){
       const t=j/25,d=-.44-.48*Math.sin(j*19)**2,y=.22+.24*Math.cos(j)
       const c=new T.Color(j%2?0x1dcfca:0x154963).multiplyScalar(2.4)
       for(const [u,v] of [[0,0],[1,0],[0,1],[0,1],[1,0],[1,1]])vertex(t+.027*u,d-v*.16,y+u*.074,c)
     }
   }else{
     ribbon(42,0,0,.53,0x095af6,3.5)
     ribbon(42,.048,.025,.067,0x96e9ff,4)
     const c=new T.Color(0x82faff).multiplyScalar(3.4),n=wide?27:16
     for(let j=1;j<n;j++){
       function point(k,q){
         const a=k*Math.PI/3,size=q?.177:.219
         vertex(j/n+size*Math.sin(a)/(r*angle),-.21+size*Math.cos(a),.06,c)
       }
       for(let k=0;k<6;k++){
         point(k,0);point(k+1,0);point(k,1);point(k,1);point(k+1,0);point(k+1,1)
       }
     }
   }
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
   const m=make(o,geo,0xffffff,.95)
   m.material.vertexColors=true;m.rotation.y=yaw;m.frustumCulled=false
   // Anchor each strip in the world as the moving player sweeps past it.
   // Pausing for an impact pauses the leading edge as well.
   const xyz=geo.attributes.position,live=typeof stroke==='object'
   let last=-1
   function paint(){
     if(last===1)return
     const end=live?Math.max(0,stroke.visibleUntil??stroke.cursor):1
     if(end===last)return
     const {tip}=cut(combo,end,tier)
     const dx=o.x-origin.x,dz=o.z-origin.z
     const x=dx*Math.cos(yaw)-dz*Math.sin(yaw),z=dz*Math.cos(yaw)+dx*Math.sin(yaw)
     const dy=height(o.x,o.z)-m.position.y
     for(let i=0;i<samples.length;i++){
       const v=samples[i]
       if(v.t<=last)continue
       const q=v.t<=end?v:tip
       xyz.setXYZ(i,q.x+x,q.y+dy,q.z+z)
     }
     xyz.needsUpdate=true;last=end
   }
   paint()
   anim(m,.52,u=>{paint();m.material.opacity=.97*(1-u*u)})
 }
 // A short streak connects a distant enemy's surface to the metal tip.
 // This keeps the original reach, including on the short wooden sword.
 function extend(from,length,yaw,y,color){
   const m=make(from,new T.CylinderGeometry(.016,.08,length,7),color,.86,y)
   m.rotation.set(Math.PI/2,yaw,0,'YXZ')
   m.translateY(length/2);m.material.color.multiplyScalar(3.1)
   anim(m,.37,u=>{m.material.opacity=.86*(1-u);m.scale.x=m.scale.z=1-u})
 }
 function summon(o,color){
   ring(o,1.45,color,.78)
   const m=new T.InstancedMesh(new T.IcosahedronGeometry(1),
     new T.MeshBasicMaterial({color:0xc6bbda,transparent:true,depthWrite:false}),10)
   m.position.set(o.x,height(o.x,o.z),o.z);m.frustumCulled=false;scene.add(m)
   const q=new T.Object3D()
   function smoke(u){
     for(let i=0;i<m.count;i++){
       const a=i*2.4,r=.32+.5*u
       q.position.set(Math.sin(a)*r,.1+u*(.58+.48*Math.sin(i)),Math.cos(a)*r)
       q.scale.setScalar((.19+.15*Math.sin(i*4)**2)*(1+u))
       q.updateMatrix();m.setMatrixAt(i,q.matrix)
     }
     m.instanceMatrix.needsUpdate=true;m.material.opacity=.71*(1-u)
   }
   smoke(0);anim(m,.79,smoke)
 }
 // A defeated summon leaves combat immediately. Its detached display
 // finishes the fall independently of the roster or the next spawn.
 function topple(e,angle){
   if(!e.actor.body||!e.actor.root.visible)return
   const parent=new T.Group(),model=e.actor.body.clone()
   parent.position.copy(e.actor.root.position);parent.quaternion.copy(e.actor.root.quaternion)
   const scale=e.actor.root.scale.x,dir=angle-e.actor.root.rotation.y
   parent.add(model);scene.add(parent)
   const x=model.rotation.x,z=model.rotation.z
   anim(parent,.32,u=>{
     const k=u*u*(3-2*u)
     model.rotation.x=x+1.52*k*Math.cos(dir)
     model.rotation.z=z-1.52*k*Math.sin(dir)
     parent.position.y=height(e.x,e.z)+flight(u*.32,.32)
     parent.position.x=e.x+.55*k*Math.sin(angle)
     parent.position.z=e.z+.55*k*Math.cos(angle)
     parent.scale.setScalar(scale*(1-k*k))
   })
   // This clone shares its geometry and materials with live GLB instances.
   parent.userData.borrowed=true
 }
 function rollDust(o){
   const m=new T.InstancedMesh(new T.IcosahedronGeometry(1),
     new T.MeshBasicMaterial({color:0xeac895,transparent:true,depthWrite:false}),4)
   const q=new T.Object3D()
   m.position.set(o.x,height(o.x,o.z)+.035,o.z)
   m.rotation.y=o.angle;m.frustumCulled=false;scene.add(m)
   function drift(u){
     for(let j=0;j<4;j++){
       const r=(.075+j*.018)*(1+.52*u)
       q.position.set((j%2?1:-1)*(.084+(.32+j*.062)*u),u*(.135+j*.065),-.077*j-.31*u)
       q.scale.set(r,.72*r,r);q.updateMatrix();m.setMatrixAt(j,q.matrix)
     }
     m.instanceMatrix.needsUpdate=true
     m.material.opacity=.55*(1-u)**1.6
   }
   drift(0);anim(m,.32,drift)
 }
 function spark(o,color=0xffba35,big=false){
   const m=new T.InstancedMesh(new T.OctahedronGeometry(),new T.MeshBasicMaterial(),big?36:21)
   m.position.set(o.x,height(o.x,o.z)+(o.y??(o.boss?2:1.14)),o.z);scene.add(m)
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
   burst(.025);m.material.transparent=true;m.material.depthWrite=false
   anim(m,.49,u=>{burst(u);m.material.opacity=1-u*u})
   const flash=make(o,new T.RingGeometry(.926,1,48),color,1,o.y??(o.boss?2:1.14))
   flash.material.color.multiplyScalar(4);flash.rotation.y=o.angle||0
   anim(flash,.47,u=>{flash.scale.setScalar(.17+u*(big?2.7:1.66));flash.material.opacity=1-u})
 }
 function beam(o){
   const m=make(o,new T.CylinderGeometry(.68,1.09,8,14,1,true),0xffdc65,.56,4)
   anim(m,1.25,u=>{m.material.opacity=.68*(1-u);m.scale.x=m.scale.z=1-u*.63})
   ring(o,3.3,0xffef6e,1)
 }
 function step(dt){
   list=list.filter(a=>{a.time-=dt;if(a.time<=0){if(a.m.userData.borrowed)scene.remove(a.m);else remove(a.m);return false}a.fn(1-a.time/a.total);return true})
 }
 function lightning(o){
   ring(o,6,0x8cdcff,.65)
   for(let j=0;j<7;j++){
     const x=o.x+4.7*Math.sin(j*6.28/7),z=o.z+4.7*Math.cos(j*6.28/7)
     const m=make({x,z},new T.CylinderGeometry(.048,.151,2.65,5),0xffffac,1,1.33)
     m.rotation.z=(j%2?1:-1)*.34
     const bolt=make({x,z},new T.CylinderGeometry(.047,.133,4.3,5),0xd0faff,1,4.57)
     bolt.rotation.z=-m.rotation.z*.616
     for(const v of [m,bolt])anim(v,.91,u=>v.material.opacity=1-u*u)
   }
 }
 function link(from,to,color){
   const a=new T.Vector3(from.x,height(from.x,from.z)+1.37,from.z)
   const b=new T.Vector3(to.x,height(to.x,to.z)+(to.boss?2.41:1.1),to.z)
   const m=make(from,new T.OctahedronGeometry(1),color,.96)
   m.position.lerpVectors(a,b,.5);m.lookAt(b)
   m.scale.set(.09,.09,a.distanceTo(b)/2)
   anim(m,.45,u=>{m.material.opacity=1-u;m.scale.x=m.scale.y=.1*(1-u)})
 }
 return {arc,extend,ring,beam,summon,topple,rollDust,spark,remove,make,step,lightning,link}
}
