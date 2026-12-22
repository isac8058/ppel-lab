import {impulse,inReach,arc as flight} from './bodies.js'
import {segment,nextSeal,victory,repel,clearCopies} from './seals.js'
import {charge,beats,scatter,endWave,finishRelease,colors} from './special.js'
import {reach,halfArc,atAngle,cut,wrap,progress} from './motion.js'
import * as T from 'three'
import {dist,at,entrance,regions} from './data/regions.js'
import {height} from './world.js'
import {moveAngle,power,gain,need,maxHP,maxMP} from './player.js'
import {loot,blades} from './items.js'
import {particles,kind} from './particles.js'
import {marks,mark} from './marks.js'
import {spellbook,hues} from './spellfx.js'
import {arsenal} from './arsenal.js'
import {accent,cease} from './ultimate.js'
import {noise} from './atmosphere.js'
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
 if(g.finishing||g.restoring||p.dead||g.act||g.mode!=='play')return
 if(g.freeze||p.slash||p.roll){if(buffer)p.buffer=.21;return}
 let nearest=4,heading=p.angle
 for(const e of g.foes){
   if(!e.hp||e.boss&&!e.seen)continue
   const d=dist(p,e),a=bearing(p,e)
   if(d<=nearest&&Math.abs(wrap(a-p.angle))<=Math.PI/3){
     nearest=d;heading=a
   }
 }
 if(nearest===4)heading=g.horde?.nearest(4.6,Math.PI/3)??heading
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
   if(!e.hp||e.boss&&!e.seen||hits.has(e)||e.gone||e.lift>2.6)continue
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
 // Bullets made of light break on the blade.
 for(const h of g.hazards)h.parry?.(b=>{
   if(dist(p,b)>=reach(combo,true)+.5)return false
   const u=Math.abs(wrap(bearing(p,b)-angle))<halfArc(combo)+.2?atAngle(combo,wrap(bearing(p,b)-angle)):-1
   return u<=end+.08&&u>=stroke.cursor-.08&&u>-.2
 })
 g.horde?.slash(stroke,end)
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
   if(h.mute)continue
   if(h.eta){for(const q of h.eta(p))if(!q.attack.dodged)list.push({...q,type:h.type});continue}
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
 if(p.roll||p.immune||p.dead||g.act||g.freeze||g.finishing)return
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
 g.fx.evade?.(p)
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
 return e.kind==='golem'&&!e.stagger&&!e.disarmed&&e.state!=='exposed'&&Math.cos((a??bearing(g.p,e))+Math.PI-e.angle)>=.5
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
     r.wait+=.112;r.index++;accent(g,r)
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
   clearCopies(g,e);cease(g);finishRelease(g);endWave(g);g.horde?.clear(e)
   p.cleared=p.zone+1;p.portal=p.portals[p.zone]=[e.x,e.z];e.seen=false;p.oxide=p.cut=p.forgot=0
   g.hazards.forEach(h=>g.fx.remove(h.mesh));g.hazards=[]
   g.fx.shatter?.(e,regions[p.zone].color)
 }else{p.defeated.push(e.index);g.fx.spark(e,0xffe0a0,true)}
 g.fx.gather?.(e,p,0xffd870,e.boss?60:18)
 loot(g,e);gain(g,e.boss?100:20);g.commit()
 if(e.boss){
   g.sound.song?.('victory');g.slow=1;shake(g,.94)
   g.finishing=()=>g.ui.dialog('bossName',[g.s.defeat[p.zone]],()=>{
   g.restoring=3.2
   g.ui.setup();g.ui.play()
   g.ui.say(g.companion.data,g.s.victory)
   // The reward queue already played unlock, even if this dialogue stayed open.
   g.fx.ring(e,16,0xffe786,3.4);g.fx.mend?.(e,regions[p.zone].color)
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
   p.dead=1.8;p.roll=0;p.deaths++;cease(g)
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
export function effects(scene,g){
 let list=[]
 const dust=particles(scene,g?.mobile),{sin,cos,random,PI}=Math
 // One lamp stays in the scene. Its brightness changes, never the light count.
 const lamp=new T.PointLight(0xffffff,0,17,1.7);scene.add(lamp)
 let glow=0,span=1,strength=0
 function light(o,color,power=30,time=.3,h=1.8){
   if(power<strength*glow/span)return
   lamp.position.set(o.x,height(o.x,o.z)+h,o.z);lamp.color.set(color);strength=power*.36;glow=span=time
 }
 function ripple(o,h=1.2,force=.02,speed=1.5,time=.5){g?.display?.ripple(o.x,height(o.x,o.z)+h,o.z,force,speed,time)}
 function remove(m){
   m.removeFromParent()
   // Shared shapes stay in memory. Borrowed parts belong to a living model.
   m.traverse(o=>{if(o.userData.borrowed)return;if(o.isInstancedMesh)o.dispose();if(!o.userData.shared)o.geometry?.dispose();o.material?.dispose()})
 }
 function make(o,geo,color,opacity,h=0){
   const m=new T.Mesh(geo,new T.MeshBasicMaterial({color,opacity,transparent:true,side:T.DoubleSide,depthWrite:false}))
   m.position.set(o.x,height(o.x,o.z)+h,o.z);scene.add(m);return m
 }
 function anim(m,time,fn,end){list.push({m,time,total:time,fn,end})}
 const {decal,pillar,dome,bolt}=marks(scene,anim)
 const arms=arsenal(scene,{anim,decal,pillar,dome,dust,light,ripple,remove})
 const cast=spellbook(scene,{anim,decal,pillar,dome,bolt,dust,light,ripple},g)
 // Throw particles from a point. Speed is spread between a third and the whole.
 function spray(x,y,z,n,sort,color,{speed=5,life=.5,size=.1,power=2,gravity=6,drag=1.5,up=1,yaw,cone=.8,spread=.1}={}){
   const pick=Array.isArray(color)?color:[color]
   for(let j=0,m=dust.many(n);j<m;j++){
     const a=yaw===undefined?random()*PI*2:yaw+(random()-.5)*2*cone,s=speed*(.33+.67*random()),v=random()*2-.6
     dust.put(x+(random()-.5)*spread,y+(random()-.5)*spread,z+(random()-.5)*spread,sin(a)*s,v*s*.6*up,cos(a)*s,
       life*(.6+.6*random()),size*(.6+.8*random()),pick[j%pick.length],sort,{power,gravity,drag})
   }
 }
 function ring(o,r,col,t){
   decal(o,r,mark.shock,col,col,t,{power:r>9?.65:.95,lift:.11})
   const n=Math.min(40,8+r*2.5),y=height(o.x,o.z)+.2
   for(let j=0,m=dust.many(n);j<m;j++){
     const a=j*PI*2/m+random()*.2,s=r/t*1.5
     dust.put(o.x+sin(a)*.4,y,o.z+cos(a)*.4,sin(a)*s,.5+random(),cos(a)*s,t*.8,.055+r*.004,col,kind.glow,{power:2,drag:1.5/t})
   }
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
   // A thin sheet of light fills the swept area behind the bright edge.
   const film=[],place=[],index=[],columns=wide?44:32
   for(let i=0;i<=columns;i++){
     const t=i/columns,{a,r,tip,grip}=cut(combo,t,tier)
     for(let j=0;j<4;j++){
       const k=j/3,d=.46+.54*k
       film.push({t,x:r*d*Math.sin(a),y:grip.y+(tip.y-grip.y)*d,z:r*d*Math.cos(a)});place.push(t,k)
       if(i&&j){const q=i*4+j;index.push(q-5,q-1,q,q-5,q,q-4)}
     }
   }
   const veil=new T.BufferGeometry(),flow=new T.Float32BufferAttribute(new Float32Array(film.length*3),3)
   veil.setAttribute('position',flow);veil.setAttribute('place',new T.Float32BufferAttribute(place,2));veil.setIndex(index)
   const sheet=new T.Mesh(veil,swoosh(...blazes[tier]))
   sheet.frustumCulled=false;sheet.renderOrder=4;m.add(sheet)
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
     for(let i=0;i<film.length;i++){
       const v=film[i]
       if(v.t<=last)continue
       const q=v.t<=end?v:film[Math.min(columns,Math.ceil(end*columns))*4+i%4]
       flow.setXYZ(i,q.x+x,q.y+dy,q.z+z)
     }
     if(live&&end>Math.max(0,last)){
       // Sparks leave the metal along the direction of travel.
       const {a}=cut(combo,end,tier),way=combo===2?-1:1,b=yaw+a+way*PI/2
       spray(o.x+tip.x*cos(yaw)+tip.z*sin(yaw),height(o.x,o.z)+tip.y,o.z+tip.z*cos(yaw)-tip.x*sin(yaw),
         2+tier*.8,trails[tier],blazes[tier],{speed:3.4,life:.42,size:.05+.02*(tier>2),yaw:b,cone:.5,gravity:tier===4?0:5,power:2.6})
     }
     flow.needsUpdate=true;sheet.material.uniforms.head.value=end
     xyz.needsUpdate=true;last=end
   }
   paint()
   anim(m,.52,u=>{paint();m.material.opacity=.97*(1-u*u);sheet.material.uniforms.u.value=u})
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
   const y=height(o.x,o.z)
   decal(o,1.7,mark.swirl,color,color,.95,{power:.9});pillar(o,color,color,.62,3.4,.7,.5)
   for(let j=0,n=dust.many(16);j<n;j++){
     dust.put(o.x,y+.05,o.z,.55+random()*.7,.9+random()*2.2,random()*7,.5+random()*.45,.07,j%3?color:0xffffff,kind.glow,{power:2,orbit:true})
     if(j%2)dust.put(o.x+random()-.5,y+.2,o.z+random()-.5,(random()-.5)*2.4,.5+random(),(random()-.5)*2.4,.6+random()*.4,.42,0x6a5f86,kind.smoke,{drag:1.6})
   }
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
   const y=height(o.x,o.z)+.08,s=sin(o.angle),c=cos(o.angle),soil=soils[(g?.p?.zone??-1)+1]
   for(let j=0,n=dust.many(9);j<n;j++){
     const side=(random()-.5)*1.4
     dust.put(o.x+c*side*.3,y,o.z-s*side*.3,-s*(.6+random()*1.5)+c*side,.35+random()*.8,-c*(.6+random()*1.5)-s*side,.42+random()*.3,.16+random()*.2,soil,kind.smoke,{drag:2.4,power:.9})
   }
 }
 function spark(o,color=0xffba35,big=false){
   const x=o.x,z=o.z,y=height(x,z)+(o.y??(o.boss?2:1.14)),tier=blades.findIndex(b=>b.color===color)
   dust.put(x,y,z,0,0,0,big?.26:.18,big?2:1.35,color,kind.flare,{power:big?1.5:1.8})
   dust.put(x,y,z,0,0,0,big?.4:.27,big?1.9:.95,color,kind.bubble,{power:1.2})
   spray(x,y,z,big?22:12,kind.streak,[color,color,0xfff6d0],{speed:big?11:7.5,life:.36,size:.055,power:3.2,gravity:9,drag:3.2})
   if(o.angle!==undefined)spray(x,y,z,big?14:8,kind.streak,[color,0xffffff],{speed:big?13:9,life:.3,size:.06,power:3.4,gravity:6,drag:3,yaw:o.angle,cone:.55})
   spray(x,y,z,big?12:5,tier>2?trails[tier]:kind.ember,[color,0xffe7a8],{speed:big?5.6:3.8,life:.66,size:tier===4?.1:.055,power:1.9,gravity:8.5,drag:1.2})
   light(o,color,big?46:20,big?.28:.16,o.y??1.4)
   if(big)ripple(o,o.y??(o.boss?2:1.2),.015,1.15,.4)
 }
 function beam(o){
   pillar(o,0xffc840,0xffd870,1.1,9,1.5,.75);decal(o,3.4,mark.seal,0xffc83a,0xffe08a,1.5,{power:1.15});ring(o,4.2,0xffef6e,.9)
   for(let j=0,n=dust.many(46);j<n;j++)
     dust.put(o.x,height(o.x,o.z)+.05,o.z,.7+random()*.9,1.4+random()*2.8,random()*7,.9+random()*.7,.08,j%3?0xffd860:0xffffff,j%4?kind.glow:kind.ember,{power:2.4,orbit:true})
   light(o,0xffd870,52,.9,2)
 }
 function step(dt){
   glow=Math.max(0,glow-dt);lamp.intensity=strength*(glow/span)**2
   // An effect may start others while it runs. They join on the next frame.
   const batch=list;list=[]
   const kept=batch.filter(a=>{a.time-=dt;if(a.time<=0){if(a.m.userData.borrowed)scene.remove(a.m);else remove(a.m);a.end?.();return false}a.fn(1-a.time/a.total);return true})
   list=kept.concat(list)
   dust.step(dt)
 }
 function lightning(o){
   decal(o,6,mark.shock,0x6cc8ff,0xff9ad2,.7,{power:1});decal(o,2.8,mark.seal,0xff8aca,0x9adcff,.95,{power:1.1});light(o,0xa8dcff,58,.5,2.4);ripple(o,1.2,.022,1.4,.5)
   for(let j=0;j<7;j++){
     const a=j*PI*2/7+random()*.3,x=o.x+4.7*sin(a),z=o.z+4.7*cos(a),h=height(x,z)
     bolt(new T.Vector3(x+(random()-.5)*3,h+8.5,z+(random()-.5)*3),new T.Vector3(x,h,z),j%2?0xffc4ee:0xa8e4ff,.07,.3+j*.045,2)
     decal({x,z},1.6,mark.crack,0xbfeaff,0x5a3a9a,.75)
     spray(x,h+.25,z,7,kind.streak,[0xd8f4ff,0xffc0ec],{speed:6.5,life:.4,size:.055,power:3})
   }
 }
 function link(from,to,color){
   const a=new T.Vector3(from.x,height(from.x,from.z)+1.37,from.z),h=to.boss?2.41:1.1
   const b=new T.Vector3(to.x,height(to.x,to.z)+h,to.z)
   bolt(a,b,color,.045,.34,1)
   spray(b.x,b.y,b.z,8,kind.glow,[color,0xffffff],{speed:3.4,life:.45,size:.08})
 }
 // A trail of light runs from a fallen monster to the hero.
 function gather(from,to,color,n=14){
   const y=height(from.x,from.z)+1,h=height(to.x,to.z)+1.2
   for(let j=0,m=dust.many(n);j<m;j++){
     const t=.45+random()*.4,x=from.x+(random()-.5)*1.4,q=y+(random()-.3)*1.2,z=from.z+(random()-.5)*1.4
     // Launch upwards. Gravity brings the arc down exactly at the hero.
     dust.put(x,q,z,(to.x-x)/t,(h-q)/t+4.5*t,(to.z-z)/t,t,.075,j%3?color:0xffffff,kind.glow,{power:2.6,gravity:9,delay:.12+random()*.34})
   }
 }
 // The ground answers when a boss attack lands. The footprint is unchanged.
 const wrath=[[0xff7a2c,0xffd890,kind.ember],[0x86c8ff,0xe4f6ff,kind.shard],[0x5cf0b4,0xc8ffe8,kind.bubble],[0xffb048,0xa8e8ff,kind.streak],[0xff6aa4,0xffdcee,kind.petal]]
 function erupt(h,zone){
   const [a,b,sort]=wrath[zone]??wrath[0],s=h.area
   if(!s)return
   const n=s.r?Math.min(26,7+s.r*2.2):Math.min(24,6+s.l*.7)
   for(let j=0,m=dust.many(n);j<m;j++){
     let x=s.x,z=s.z
     if(s.r){const d=Math.max(s.inner||0,Math.sqrt(random())*s.r),t=random()*7;x+=sin(t)*d;z+=cos(t)*d}
     else{const u=(random()-.5)*s.w,v=(random()-.5)*s.l;x+=u*cos(s.a)+v*sin(s.a);z+=v*cos(s.a)-u*sin(s.a)}
     dust.put(x,height(x,z)+.1,z,(random()-.5)*2,3+random()*6,(random()-.5)*2,.5+random()*.4,sort===kind.petal?.15:sort===kind.bubble?.18:.075,j%3?a:b,sort,{power:sort===kind.petal?1.2:2.4,gravity:sort===kind.petal?5:11,drag:.6})
     if(j%4===0)dust.put(x,height(x,z)+.15,z,(random()-.5)*2,1+random(),(random()-.5)*2,.7,.55,soils[(g?.p?.zone??-1)+1],kind.smoke,{drag:1.5,power:.9})
   }
   if(!s.inner)decal(s,Math.min(3.6,s.r||s.w*.8),mark.crack,a,b,.8,{power:1.15,lift:.12})
 }
 // A signature field burns for as long as it is dangerous.
 function field(h,dt){
   const n=dust.many({breath:240,oblivion:90,veil:14,noise:60,cut:110}[h.type])*dt
   for(let j=n<1?(random()<n?0:1):0;j<n;j++){
     const t=random()*7,d=Math.sqrt(random())*h.radius
     if(h.type==='breath'){
       const a=h.angle+(random()-.5)*1.4,s=9+random()*7,y=height(h.x,h.z)
       dust.put(h.x+sin(a)*.9,y+2.2,h.z+cos(a)*.9,sin(a)*s,-2.2+random()*1.6,cos(a)*s,.42+random()*.22,.24+random()*.4,random()<.5?0xff5a18:0xffb040,j%3?kind.glow:kind.ember,{power:1.6,drag:.9})
       if(j%5===0)dust.put(h.x+sin(a)*3,y+1,h.z+cos(a)*3,sin(a)*4,1.4,cos(a)*4,.9,.7,0x4a3038,kind.smoke,{drag:1.2})
       continue
     }
     const x=h.x+sin(t)*d,z=h.z+cos(t)*d,y=height(x,z)
     if(h.type==='veil')dust.put(x,y+.5+random(),z,(random()-.5)*.8,.2,(random()-.5)*.8,2,1.5,0x8fe8cc,kind.smoke,{power:.55})
     else if(h.type==='noise')dust.put(x,y+random()*1.6,z,(random()-.5)*14,0,(random()-.5)*14,.13,.05,random()<.6?0xffc040:0xff6a4a,kind.streak,{power:3})
     else if(h.type==='cut')dust.put(h.x,y+.2,h.z,2+d*.8,.6+random()*2,t,.7,.15,j%2?0xff6aa4:0xffe0f0,kind.petal,{orbit:true})
     else dust.put(x,y+.2,z,(x-h.x)*.9,.5+random(),(z-h.z)*.9,.7,.12,j%2?0x9edcff:0xffffff,kind.shard,{power:1.7,drag:1})
   }
 }
 // The restored land answers with light, starting at the place of the battle.
 function mend(o,color){
   pillar(o,0xffe08a,color,1.9,20,3.2,.45);decal(o,7,mark.seal,0xffd87a,color,3.2,{power:.95});light(o,0xffe6a0,80,2.6,4)
   for(let j=0,n=dust.many(260);j<n;j++){
     const a=j*2.4,d=1+Math.sqrt(j/n)*22,x=o.x+sin(a)*d,z=o.z+cos(a)*d
     dust.put(x,height(x,z)+.1,z,(random()-.5)*.8,1+random()*2.4,(random()-.5)*.8,1.4+random()*1.3,.09+random()*.08,[0xfff0b0,color,0xffffff][j%3],j%4?kind.glow:kind.petal,{power:j%4?2.4:1.2,delay:d*.085+random()*.3})
   }
 }
 // Short forms of the five spells, for casts without the comic panel.
 function chant(i,o){
   const [a,b]=hues[i],y=height(o.x,o.z)
   decal(o,2.3,i===1?mark.dial:mark.seal,a,b,.8,{power:1.4});light(o,a,30,.35)
   if(i===1)decal(o,8,mark.shock,a,b,.7)
   if(i===2){dome(o,0x2fe0b4,0xb8fff0,8,1.1,13);decal(o,8,mark.hex,0x34f0c0,0xf0fffa,1.2)}
   const sort=[kind.bubble,kind.glow,kind.hex,kind.ember,kind.petal][i]
   for(let j=0,n=dust.many(20);j<n;j++)
     dust.put(o.x,y+.1,o.z,.6+random()*.8,1+random()*2.6,random()*7,.5+random()*.5,sort===kind.glow?.07:.1,j%3?a:b,sort,{power:i===4?1.2:2,orbit:true})
 }
 function trace(b,dt){
   const n=dust.many(130)*dt,s=sin(b.angle),c=cos(b.angle),[a,w]=b.homing?hues[3]:[0x39dcff,0xffffff]
   for(let j=n<1?(random()<n?0:1):0;j<n;j++){
     const k=random()*.35
     dust.put(b.m.position.x-s*k*2,b.m.position.y+(random()-.5)*.16,b.m.position.z-c*k*2,(random()-.5)*1.6-s*2,(random()-.3)*1.4,(random()-.5)*1.6-c*2,
       .3+random()*.3,.08+random()*.07,j%3?a:w,j%4?kind.glow:b.homing?kind.ember:kind.bubble,{power:2.4,drag:1})
   }
 }
 function evade(o){
   const y=height(o.x,o.z)+1.1
   dust.put(o.x,y,o.z,0,0,0,.36,2.6,0x4ac4ff,kind.flare,{power:1.6});ripple(o,1.1,.034,1.5,.6);light(o,0x7ad8ff,46,.4)
   decal(o,3.4,mark.dial,0x4ac0ff,0xaee6ff,.85,{power:1.15})
   spray(o.x,y,o.z,26,kind.streak,[0x7ad8ff,0xffffff],{speed:9,life:.55,size:.06,power:3,gravity:0,drag:3.4})
 }
 // A boss breaks apart in rings of light and debris.
 function shatter(o,color){
   dome(o,color,color,7.5,.7,0,.55);ring(o,11,color,1.1);pillar(o,color,color,1.7,15,1.5,.6)
   decal(o,5,mark.crack,color,0x40204a,2.2,{power:1.1});light(o,color,120,.9,3);ripple(o,2.2,.05,1.5,.85)
   const y=height(o.x,o.z)+2
   dust.put(o.x,y,o.z,0,0,0,.42,4.6,color,kind.flare,{power:1.5})
   spray(o.x,y,o.z,60,kind.streak,[color,0xffffff],{speed:19,life:.8,size:.09,power:3.4,drag:2.2,gravity:7,spread:1.4})
   spray(o.x,y,o.z,44,kind.shard,[color,0x3a3050,0xffe0b0],{speed:9,life:1.5,size:.19,power:1.2,drag:.5,gravity:12,spread:1.8})
   spray(o.x,y,o.z,26,kind.smoke,[0x8a7898,0x5c4c70],{speed:4.6,life:1.6,size:1.1,power:.9,drag:1.4,gravity:-.6,spread:2})
 }
 // Every boss sheds a little of its own matter.
 const auras={king:[0xff8a30,0xffd060,kind.ember],golem:[0x9ad4ff,0xe8f6ff,kind.shard],mist:[0x64f6bc,0xb8ffe4,kind.smoke],wraith:[0xffb860,0x82eaff,kind.streak],tyrant:[0xff91b6,0xffe0ec,kind.petal],decay:[0x5afcdf,0xf63b71,kind.hex]}
 let owed=0
 function ambience(dt){
   const e=g?.boss
   if(!e?.hp||!e.seen||!auras[e.kind]||e.mist>0&&!g.p.eye)return
   owed+=dust.many(e.wind>0?46:18)*dt
   const [a,b,sort]=auras[e.kind],y=height(e.x,e.z)
   while(owed>1){
     owed--
     const t=random()*7,d=.8+random()*1.5
     if(e.wind>0)dust.put(e.x+sin(t)*d*2.3,y+.3+random()*3,e.z+cos(t)*d*2.3,-sin(t)*d*3.2,(1.6-random()*1.4),-cos(t)*d*3.2,.6,.09,random()<.5?0xff5a4a:a,kind.glow,{power:2.2})
     else dust.put(e.x+sin(t)*d,y+.3+random()*2.6,e.z+cos(t)*d,(random()-.5)*.9,.5+random()*1.3,(random()-.5)*.9,.9+random()*.8,sort===kind.smoke?.5:sort===kind.streak?.05:.085,random()<.7?a:b,sort,{power:sort===kind.smoke?.6:1.8,gravity:sort===kind.petal?1.2:-.4,drag:.3})
   }
 }
 return {...arms,arc,extend,ring,beam,summon,topple,rollDust,spark,remove,make,step,lightning,link,
   cast,chant,trace,gather,erupt,field,mend,evade,shatter,ambience,decal,pillar,dome,bolt,light,ripple,spray,dust}
}
// Colours of the light sheet and the particles of the five blades.
const blazes=[[0xc87a3c,0xffd890],[0xff5a14,0xffc040],[0xa8d8ff,0xffffff],[0x14c8b8,0x8affea],[0x2a7cff,0x96f0ff]]
const trails=[kind.ember,kind.ember,kind.streak,kind.shard,kind.hex]
const soils=[0xd8b078,0xb87a58,0x6c66a0,0x86a890,0x6a66a8,0xd8a8b4]
function swoosh(a,b){
 return new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
   defines:{OCTAVES:2},uniforms:{a:{value:new T.Color(a)},b:{value:new T.Color(b)},head:{value:0},u:{value:0}},
   vertexShader:'attribute vec2 place;varying vec2 v;void main(){v=place;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`varying vec2 v;uniform vec3 a,b;uniform float head,u;${noise}
    void main(){float lag=max(0.,head-v.x),edge=pow(max(0.,v.y),2.4);
     float grain=vnoise(vec2(v.y*19.,v.x*2.6+3.))*.65+vnoise(vec2(v.y*47.,v.x*4.))*.5;
     float glow=(edge*.95+.16*v.y)*(.3+grain)*exp(-lag*1.5)*smoothstep(0.,.05,v.x)*smoothstep(1.02,.93,v.x*step(.98,head)+.9*(1.-step(.98,head)));
     glow+=.9*exp(-lag*26.)*v.y;
     gl_FragColor=vec4(mix(a,b,edge*grain)*glow*1.7*pow(max(0.,1.-u),1.4),0.);}`})
}
