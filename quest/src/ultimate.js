import * as T from 'three'
import {travel} from './bodies.js'
import {height} from './world.js'
import {bearing,shake} from './combat.js'
import {dist} from './data/regions.js'
import {radius,beats} from './special.js'
import {hues} from './spellfx.js'
import {mark} from './marks.js'
import {kind} from './particles.js'
import {moveAngle} from './player.js'
import {ease,limit,wrap} from './motion.js'

// The strong form of each spell is a small scene of its own. The hero leaps,
// stops time, calls lances from the sky, looses a storm of bolts or turns into
// a whirl. The damage itself stays where it was, in unleash.
const {sin,cos,PI,min,max,random,hypot,abs}=Math
const beat=.112
// Everybody worth aiming at, the boss first.
function aims(g,r){
 const p=g.p
 const foes=g.foes.filter(e=>e.hp>0&&!e.clone&&!e.gone&&(!e.boss||e.seen)&&dist(e,p)<r+3).sort((a,b)=>!!b.boss-!!a.boss||dist(a,p)-dist(b,p))
 const crowd=(g.horde?.units||[]).filter(u=>['run','bite','wait'].includes(u.state)&&dist(u,p)<r).sort(()=>random()-.5)
 return {main:foes.filter(e=>!e.minion),all:[...foes,...crowd]}
}
const beside=(e,x,z)=>({get x(){return e.x+x},get z(){return e.z+z}})
function loose(g,dt,rate,fn){for(let n=g.fx.dust.many(rate)*dt;n>0;n--)if(n>=1||random()<n)fn(g.fx.dust)}
function strike(g,a){if(!a.done){a.done=true;a.hit()}}
const plays=[
 // 0 Manganese oxide. Up into the air, drink the red oxygen, straight down.
 {start(g,a){
   const p=g.p,b=a.main[0]
   a.way=b?bearing(p,b):p.angle;a.far=b?limit((dist(p,b)-2.9)/5.4)*5.4:2.4;p.angle=a.way
   g.fx.decal(p,3.4,mark.shock,hues[0][0],hues[0][1],.45);g.sound.play('flow',.7,1.1);g.sound.play('rise',.4,1.5)
   for(let j=0,n=g.fx.dust.many(22);j<n;j++)g.fx.dust.put(p.x,height(p.x,p.z)+.1,p.z,sin(j)*5,1+random()*2,cos(j)*5,.6,.5,0x8a6a62,kind.smoke,{power:.9,drag:2.4})
  },
  step(g,a,dt){
   const p=g.p,T1=.74,u=limit(a.t/T1),up=1-abs(2*u-1)**2.6
   p.lift=u<1?4.3*up:0;p.zoom=1+.2*ease(u/.4)*(1-ease((a.t-T1-.1)/.35))
   if(u<1){
     p.combo=1;p.slash=u<.82?.16:.15-.125*limit((u-.82)/.18)
     travel(g,p,sin(a.way)*a.far/T1*dt,cos(a.way)*a.far/T1*dt,'kick')
     loose(g,dt,u<.7?300:60,d=>{
       const w=random()*7,r=3+random()*4,y=height(p.x,p.z)+p.lift+2.2,t=.3+random()*.15
       d.put(p.x+sin(w)*r,y+(random()-.6)*4,p.z+cos(w)*r,-sin(w)*r/t,(random()-.5)*2,-cos(w)*r/t,t,.09+random()*.12,random()<.7?0xff3a30:0xffd8b0,random()<.5?kind.bubble:kind.glow,{power:2.2})
     })
     if(u>.72)loose(g,dt,260,d=>d.put(p.x+(random()-.5)*.8,height(p.x,p.z)+p.lift+1.5+random()*2,p.z+(random()-.5)*.8,0,6+random()*6,0,.3,.12,random()<.6?0xff5a24:0xffe0b0,kind.streak,{power:3}))
     return
   }
   if(!a.done){
     a.mark={x:p.x+sin(a.way)*1.5,z:p.z+cos(a.way)*1.5}
     g.fx.slam(a.mark,hues[0][0],0xffe2b0,1.35,kind.ember,0x7a5a54);shake(g,.9)
     g.sound.play('boss',.9,.8,p,true);g.sound.play('heavy',.8,.6);strike(g,a);p.cast=0;a.next=0
   }
   // Oxide breaks out ring after ring.
   const s=a.t-T1
   p.slash=s<.2?.03:0
   while(a.next<3&&s>=a.next*.13){
     const r=2.8+a.next*2.6,n=7+a.next*4,o=a.mark
     g.fx.grow(Array.from({length:n},(_,j)=>{const w=j/n*6.283+a.next;return {x:o.x+sin(w)*r,z:o.z+cos(w)*r,w:.8+random()*.5,h:2+random()*1.7,ry:w,rx:.38}}),{dark:0x3a0a14,hot:0xff5a24,time:.95,power:1.4})
     g.fx.decal(o,r+2,mark.shock,hues[0][0],0xffe0b0,.4);g.sound.play('heavy',.5,.8+a.next*.15);shake(g,.3);a.next++
   }
   return s<.42
  }},
 // 1 Copper oxide. The world stands still while the hero cuts everyone.
 {start(g,a){
   const p=g.p,n=6+a.level,list=[],pool=a.all.length?a.all:[{x:p.x+sin(p.angle)*3,z:p.z+cos(p.angle)*3}]
   g.halt=1;a.n=n
   for(let k=0;k<n;k++){
     const e=k%2===0&&a.main.length?a.main[0]:pool[(k*3+1)%pool.length],w=k*2.4+random(),r=e.boss?2.7:1.5
     list.push({e,x:e.x+sin(w)*r,z:e.z+cos(w)*r,angle:wrap(w+PI)})
   }
   a.stops=list;a.k=-1
   g.fx.dome(p,hues[1][0],0xdaf0ff,13,.7,0,.8);g.fx.decal(p,11,mark.dial,hues[1][0],0xcfeaff,1.5,{power:1.1,lift:.13});g.fx.ripple(p,1.2,.045,1.6,.8)
   g.sound.play('flow',.9,.5);g.sound.play('chime',.5,.55)
  },
  step(g,a,dt){
   const p=g.p,every=.094,s=a.t-.16,k=s<0?-1:s/every|0
   p.zoom=1+.16*ease(a.t/.2)*(1-ease((a.t-1)/.3))
   if(k>=0&&k<a.n){
     const q=a.stops[k],into=(s-k*every)/every
     if(k!==a.k){
       if(g.ghost||a.k<0)g.director?.echo?.(0x6cc4ff,.55)
       a.k=k
       const from=g.ghost||p,y=1.2
       g.ghost={x:q.x,z:q.z,angle:q.angle,strikeYaw:q.angle,walk:false,lift:k%3===1?1.1:.1}
       if(dist(from,q)>.6)g.fx.ray(g.fx.above(from,y),g.fx.above(q,y),0x5ab8ff,{r:.13,time:.3,power:1.7})
       g.fx.arc({x:q.x,z:q.z,angle:q.angle,sword:p.sword,combo:k%3+1});g.fx.spark({x:q.e.x,z:q.e.z,y:q.e.boss?1.4+random()*1.5:.8},0x8ed4ff,k%2>0)
       g.sound.play('swing',.6,1.15+k*.06);g.sound.play('cut',.35,1+k*.07);shake(g,.1)
     }
     g.ghost.combo=k%3+1;g.ghost.slash=.13-.1*into;g.ghost.cast=0
     return
   }
   if(k>=a.n&&g.ghost){
     // Back where it began, the blade already at rest.
     g.director?.echo?.(0x6cc4ff,.55);g.fx.ray(g.fx.above(g.ghost,1.2),g.fx.above(p,1.2),0x5ab8ff,{r:.13,time:.3,power:1.7})
     g.ghost=null;p.slash=0;g.sound.play('clang',.35,1.7)
   }
   if(k>=a.n&&s>a.n*every+.14&&!a.done){
     g.halt=0;strike(g,a);p.cast=0
     g.sound.play('cut',.8,.7);g.sound.play('heavy',.7,1.1);shake(g,.6);g.fx.ripple(p,1.2,.05,1.7,.6)
     for(const q of a.stops){
       const w=q.angle+.7*(random()<.5?-1:1),h=q.e.boss?2:.8,L=q.e.boss?5:3
       g.fx.ray(g.fx.above({x:q.e.x-sin(w)*L,z:q.e.z-cos(w)*L},h+random()*1.6-.5),g.fx.above({x:q.e.x+sin(w)*L,z:q.e.z+cos(w)*L},max(.2,h+random()*1.6-1)),0x5ab8ff,{r:.17,time:.5,power:1.5})
     }
   }
   return !a.done||s<a.n*every+.4
  }},
 // 2 Graphene. Every enemy is marked, then lances of carbon fall in time.
 {start(g,a){
   const p=g.p,n=beats(a.level),b=a.main[0],some=a.all.filter(e=>e!==b)
   const list=[],each=g.mobile?1:2,land=.36
   for(let k=1;k<=n;k++){
     const last=k===n,at=land+(k-1)*beat-.17
     if(b){const w=k*2.4,r=last?0:1+random()*.9;list.push({target:beside(b,sin(w)*r,cos(w)*r),delay:at,len:last?10:5.5,w:last?2.5:.95})}
     for(let j=0;j<each&&some.length;j++){const e=some[(k*each+j)%some.length];list.push({target:e,delay:at+random()*.05,len:4,w:.62})}
   }
   for(const e of a.all.slice(0,g.mobile?10:18))g.fx.decal(e,e.boss?3.4:1.3,mark.hex,0x55ffd1,0xffffff,1.1,{power:1.5,lift:.12})
   g.fx.lances(list);if(b)g.fx.pillar(b,0x55ffd1,0xffffff,1.2,16,1.2,.45)
   g.sound.play('rise',.6,1.3);g.sound.play('chime',.4,1.1)
   for(let k=0;k<3;k++)g.fx.ray(g.fx.above(p,2),g.fx.above({x:p.x+(k-1)*.5,z:p.z},17),0x55ffd1,{r:.2+.1*(k===1),time:.7,power:1.4})
  },
  step(g,a,dt){
   const p=g.p
   p.lift=.55*ease(a.t/.2)*(1-ease((a.t-.65)/.25));p.zoom=1+.22*ease(a.t/.35)*(1-ease((a.t-1)/.5))
   if(!a.done){p.cast=.36;p.shout=true}
   if(a.t>=.36)strike(g,a)
   loose(g,dt,110,d=>d.put(p.x,height(p.x,p.z)+.1,p.z,.5+random(),2+random()*4,random()*7,.6,.12,random()<.7?0x55ffd1:0xffffff,kind.hex,{power:2,orbit:true}))
   return a.t<.92
  }},
 // 3 Perovskite. The hero floats and a storm of bolts bends into the targets.
 {start(g,a){
   const p=g.p,b=a.main[0],some=a.all.filter(e=>e!==b),n=(g.mobile?20:34)+a.level*5,span=(beats(a.level)-1)*beat
   const list=Array.from({length:n},(_,j)=>{
     const e=b&&(j%2===0||!some.length)?b:some[j%max(1,some.length)]
     const wild={x:p.x+sin(j*2.4)*(4+random()*7),z:p.z+cos(j*2.4)*(4+random()*7)}
     return {target:e?e.boss?beside(e,(random()-.5)*1.6,(random()-.5)*1.6):e:wild,aim:e?.boss?1+random()*2.2:.5,delay:.2+j/n*span,turn:j*2.4,wide:4+random()*5,rise:3+random()*5}
   })
   g.fx.salvo({x:p.x,z:p.z,y:4.2},list,{time:.46})
   g.fx.decal(p,5.5,mark.lattice,hues[3][0],0xfff0b0,1.5,{power:1.3});g.sound.play('rise',.6,1.15);g.sound.play('flow',.6,1.3)
   a.n=n;a.span=span;a.shot=0
  },
  step(g,a,dt){
   const p=g.p,end=.2+a.span
   p.lift=2.3*ease(a.t/.32)*(1-ease((a.t-end+.1)/.3));p.zoom=1+.26*ease(a.t/.35)*(1-ease((a.t-end)/.4))
   if(a.t<end)p.cast=max(p.cast,.3),p.shout=true
   if(a.t>=.62)strike(g,a)
   while(a.shot<a.n&&a.t>=.2+a.shot/a.n*a.span){if(a.shot++%3===0)g.sound.play('swing',.3,1.5+random()*.5);if(a.shot%8===0)g.fx.light({x:p.x,z:p.z},0xffb030,34,.2,4)}
   // A crown of light turns behind the shoulders.
   loose(g,dt,190,d=>{const w=random()*7,r=1.25;d.put(p.x+sin(w)*r,height(p.x,p.z)+p.lift+1.5+cos(w*3)*.5,p.z+cos(w)*r,cos(w)*5,random()*1.5,-sin(w)*5,.32,.1,random()<.7?0xffa721:0xfff4c8,random()<.5?kind.ember:kind.glow,{power:2.6})})
   return a.t<end+.22
  }},
 // 4 Blossom. The hero turns into a whirl that can be steered.
 {start(g,a){
   a.end=.22+beats(a.level)*beat;a.turn=0;a.arc=0;a.face=g.p.angle
   g.fx.decal(g.p,6,mark.swirl,0xff4fa4,0xffe0f0,a.end,{power:.7,lift:.12});g.sound.play('flow',.9,1.2)
  },
  step(g,a,dt){
   const p=g.p,b=a.main.find(e=>e.hp>0),t=a.t
   if(t<a.end){
     const spin=ease(t/.2)*(1-ease((t-a.end+.12)/.12))
     a.turn+=dt*24*spin;p.whirl=a.turn;p.combo=3;p.slash=.085;p.lift=.3*spin;p.zoom=1+.14*spin
     const way=moveAngle(g),d=b?dist(p,b):0
     if(way!=null||b&&d>3.4){const w=way??bearing(p,b),v=(way!=null?7.4:5.4)*spin*dt;travel(g,p,sin(w)*v,cos(w)*v)}
     a.arc-=dt
     if(a.arc<=0){
       a.arc=.1;const w=a.turn+a.face
       g.fx.arc({x:p.x,z:p.z,angle:w,sword:p.sword,combo:3})
       g.fx.decal(p,4.6,mark.shock,0xff7ab8,0xffe6f2,.34,{power:.8,lift:.13});g.sound.play('swing',.45,1.1+random()*.4);shake(g,.07)
     }
     loose(g,dt,430,d=>{const k=random();d.put(p.x,height(p.x,p.z)+.1+k*3.4,p.z,1.1+k*3.2+random()*.8,.6+random()*2.4,random()*7,.55+random()*.4,.12+random()*.1,[0xff7ab8,0xffb0d6,0xffe6f2,0xf0468c][random()*4|0],kind.petal,{power:1.1,orbit:true})})
     if(t>=.22){strike(g,a);p.cast=0}
     return
   }
   if(!a.burst){
     a.burst=true;p.whirl=0;p.slash=0;p.lift=0
     const list=[...a.main.filter(e=>e.hp>0),...a.all.filter(e=>!e.boss)].slice(0,g.mobile?4:7)
     for(const e of list){
       g.fx.bolt(g.fx.above({x:e.x+(random()-.5)*5,z:e.z+(random()-.5)*5},12),g.fx.above(e,0),0xffd0f0,e.boss?.12:.06,.34,3)
       g.fx.decal(e,e.boss?3.4:1.8,mark.crack,0xffa0d8,0x5a2070,.8,{power:1.3,lift:.12})
     }
     g.fx.pillar(p,0xff7ab8,0xffffff,1.5,11,.7,.8);g.fx.decal(p,8,mark.shock,0xff7ab8,0xffffff,.6,{power:1.2});g.fx.light(p,0xff9ad8,70,.4,3)
     for(let j=0,n=g.fx.dust.many(60);j<n;j++){const w=j*2.4;g.fx.dust.put(p.x,height(p.x,p.z)+.8+random(),p.z,sin(w)*(6+random()*9),1+random()*6,cos(w)*(6+random()*9),.9,.15,j%3?0xff8ac4:0xfff0f8,kind.petal,{power:1.2,drag:1.7,gravity:3})}
     g.sound.play('snap',.7,.6);g.sound.play('heavy',.7,.9);shake(g,.5)
   }
   p.slash=0;p.zoom=1+.14*(1-ease((t-a.end)/.25))
   return t<a.end+.25
  }}]

// The crowd answers each finisher in its own way until the last beat.
export const hold=['toss','still','still','toss','whirl']
export function begin(g,i,level,hit){
 const p=g.p,a=g.act={i,level,hit,t:0,...aims(g,radius(level))}
 Object.assign(p,{slash:0,winding:false,buffer:0,recovery:0,perfect:false,walk:false,bump:null})
 g.stroke=null;p.immune=max(p.immune,.6)
 plays[i].start(g,a)
}
export function advance(g,dt){
 const a=g.act,p=g.p
 a.t+=dt;p.walk=false;p.pace=0
 const more=plays[a.i].step(g,a,dt)
 p.immune=max(p.immune,.4)
 if(g.act===a&&more===false)cease(g)
}
export function cease(g){
 const p=g.p
 g.act=g.ghost=null;g.halt=0
 if(p)Object.assign(p,{lift:0,zoom:1,whirl:0,slash:0})
}
// One more accent on every shared beat of the release.
export function accent(g,r){
 const p=g.p
 if(r.spell===1){
   const list=[...r.targets,...(g.horde?.units||[]).filter(u=>u.state==='caught')]
   for(let j=0;j<(g.mobile?2:3)&&list.length;j++){
     const e=list[random()*list.length|0],w=random()*7,L=1.5+random()
     g.fx.ray(g.fx.above({x:e.x-sin(w)*L,z:e.z-cos(w)*L},1.3+random()),g.fx.above({x:e.x+sin(w)*L,z:e.z+cos(w)*L},.3),0x8ed4ff,{r:.12,time:.26,power:2.2})
   }
 }else if(r.spell===0&&r.index%2===0){
   const w=random()*7,d=2+random()*7
   g.fx.pillar({x:p.x+sin(w)*d,z:p.z+cos(w)*d},0xff5a24,0xffe0b0,.7,6,.5,.9)
 }
}
