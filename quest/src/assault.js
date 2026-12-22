import * as T from 'three'
import {travel,vacant,contact,calm} from './bodies.js'
import {hurt,bearing,shake} from './combat.js'
import {attackPower,styles,dist} from './data/regions.js'
import {height} from './world.js'
import {caution,mark} from './marks.js'
import {kind} from './particles.js'
import {ease,limit,wrap} from './motion.js'

// The special attacks of the five bosses and the last one. Each attack is a
// small play with its own movement, warning on the ground and way to escape.
// The hazards it leaves behind live in g.hazards, so one place cleans them up.
const {sin,cos,PI,hypot,abs,min,max,random}=Math
const lens=new T.Vector3()
const tones=[[0xff6a24,0xffd070,kind.ember,0x6b4a3c],[0x5aa0ff,0xe4f6ff,kind.shard,0x5c5a86],[0x3ce8a8,0xd0ffe8,kind.bubble,0x5c7a68],
 [0xffa030,0xa8e8ff,kind.streak,0x57537c],[0xff4a94,0xffdcee,kind.petal,0x8a6a78]]
const land=(g,e)=>e.final?max(0,e.seal):g.p.zone
const tone=(g,e)=>tones[land(g,e)]

// ---- warnings on the ground -------------------------------------------------
function zone(g,e,geo,area,test,{wind,delay=wind,life=.2,power=1,burst,mute=false,attack=e.attack,type=e.act.type}){
 const mesh=g.fx.make(area,geo,0xff1735,.55,.088+g.hazards.length%16*.005)
 const rise=mesh.position.y-height(area.x,area.z)
 mesh.rotation.set(-PI/2,area.a||0,0,'YXZ');mesh.visible=delay<=wind
 caution(mesh.material,area.r||area.w,area.r?0:area.l)
 const h={mesh,area,test,wind,delay,life,cd:0,type,owner:e,attack,power,burst,mute,
   place(x,z,a=area.a){area.x=x;area.z=z;area.a=a;mesh.position.set(x,height(x,z)+rise,z);mesh.rotation.y=a||0}}
 g.hazards.push(h)
 return h
}
const circle=(g,e,x,z,r,o)=>{const s={x,z,r,inner:0};return zone(g,e,new T.CircleGeometry(r,44),s,q=>hypot(q.x-s.x,q.z-s.z)<=r,o)}
const line=(g,e,x,z,w,l,a,o)=>{
 const s={x,z,w,l,a}
 return zone(g,e,new T.PlaneGeometry(w,l),s,q=>{
   const X=q.x-s.x,Z=q.z-s.z
   return abs(X*cos(s.a)-Z*sin(s.a))<w/2&&abs(X*sin(s.a)+Z*cos(s.a))<l/2
 },o)
}
// A lane that starts at the feet of the boss and points at an angle.
const lane=(g,e,w,l,a,o)=>line(g,e,e.x+sin(a)*l/2,e.z+cos(a)*l/2,w,l,a,o)
const strike=(g,e,angle,power=1)=>hurt(g,+(attackPower(g)*power).toFixed(2),angle)

// ---- things that move ---------------------------------------------------------
function moving(g,e,o){
 const h={owner:e,delay:0,test:()=>false,attack:{dodged:false},type:e.act?.type,...o}
 g.hazards.push(h)
 return h
}
// A wall of light runs outwards over the ground. Roll through it.
function wave(g,e,o,{from=1.6,to=11,speed=12,power=.55}={}){
 const [a,b,sort]=tone(g,e),mesh=g.fx.crest(a,b),at={x:o.x,z:o.z}
 mesh.position.set(at.x,height(at.x,at.z),at.z);mesh.widen(from,0)
 let r=from,spent=false
 moving(g,e,{mesh,type:'wave',
   tick(dt){
     r+=speed*dt;mesh.widen(r,limit((r-from)/(to-from))**2)
     const p=g.p,d=dist(p,at)
     if(!spent&&abs(d-r)<.5+speed*dt*.5&&!p.immune){spent=true;strike(g,e,bearing(at,p),power)}
     for(let n=g.fx.dust.many(150)*dt;n>0;n--)if(n>=1||random()<n){
       const t=random()*7,x=at.x+sin(t)*r,z=at.z+cos(t)*r
       g.fx.dust.put(x,height(x,z)+.1,z,sin(t)*4,1.5+random()*4,cos(t)*4,.4+random()*.3,.09,random()<.6?a:b,sort,{power:2,gravity:8,drag:1})
     }
     return r<to
   },
   eta(p){const d=dist(p,at);return spent||d>to+.4||d<r-.5?[]:[{delay:max(0,(d-.5-r)/speed),attack:this.attack}]}})
}
// Cracks race along a lane and the ground bursts behind them.
function runner(g,e,o,a,length,{speed=15,half=1.15,power=1}={}){
 const [c,d,sort]=tone(g,e),mesh=new T.Object3D(),spikes=[]
 g.scene.add(mesh)
 for(let k=1.6;k<length;k+=.95)spikes.push({x:o.x+sin(a)*k+(random()-.5)*.9,z:o.z+cos(a)*k+(random()-.5)*.9,w:.5+random()*.5,h:1.1+random()*1.5,rx:(random()-.5)*.5,rz:(random()-.5)*.5,ry:random()*6,delay:k/speed})
 g.fx.grow(spikes,{dark:0x2a0d16,hot:c,time:length/speed+.75,power:1.25})
 let s=0,next=1.4,spent=false
 moving(g,e,{mesh,
   tick(dt){
     s+=speed*dt
     const p=g.p,x=p.x-o.x,z=p.z-o.z,along=x*sin(a)+z*cos(a),off=abs(x*cos(a)-z*sin(a))
     if(!spent&&off<half&&along<s&&along>s-2.1-speed*dt&&!p.immune){spent=true;strike(g,e,a,power)}
     while(next<min(s,length)){
       const at={x:o.x+sin(a)*next,z:o.z+cos(a)*next}
       g.fx.pillar(at,c,d,.7,5.5,.5,.9)
       if((next/2.1|0)%2)g.fx.decal(at,1.9,mark.crack,c,0x28141c,.9,{power:1.2,lift:.12})
       for(let j=0,n=g.fx.dust.many(9);j<n;j++)g.fx.dust.put(at.x,height(at.x,at.z)+.2,at.z,(random()-.5)*5,4+random()*7,(random()-.5)*5,.55,.09,j%2?c:d,sort,{power:2.4,gravity:13})
       shake(g,.07);next+=2.1
     }
     return s<length+2
   },
   eta(p){
     const x=p.x-o.x,z=p.z-o.z,along=x*sin(a)+z*cos(a),off=abs(x*cos(a)-z*sin(a))
     return spent||off>=half+.1||along<s-2||along>length+.6?[]:[{delay:max(0,(along-s)/speed),attack:this.attack}]
   }})
}
// Bullets share one draw. Those marked as light can be cut with the sword.
function swarm(g,e,count,{name,size,dark,hot,glow,sort,radius=.34,power=.5,lasting,rate=26,steer,look,cut=true,boom=0}){
 const mesh=g.fx.many(name,count,dark,hot,2);mesh.userData.count=count
 if(name==='crescent')mesh.material.side=T.DoubleSide
 g.scene.add(mesh)
 const list=[]
 let left=lasting
 function burst(b,big=boom){
   b.gone=true;g.fx.hide(mesh,b.i)
   const n=g.fx.dust.many(big?16:5)
   for(let j=0;j<n;j++)g.fx.dust.put(b.x,b.y,b.z,(random()-.5)*(big?13:6),random()*(big?7:3),(random()-.5)*(big?13:6),.4,.09,j%2?glow:0xffffff,j%3?sort:kind.glow,{power:2.4,gravity:7,drag:1.6})
   if(big){
     g.fx.dust.put(b.x,b.y,b.z,0,0,0,.26,2.4,glow,kind.flare,{power:1.7});g.fx.decal(b,1.9,mark.crack,glow,0x30202a,.6);g.fx.light(b,glow,34,.2,1.4)
     g.sound.play('snap',.32,.7+random()*.3,b)
   }
 }
 return moving(g,e,{mesh,swarm:true,list,
   add(b){if(list.length<count)list.push({t:0,y:1.2,attack:{dodged:false},i:list.length,...b})},
   tick(dt){
     left-=dt
     const p=g.p
     let live=0
     for(const b of list){
       if(b.gone)continue
       b.t+=dt;steer?.(b,dt)
       b.x+=sin(b.a)*b.v*dt;b.z+=cos(b.a)*b.v*dt
       const ground=height(b.x,b.z),d=hypot(p.x-b.x,p.z-b.z)
       if(d<radius+.32&&b.y-ground<2.3&&!b.spent){
         if(!p.immune){strike(g,e,b.a,power);burst(b);continue}
         b.spent=true
       }
       if(b.t>b.life||!b.free&&b.y<ground+.1){burst(b);continue}
       live++
       const k=size*min(1,b.t*7)
       if(look)look(mesh,b,k,g);else g.fx.put(mesh,b.i,b.x,b.y,b.z,k,k,k,b.pitch||0,b.a,b.t*5)
       for(let n=g.fx.dust.many(rate)*dt;n>0;n--)if(n>=1||random()<n)
         g.fx.dust.put(b.x-sin(b.a)*size*.6,b.y,b.z-cos(b.a)*size*.6,(random()-.5)*.8,(random()-.3)*.8,(random()-.5)*.8,.3+random()*.3,.07+size*.12,random()<.65?glow:0xffffff,random()<.5?sort:kind.glow,{power:2.1,drag:1})
     }
     return live>0||left>0
   },
   eta(p){
     const out=[],R=radius+.36
     for(const b of list){
       if(b.gone||b.spent||b.y-height(b.x,b.z)>2.4)continue
       const x=p.x-b.x,z=p.z-b.z,along=x*sin(b.a)+z*cos(b.a),off=abs(x*cos(b.a)-z*sin(b.a))
       if(off<R&&along>-R)out.push({delay:max(0,(along-Math.sqrt(R*R-off*off))/b.v),attack:b.attack})
     }
     return out
   },
   // The blade destroys what it touches. The test asks for each bullet.
   parry:cut?test=>{
     let n=0
     for(const b of list)if(!b.gone&&b.y-height(b.x,b.z)<2.6&&test(b)){burst(b,0);g.fx.spark({x:b.x,z:b.z,y:b.y-height(b.x,b.z)},glow);n++}
     return n
   }:null,
   sweep(o,r){for(const b of list)if(!b.gone&&dist(b,o)<r)burst(b,0)}})
}

// ---- movement -----------------------------------------------------------------
function clampHome(e,o,r=12.6){
 const d=dist(o,e.home)
 if(d>r){o.x=e.home.x+(o.x-e.home.x)*r/d;o.z=e.home.z+(o.z-e.home.z)*r/d}
 return o
}
// Arrive in the time that is left, never faster than the common speed limit.
function glide(g,e,goal,dt,left){
 const x=goal.x-e.x,z=goal.z-e.z,d=hypot(x,z)
 if(d<.01||!dt)return d
 const s=min(d,20.4*dt,d/max(dt,left)*dt)
 travel(g,e,x/d*s,z/d*s)
 return d-s
}
function follow(h,p,dt,speed){
 const s=h.area,x=p.x-s.x,z=p.z-s.z,d=hypot(x,z),k=d?min(1,speed*dt/d):0
 h.place(s.x+x*k,s.z+z*k)
}
const face=(g,e)=>{e.angle=bearing(e,g.p)}
function takeoff(g,e){
 const [a,,,soil]=tone(g,e)
 e.hover=true;e.air=0;g.sound.play('flow',.7,.7,e);g.sound.play('heavy',.4,.8,e);shake(g,.25)
 g.fx.decal(e,3.2,mark.shock,a,a,.4,{power:.9});g.fx.ripple(e,.5,.018,1.4,.4)
 for(let j=0,n=g.fx.dust.many(20);j<n;j++)g.fx.dust.put(e.x,height(e.x,e.z)+.15,e.z,sin(j*2.4)*5,.6+random()*1.4,cos(j*2.4)*5,.6+random()*.4,.5+random()*.5,soil,kind.smoke,{power:.9,drag:2.6})
}
function touchdown(g,e){e.lift=0;e.hover=false;e.form.lean=0}

// ---- the attacks ----------------------------------------------------------------
// start draws the warning. step runs every frame and returns false at the end.
const plays={
 // 1 Power. A leap with the hammer overhead, then a wave from the landing.
 crash:{
   start(g,e,a){
     const p=g.p
     a.zone=circle(g,e,p.x,p.z,4,{wind:1.42,life:.06,power:1.15,burst:h=>{
       const [c,d,sort,soil]=tone(g,e),o=h.area
       g.fx.slam(o,c,d,1.15,sort,soil);shake(g,.95);g.sound.play('boss',.8,.72,o,true);g.sound.play('heavy',.7,.6,o)
       g.fx.grow(Array.from({length:14},(_,j)=>{const t=j*.449,r=3.1+random()*.9;return {x:o.x+sin(t)*r,z:o.z+cos(t)*r,w:.6+random()*.5,h:1.3+random()*1.3,ry:t,rx:.45,delay:.03+random()*.06}}),{dark:0x2a0d16,hot:c,time:1.2})
       wave(g,e,o)
     }})
     return 1.42
   },
   step(g,e,a,dt){
     const f=e.form,t=a.t
     if(t<.45){face(g,e);f.squat=ease(t/.3);f.raise=ease(t/.4);if(t<.9)follow(a.zone,g.p,dt,9);return}
     if(a.down)return t<1.62
     if(!a.up){a.up={x:e.x,z:e.z};takeoff(g,e);g.sound.play('cry',.6,.6,e)}
     const u=limit((t-.45)/.97),s=a.zone.area
     if(t<.95)follow(a.zone,g.p,dt,8)
     const way=Math.atan2(s.x-a.up.x,s.z-a.up.z)
     f.squat=0;f.raise=1;f.lean=u<.5?-.3:.55*ease((u-.5)*3);e.lift=5.2*(1-abs(2*u-1)**2.4)
     if(dist(s,a.up)>.5)e.angle=way
     glide(g,e,clampHome(e,{x:s.x-sin(way)*2.1,z:s.z-cos(way)*2.1}),dt,1.42-t)
     if(t>=1.42){a.down=true;touchdown(g,e);f.raise=0;f.strike=1}
   }},
 // The hammer splits the ground. Fire runs along three cracks.
 lava:{
   start(g,e,a){
     a.face=e.angle=bearing(e,g.p)
     for(const j of [-1,0,1])lane(g,e,2.3,13,a.face+j*.46,{wind:.98,life:.05,mute:true,burst:()=>runner(g,e,{x:e.x,z:e.z},a.face+j*.46,13)})
     return .98
   },
   step(g,e,a){
     const f=e.form;e.angle=a.face
     f.raise=ease(a.t/.6)*(1-ease((a.t-.86)/.1));f.lean=-.16*f.raise+.24*ease((a.t-.86)/.1);f.strike=ease((a.t-.86)/.1)
     if(a.t>=.98&&!a.hit){
       a.hit=true;const [c,d,sort,soil]=tone(g,e),o={x:e.x+sin(a.face)*2.6,z:e.z+cos(a.face)*2.6}
       g.fx.slam(o,c,d,.7,sort,soil);shake(g,.7);g.sound.play('heavy',.8,.62,e);g.sound.play('boss',.5,.9,e,true)
     }
     return a.t<1.5
   }},
 // Molten rust is thrown in high arcs and burns where it lands.
 acid:{
   start(g,e,a){
     const p=g.p,turn=random()*7,list=[]
     e.angle=bearing(e,p)
     for(let j=0;j<5;j++){
       const r=j?3.5:0,o={x:p.x+sin(turn+j*1.57)*r,z:p.z+cos(turn+j*1.57)*r},at=1.05+j*.17
       circle(g,e,o.x,o.z,2.05,{wind:.95,delay:at,life:1.1,power:.8,burst:()=>{
         g.fx.pillar(o,0xff7a20,0xd8ff60,.8,3.6,.4,.9);g.fx.decal(o,2.2,mark.crack,0xc8ff50,0x3a2410,1.4,{power:1.1,lift:.12});g.sound.play('snap',.5,.6,o);shake(g,.16)
         for(let k=0,n=g.fx.dust.many(14);k<n;k++)g.fx.dust.put(o.x,height(o.x,o.z)+.2,o.z,(random()-.5)*9,2+random()*6,(random()-.5)*9,.6,.12,k%2?0xff8a28:0xc8ff50,k%3?kind.ember:kind.bubble,{power:2.2,gravity:12})
       }})
       list.push({from:g.fx.above({x:e.x+sin(e.angle)*1.2,z:e.z+cos(e.angle)*1.2},4.6),to:o,delay:at-.68,time:.68,rise:3.6,size:.5})
     }
     g.fx.lob(list);return 1.05
   },
   step(g,e,a){
     const n=(a.t-.37)/.17,k=n>0&&n<5?1-n%1:0
     face(g,e);e.form.raise=ease(a.t/.3)*(1-.75*k)*(1-ease((a.t-1.2)/.2));e.form.strike=k*.8;e.form.lean=-.12+.3*k
     return a.t<1.4
   }},
 // A full turn with the weapon out.
 sweep:{
   start(g,e,a){
     a.wind=max(.55,styles[land(g,e)].wind);a.r=e.kind==='king'?6.6:5.4
     circle(g,e,e.x,e.z,a.r,{wind:a.wind,burst:h=>{
       const [c,d,sort]=tone(g,e);g.fx.ring(h.area,a.r,c,.42);g.sound.play('swing',.8,.6,e);shake(g,.4)
       for(let j=0,n=g.fx.dust.many(40);j<n;j++){const t=j/n*6.28,r=a.r*(.55+.4*random());g.fx.dust.put(e.x+sin(t)*r,height(e.x,e.z)+.6+random()*1.4,e.z+cos(t)*r,cos(t)*13,random()*2,-sin(t)*13,.4,.09,j%2?c:d,j%3?kind.streak:sort,{power:2.6,drag:1.5,delay:j/n*.24})}
     }})
     return a.wind
   },
   step(g,e,a){
     const t=a.t-a.wind,f=e.form
     f.spin=t<0?-.7*ease(a.t/a.wind):-.7+(2*PI+.7)*ease(t/.4);f.raise=.5*ease(a.t/a.wind)*(1-ease(t/.4));f.strike=t>0?1-ease((t-.3)/.2):0
     return t<.5
   }},
 // 2 Guard. The screen lights up and scans the court with a ray.
 laser:{
   start(g,e,a){
     const span=.98,r=13.5,s={x:e.x,z:e.z,r,a:a.face=e.angle=bearing(e,g.p)}
     a.side=random()<.5?-1:1
     zone(g,e,new T.CircleGeometry(r,40,-PI/2-span,span*2),s,()=>false,{wind:.95,mute:true,life:.05})
     a.span=span;a.r=r;return .95
   },
   step(g,e,a,dt){
     const f=e.form,t=a.t-.95,[c,d,sort]=tone(g,e)
     e.angle=a.face;f.reach=ease(a.t/.5);f.lean=-.08
     if(t<0){
       if(random()<dt*50){const q=random()*7,o=g.fx.above(e,2.7);g.fx.dust.put(o.x+sin(q)*2,o.y+cos(q)*1.6,o.z+cos(q)*2,-sin(q)*5,-cos(q)*4,-cos(q)*5,.38,.1,random()<.5?c:0xffffff,kind.glow,{power:2.6})}
       return
     }
     if(!a.beam){
       const m=g.fx.laser(c,0xffffff,1.7),x=e.x,z=e.z
       let last=0,cool=0
       const yaw=k=>a.face+a.side*a.span*(2*k-1)
       a.beam=moving(g,e,{mesh:m,tick:step=>{
         last+=step;cool-=step
         const k=last/1.15,y=yaw(min(1,k)),from=g.fx.above({x:x+sin(y)*1.2,z:z+cos(y)*1.2},2.75),end={x:x+sin(y)*a.r,z:z+cos(y)*a.r}
         m.aim(from,g.fx.above(end,.35),.34+.06*sin(last*70));m.material.uniforms.power.value=1.3*min(1,last*14)*(1-ease((k-.93)/.07))
         const p=g.p,q=dist(p,{x,z}),off=wrap(bearing({x,z},p)-y)
         if(q<a.r&&abs(off)*q<.62&&abs(off)<1&&cool<=0&&!p.immune){cool=.7;strike(g,e,y,1)}
         for(let n=g.fx.dust.many(170)*step;n>0;n--)if(n>=1||random()<n){const w=2+random()*(a.r-2),X=x+sin(y)*w,Z=z+cos(y)*w;g.fx.dust.put(X,height(X,Z)+.1,Z,(random()-.5)*4,2+random()*5,(random()-.5)*4,.45,.08,random()<.6?c:d,sort,{power:2.4,gravity:10})}
         if(((last-step)/.13|0)!==(last/.13|0))g.fx.decal({x:x+sin(y)*7,z:z+cos(y)*7},2.4,mark.crack,c,0x1c2038,.9,{power:.9,lift:.12})
         return k<1
       },eta(p){
         const q=dist(p,{x,z}),off=a.side*wrap(bearing({x,z},p)-yaw(min(1,last/1.15)))
         return q>a.r||off<-.62/q||off>2*a.span?[]:[{delay:max(0,(off-.62/max(.7,q))*1.15/(2*a.span)),attack:this.attack}]
       }})
       a.beam.attack=e.attack;g.sound.play('spell',.7,.5,e);g.sound.play('rise',.4,.8,e)
     }
     g.trauma=max(g.trauma||0,.22);a.now=a.face+a.side*a.span*(2*min(1,t/1.15)-1);f.spin=wrap(a.now-a.face)*.55
     return t<1.25
   }},
 // The shield flies out and comes back. The front is open while it is away.
 shield:{
   start(g,e,a){a.face=e.angle=bearing(e,g.p);lane(g,e,3.1,12.6,a.face,{wind:.82,mute:true,life:.05});return .82},
   step(g,e,a){
     const f=e.form,t=a.t-.82
     e.angle=a.face;f.spin=t<0?.8*ease(a.t/.7):.8-1.5*ease(t/.14);f.reach=t<0?ease(a.t/.6):0;f.lean=t>0?.2*(1-ease((t-.2)/.4)):-.08
     if(t<0)return
     if(!a.thrown){
       a.thrown=true;e.disarmed=true;g.sound.play('swing',.9,.55,e);g.sound.play('clang',.4,.6,e)
       const [c,d]=tone(g,e),o={x:e.x,z:e.z},way=a.face,T1=1.5,side=random()<.5?-1:1
       const at=s=>{const L=12*sin(PI*s**.8),W=side*2.3*sin(2*PI*s);return {x:o.x+sin(way)*L+cos(way)*W,z:o.z+cos(way)*L-sin(way)*W}}
       const group=new T.Group(),part=e.kind==='golem'&&e.actor.joint?.ArmL
       const rim=g.fx.many('disc',1,0x1a2a78,c,2.2);g.fx.put(rim,0,0,-.12,0,2.05,.5,2.05);group.add(rim)
       g.scene.add(group)
       if(part){
         const m=part.clone();m.position.set(0,0,0);m.rotation.set(-PI/2+.12,0,0);m.scale.setScalar(e.size||1)
         m.visible=true;m.traverse(q=>{q.userData={...q.userData,borrowed:true}});group.add(m)
       }else{const m=g.fx.many('disc',1,0x182050,c,1.8);g.fx.put(m,0,0,0,0,1.35,1,1.35);group.add(m)}
       let now=0,cool=0,trail=0
       a.disc=moving(g,e,{mesh:group,tick:dt=>{
         // The way back is a second attack with a dodge of its own.
         if(now<T1/2&&now+dt>=T1/2)a.disc.attack={dodged:false}
         now+=dt;cool-=dt;trail+=dt
         const q=at(min(1,now/T1)),p=g.p
         group.position.set(q.x,height(q.x,q.z)+1.35,q.z);group.rotation.y=now*21
         // It shrinks before it can fill the lens.
         group.scale.setScalar(max(.12,limit((group.position.distanceTo(g.scene.worldToLocal(lens.copy(g.cam.position)))-3)/5)))
         if(dist(q,p)<1.7&&cool<=0&&!p.immune){cool=.8;strike(g,e,bearing(q,p),1)}
         if(trail>.09){trail=0;g.fx.decal(q,1.9,mark.shock,c,d,.4,{power:.9,lift:.13})}
         for(let n=0,m=g.fx.dust.many(3);n<m;n++){const w=random()*7;g.fx.dust.put(q.x+sin(w)*1.4,height(q.x,q.z)+1.2+random()*.4,q.z+cos(w)*1.4,cos(w)*7,random()*2,-sin(w)*7,.3,.08,n%2?c:0xffffff,kind.streak,{power:2.6})}
         if(now>=T1){e.disarmed=false;g.fx.spark({x:e.x,z:e.z,y:2.6},d,true);g.sound.play('clang',.6,.7,e);shake(g,.25);return false}
         return true
       },eta(p){
         for(let k=0;k<=10;k++){const s=now+k*.05;if(s<T1&&dist(at(s/T1),p)<1.75)return [{delay:k*.05,attack:this.attack}]}
         return []
       }})
       a.disc.attack=e.attack
     }
     return t<1.55
   }},
 // Rows of memory pillars break out one after the other. Step between them.
 wall:{
   start(g,e,a){
     const way=a.face=e.angle=bearing(e,g.p),[c]=tone(g,e)
     for(let j=0;j<4;j++){
       const d=3.4+j*3.3,x=e.x+sin(way)*d,z=e.z+cos(way)*d
       line(g,e,x,z,13,1.9,way,{wind:.8,delay:.8+j*.24,burst:h=>{
         g.fx.grow(Array.from({length:9},(_,k)=>{const w=(k-4)*1.45;return {x:x+cos(way)*w,z:z-sin(way)*w,w:.95+random()*.35,h:1.7+1.5*random(),ry:random()*3,rx:(random()-.5)*.2,delay:abs(k-4)*.014}}),{name:'block',dark:0x1a2450,hot:c,time:.95,power:1.15})
         g.fx.erupt(h,1);g.sound.play('heavy',.55,.8+j*.08,h.area);shake(g,.34)
       }})
     }
     return .8
   },
   step(g,e,a){e.angle=a.face;const k=ease((a.t-.72)/.08);e.form.raise=ease(a.t/.5)*(1-k);e.form.strike=k*(1-ease((a.t-1.4)/.3));e.form.lean=.18*k;return a.t<1.7}},
 // Black squares first, white squares next. Change the colour you stand on.
 grid:{
   start(g,e,a){
     const p=g.p,[c]=tone(g,e),x=p.x,z=p.z
     for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++){
       const late=(j+k)&1,o={x:x+j*3.05,z:z+k*3.05}
       line(g,e,o.x,o.z,2.95,2.95,0,{wind:late?.7:.8,delay:late?1.5:.8,burst:h=>{
         g.fx.grow([{...o,w:2.5,h:late?1.5:2.1,delay:0}],{name:'block',dark:0x141c44,hot:late?0x9a6cff:c,time:.6,power:1});g.fx.erupt(h,1)
         if(!j||!k){g.sound.play('heavy',.34,late?1.1:.85,o);shake(g,.14)}
       }})
     }
     return .8
   },
   step(g,e,a){face(g,e);e.form.raise=a.t<.8?ease(a.t/.5):.6+.4*sin(a.t*14);return a.t<1.75}},
 // 3 Trick. Spores leave in two turning arms. Walk with the turn or cut them.
 spores:{
   start(g,e,a){
     const [c,d]=tone(g,e);a.turn=bearing(e,g.p)+.6;a.way=random()<.5?-1:1
     circle(g,e,e.x,e.z,2.3,{wind:.6,power:.6})
     a.shots=swarm(g,e,g.mobile?34:46,{name:'orb',size:.34,dark:0x5a1488,hot:0xffb8ff,glow:0xd868ff,sort:kind.bubble,power:.5,lasting:2.4,rate:9,look:(m,b,k)=>g.fx.put(m,b.i,b.x,b.y,b.z,k*(1+.16*sin(b.t*9)),k,k,b.t*2,b.a,0)})
     return .6
   },
   step(g,e,a,dt){
     const f=e.form,t=a.t-.6
     e.lift=.9*ease(a.t/.5)*(1-ease((t-1.5)/.3));f.spin=t<0?0:t*9*a.way;f.raise=ease(a.t/.4)*(1-ease((t-1.5)/.3));f.squat=0
     if(t>0&&t<1.5){
       const every=g.mobile?.092:.066
       for(a.next??=0;a.next<t;a.next+=every)for(const s of [0,PI]){
         const q=a.turn+a.way*a.next*2.5+s
         a.shots.add({x:e.x+sin(q)*1.2,z:e.z+cos(q)*1.2,y:height(e.x,e.z)+1.15,a:q,v:5.2,life:2.5,free:true})
         if(!s&&a.shots.list.length%6===1)g.sound.play('snap',.2,1.5,e)
       }
     }
     return t<1.8
   }},
 // The mist turns inwards and drags the hero to its heart before it bursts.
 pull:{
   start(g,e,a){
     const [c,d]=tone(g,e)
     circle(g,e,e.x,e.z,4.3,{wind:1.65,life:.1,power:1.1,burst:h=>{
       g.fx.slam(h.area,c,d,1.05,kind.bubble,0x6a8a78);g.fx.dome(h.area,c,d,5,.6,9,.9);shake(g,.7);g.sound.play('boss',.7,1,e,true)
     }})
     g.fx.decal(e,10,mark.swirl,c,d,1.8,{power:1.2,lift:.1});g.sound.play('flow',.8,.55,e);return 1.65
   },
   step(g,e,a,dt){
     const p=g.p,t=a.t,d=dist(p,e),[c,q]=tone(g,e),f=e.form
     f.spin=-t*t*4;f.raise=ease(t/.5)*(1-ease((t-1.6)/.1));f.squat=.5*ease(t/1.5)*(1-ease((t-1.6)/.08))
     if(t>.2&&t<1.6){
       if(d>1.8&&d<11&&!p.roll&&!g.act){const v=3.2*ease((t-.2)/.4)*dt,w=bearing(p,e);travel(g,p,sin(w)*v,cos(w)*v)}
       for(let n=g.fx.dust.many(150)*dt;n>0;n--)if(n>=1||random()<n){const w=random()*7,r=5+random()*5;g.fx.dust.put(e.x+sin(w)*r,height(e.x,e.z)+.2+random()*1.6,e.z+cos(w)*r,-sin(w)*r*1.5+cos(w)*4,.2,-cos(w)*r*1.5-sin(w)*4,.62,.1+random()*.2,random()<.6?c:q,random()<.3?kind.smoke:kind.streak,{power:1.6})}
     }
     return t<1.85
   }},
 // It melts away and stands behind you a moment later.
 ambush:{
   start(g,e,a){g.fx.summon(e,0x64f6bc);g.sound.play('flow',.6,1.2,e);e.air=0;e.hover=true;return .45},
   step(g,e,a,dt){
     const f=e.form,p=g.p
     if(a.t<.42){f.raise=a.t*2;e.gone=a.t>.1;return}
     if(!a.back){
       a.back=true;e.gone=false
       const old={x:e.x,z:e.z}
       search:for(const r of [3.1,3.6,2.8])for(let j=0;j<16;j++){
         const w=p.angle+PI+(j+1>>1)*(j%2?1:-1)*.36,o={x:p.x+sin(w)*r,z:p.z+cos(w)*r},look=bearing(o,p)
         if(dist(o,e.home)>12.4||!vacant(g,{...e,air:null},o.x,o.z,look))continue
         if(g.companion&&contact(g.companion,{...e,...o,air:null,solidYaw:look})?.gap<2.5)continue
         Object.assign(e,o,{angle:look,solidYaw:look,blinked:g.time,startX:o.x,startZ:o.z});break search
       }
       e.hover=false;g.fx.summon(e,0x64f6bc);if(dist(old,e)>1)g.fx.link(old,e,0x64f6bc);g.sound.play('warn',.8,1.15,e)
       e.attack={dodged:false};e.wind=e.windLength=.66
       circle(g,e,e.x,e.z,3.5,{wind:.66,attack:e.attack,burst:h=>{
         const [c,d]=tone(g,e);g.fx.ring(h.area,3.5,c,.4);g.fx.dome(h.area,c,d,3.4,.45,7,1);shake(g,.45);g.sound.play('heavy',.6,1.1,e)
         g.fx.grow(Array.from({length:10},(_,j)=>({x:e.x+sin(j*.63)*2.6,z:e.z+cos(j*.63)*2.6,w:.4,h:1.5+random(),ry:j*.63,rx:.5})),{dark:0x0a3a30,hot:c,time:.7})
       }})
     }
     const t=a.t-.42;f.raise=ease(t/.4)*(1-ease((t-.62)/.06));f.squat=.3*f.raise;f.spin=t>.62?-6.28*ease((t-.62)/.3):0
     return t<.98
   }},
 // Poison flowers open around the spirit from the inside out.
 bloom:{
   start(g,e,a){
     const [c,d]=tone(g,e),turn=random()*7
     for(let j=0;j<9;j++){
       const out=j>3,w=turn+(out?(j-4)*1.257+.4:j*1.571),r=out?7:3.5,o={x:e.x+sin(w)*r,z:e.z+cos(w)*r}
       circle(g,e,o.x,o.z,out?2.15:1.9,{wind:.7,delay:out?1.15:.75,life:.35,power:.9,burst:h=>{
         g.fx.pillar(o,c,d,1,4,.5,.8);g.fx.decal(o,2.3,mark.swirl,c,d,.8,{power:1.2,lift:.12})
         g.fx.grow(Array.from({length:6},(_,k)=>({x:o.x+sin(k*1.047)*.55,z:o.z+cos(k*1.047)*.55,w:.55,h:1.7,ry:k*1.047,rx:.72})),{dark:0x3a1450,hot:0xb0ffcf,time:.85})
         if(j%2)g.sound.play('snap',.4,.9,o)
       }})
     }
     return .75
   },
   step(g,e,a){e.form.raise=ease(a.t/.4)*(1-ease((a.t-1.1)/.3));e.form.spin=a.t*1.5;return a.t<1.4}},
 // 4 Ranged. Six missiles climb, turn and hunt. Cut them or roll through.
 missile:{
   start(g,e,a){
     const [c,d]=tone(g,e)
     a.shots=swarm(g,e,6,{name:'dart',size:.62,dark:0xc03a08,hot:0xfff0c0,glow:c,sort:kind.ember,radius:.6,power:.6,lasting:1.3,rate:120,boom:1,
       steer(b,dt){
         const p=g.p,ground=height(b.x,b.z)
         if(b.t<.5){b.y+=(8.4-b.t*9)*dt;b.pitch=-1.15+b.t*1.6;b.v=3.4+b.t*7;return}
         b.v=min(10.4,b.v+dt*13);b.y+=(ground+1.15-b.y)*min(1,dt*3.6);b.pitch=.45*limit((b.y-ground-1.2)/2)
         if(b.attack.dodged){b.life=min(b.life,b.t+.55);b.attack.dodged=2;return}
         if(b.attack.dodged)return
         const turn=wrap(bearing(b,p)-b.a),rate=(b.t<1?4.6:2.7)*dt
         b.a+=max(-rate,min(rate,turn))
       },
       look(m,b,k){g.fx.put(m,b.i,b.x,b.y,b.z,k,k,k,b.pitch||0,b.a,b.t*9)}})
     return .5
   },
   step(g,e,a){
     const f=e.form,n=a.t-.5
     f.raise=ease(a.t/.4)*(1-ease((n-.8)/.3));f.lean=-.3*f.raise
     while((a.n||0)<6&&n>=(a.n||0)*.12){
       const j=a.n=(a.n||0)+1,w=e.angle+(j%2?1:-1)*(.55+.28*j)
       a.shots.add({x:e.x+sin(w)*.8,z:e.z+cos(w)*.8,y:height(e.x,e.z)+3.7,a:w,v:3.4,life:3.5+j*.1})
       g.sound.play('swing',.5,1.4+j*.06,e);g.fx.light({x:e.x,z:e.z},tone(g,e)[0],26,.14,3.6)
     }
     return n<1
   }},
 // A thin line follows the hero, stops, and light fills it.
 snipe:{still:true,
   start(g,e,a){a.n=0;return .85},
   step(g,e,a,dt){
     const f=e.form,[c,d]=tone(g,e),every=.86,n=a.t/every|0,t=a.t-n*every
     if(n<3&&a.n===n){
       a.n++;const way=bearing(e,g.p);e.angle=way
       if(n){e.attack={dodged:false};e.wind=e.windLength=.78;g.sound.play('warn',.5,1.5,e)}
       a.zone=lane(g,e,1.5,24,way,{wind:.78,life:.1,power:1.05,attack:e.attack,burst:h=>{
         const w=h.area.a,end={x:e.x+sin(w)*24,z:e.z+cos(w)*24}
         g.fx.ray(g.fx.above({x:e.x+sin(w)*1.4,z:e.z+cos(w)*1.4},2.7),g.fx.above(end,.5),c,{r:.62,time:.34,power:2})
         for(let q=3;q<20;q+=4)g.fx.decal({x:e.x+sin(w)*q,z:e.z+cos(w)*q},1.8,mark.crack,c,0x241c30,.8,{power:1.1,lift:.12})
         g.fx.light(g.p,c,50,.2,2);g.fx.ripple(g.p,1.2,.02,1.6,.4);shake(g,.4);g.sound.play('spell',.8,.7,e);g.sound.play('heavy',.5,1.2,e)
         for(let k=0,m=g.fx.dust.many(40);k<m;k++){const q=2+random()*20,x=e.x+sin(w)*q,z=e.z+cos(w)*q;g.fx.dust.put(x,height(x,z)+.3+random(),z,(random()-.5)*7,1+random()*5,(random()-.5)*7,.45,.07,k%2?c:d,kind.streak,{power:2.8,gravity:7})}
       }})
     }
     if(n<3&&t<.54){
       const way=a.zone.area.a+max(-dt*3.4,min(dt*3.4,wrap(bearing(e,g.p)-a.zone.area.a)));e.angle=way
       a.zone.place(e.x+sin(way)*12,e.z+cos(way)*12,way)
     }
     f.reach=1;f.lean=t>.78&&t<.86?-.3:.1;f.recoil=t>.78?1-ease((t-.78)/.08):0
     return a.t<every*3+.05
   }},
 // A beacon drops near the hero and turns three walls of light.
 pulse:{still:true,
   start(g,e,a){
     const p=g.p,[c,d]=tone(g,e),w=bearing(p,e),o=clampHome(e,{x:p.x+sin(w)*3.4,z:p.z+cos(w)*3.4}),L=9.5,wind=.85,time=1.95
     const group=new T.Group(),turn=(random()<.5?-1:1)*1.08,arms=[]
     group.position.set(o.x,height(o.x,o.z),o.z);group.rotation.y=w+PI/3;g.scene.add(group)
     const core=g.fx.many('orb',1,0x803010,0xfff0c0,2.2);group.add(core)
     for(let j=0;j<3;j++){
       const m=new T.Mesh(new T.PlaneGeometry(.95,L),new T.MeshBasicMaterial({color:0xff1735,opacity:.5,transparent:true,side:T.DoubleSide,depthWrite:false}))
       caution(m.material,.95,L);m.rotation.set(-PI/2,j*2*PI/3,0,'YXZ');m.position.set(sin(j*2*PI/3)*L/2,.1,cos(j*2*PI/3)*L/2);group.add(m)
       const b=g.fx.laser(c,0xffffff,0);group.add(b);b.position.set(0,1,0);b.rotation.set(0,j*2*PI/3,0,'YXZ');b.scale.set(.01,.01,L);b.material.uniforms.span.value=L
       arms.push([m,b])
     }
     let t=0,cool=0
     const near=(q,extra=0)=>{ // Smallest angle from an arm, measured against the turn.
       const at=bearing(o,q);let best=9
       for(let j=0;j<3;j++){let x=(at-group.rotation.y-j*2*PI/3)*Math.sign(turn);x-=2*PI*Math.floor(x/(2*PI)+.5);if(x>-extra&&x<best)best=x}
       return best
     }
     const h=moving(g,e,{mesh:group,tick:dt=>{
       t+=dt;cool-=dt
       const live=t-wind,k=limit(live*9)*(1-ease((live-time+.2)/.2)),fall=limit(t/.3),q=dist(g.p,o)
       group.rotation.y+=turn*dt*(live>0?1:.45)
       g.fx.put(core,0,0,1.1+9*(1-fall)**2,0,.42+.08*sin(t*14),.42+.08*sin(t*14),.42,t*3,t*4)
       for(const [m,b] of arms){m.material.opacity=.3+.35*limit(t/wind);b.scale.x=b.scale.y=max(.01,.27*k*(1+.14*sin(t*60)));b.material.uniforms.power.value=1.05*k}
       if(live>0&&live<time-.15&&cool<=0&&q<L&&q>.5&&!g.p.immune&&abs(near(g.p,.55/q))*q<.52){cool=.75;strike(g,e,bearing(o,g.p),.9)}
       if(live>0&&live-dt<=0){g.sound.play('spell',.7,.6,o);g.fx.slam(o,c,d,.45,kind.streak);shake(g,.3)}
       if(live>0)for(let n=g.fx.dust.many(110)*dt;n>0;n--)if(n>=1||random()<n){const w=group.rotation.y+(random()*3|0)*2*PI/3,r=1+random()*(L-1);g.fx.dust.put(o.x+sin(w)*r,height(o.x,o.z)+.15,o.z+cos(w)*r,(random()-.5)*3,2+random()*4,(random()-.5)*3,.4,.07,random()<.6?c:d,kind.streak,{power:2.6,gravity:8})}
       return live<time
     },eta(p){
       const q=dist(p,o),x=near(p,.52/max(.6,q));if(q>L||q<.5||x>1)return []
       const delay=max(0,(x-.52/q)/abs(turn))+max(0,wind-t);return t-wind>time-.2?[]:[{delay,attack:this.attack}]
     }})
     h.attack=e.attack;return wind
   },
   step(g,e,a){face(g,e);e.form.reach=1;e.form.raise=.6*ease(a.t/.4);return a.t<2.5}},
 // Three curtains of light come down the length of the court.
 beams:{
   start(g,e,a){
     const p=g.p,w=bearing(e,p),[c]=tone(g,e)
     for(const j of [0,-1,1])line(g,e,p.x+cos(w)*j*3.3,p.z-sin(w)*j*3.3,1.9,20,w,{wind:.72,delay:.72+(j?.26:0),burst:h=>{
       const s=h.area,o=k=>g.fx.above({x:s.x+sin(w)*k,z:s.z+cos(w)*k},.9)
       g.fx.ray(o(-10),o(10),c,{r:.85,time:.36,power:1.7});g.fx.erupt(h,3);if(j<1)g.sound.play('spell',.6,.8,e);shake(g,.26)
     }})
     return .72
   },
   step(g,e,a){e.form.raise=ease(a.t/.4)*(1-ease((a.t-.9)/.2));return a.t<1.15}},
 // 5 Speed. Three cuts straight through the hero.
 flash:{
   start(g,e,a){a.n=0;a.phase=0;return .5},
   step(g,e,a,dt){
     const p=g.p,f=e.form,[c,d]=tone(g,e)
     a.phase-=dt
     if(!a.dash&&!a.aim){
       if(a.n===3){e.hover=false;f.lean=0;f.raise=0;return a.phase>-.16}
       const wait=a.n?.3:.5,w=bearing(e,p),far=min(dist(e,p)+3.8,13)
       a.goal=clampHome(e,{x:e.x+sin(w)*far,z:e.z+cos(w)*far});a.way=bearing(e,a.goal);a.len=max(3,dist(e,a.goal));a.aim=true;a.phase=wait;e.angle=a.way
       if(a.n){e.attack={dodged:false};e.wind=e.windLength=wait}
       lane(g,e,2.1,a.len+1,a.way,{wind:wait,life:.24,power:1,attack:e.attack,burst:()=>{}})
       g.sound.play('warn',.35,1.6,e)
     }
     if(a.aim){
       e.angle=a.way;f.squat=.55;f.lean=.42;f.raise=.9
       if(a.phase>0)return
       a.aim=false;a.dash=true;a.n++;a.from={x:e.x,z:e.z};a.phase=.75;e.air=0;e.hover=true;f.squat=0
       const y=1.5;g.fx.ray(g.fx.above(a.from,y),g.fx.above(a.goal,y),c,{r:.75,time:.42,power:1.5});g.fx.ray(g.fx.above(a.from,y+.7),g.fx.above(a.goal,y-.5),d,{r:.16,time:.55,power:2})
       g.sound.play('swing',.9,1.25,e);g.sound.play('cut',.6,.8,e);shake(g,.3);g.fx.ripple(a.goal,1.2,.02,1.6,.4)
     }
     f.lean=.7;f.raise=0;f.strike=1
     for(let j=0,n=g.fx.dust.many(5);j<n;j++)g.fx.dust.put(e.x+(random()-.5),height(e.x,e.z)+.5+random()*2,e.z+(random()-.5),-sin(a.way)*5+(random()-.5)*3,random()*2,-cos(a.way)*5+(random()-.5)*3,.6,.14,j%2?c:d,j%3?kind.petal:kind.streak,{power:1.4,drag:1})
     if(glide(g,e,a.goal,dt,0)<.05||a.phase<=0){a.dash=false;a.phase=0;f.strike=0;g.fx.decal(e,2.4,mark.shock,c,d,.4,{power:1})}
   }},
 // Blades of wind, first one, then two, then three.
 gale:{
   start(g,e,a){
     const [c]=tone(g,e);a.n=0
     a.shots=swarm(g,e,6,{name:'crescent',size:1.05,dark:0xff2a7a,hot:0xfff0f6,glow:c,sort:kind.petal,radius:1.15,power:.8,lasting:1.9,rate:46,cut:false,
       look(m,b,k){g.fx.put(m,b.i,b.x,b.y,b.z,k*1.05,k*2.4,k*1.05,0,b.a,b.tilt)}})
     return .42
   },
   step(g,e,a){
     const f=e.form,[c]=tone(g,e),every=.44,n=a.t/every|0,t=a.t-n*every
     if(n<3&&a.n===n){
       a.n++;a.way=e.angle=bearing(e,g.p)
       if(n){e.attack={dodged:false};e.wind=e.windLength=.36}
       a.ways=[[0],[-.2,.2],[-.42,0,.42]][n].map(q=>a.way+q)
       for(const w of a.ways)lane(g,e,2.3,14,w,{wind:.36,mute:true,life:.02})
     }
     if(n<3&&t>=.36&&a.cut!==n){
       a.cut=n;g.sound.play('swing',.8,1.1+n*.12,e);g.sound.play('cut',.4,.9,e);shake(g,.16)
       for(const w of a.ways)a.shots.add({x:e.x+sin(w)*1.5,z:e.z+cos(w)*1.5,y:height(e.x,e.z)+1.05,a:w,v:13.5,life:1.05,free:true,tilt:(n%2?1:-1)*(.35+.2*n),attack:e.attack})
     }
     e.angle=a.way;const s=n%2?-1:1
     f.spin=s*(t<.36?-.9*ease(t/.3):1.3*(1-ease((t-.36)/.08)));f.raise=t<.36?ease(t/.3):0;f.strike=t<.36?0:1;f.lean=.2
     return a.t<every*3
   }},
 // It leaves the picture and falls on your shadow, twice.
 dive:{
   start(g,e,a){a.n=0;return .95},
   step(g,e,a,dt){
     const f=e.form,[c,d,sort,soil]=tone(g,e),wait=a.n?.78:.95,p=g.p
     if(a.end){f.strike=1-ease((a.t-a.end)/.2);return a.t-a.end<.22}
     if(!a.zone){
       a.base=a.t;if(a.n){e.attack={dodged:false};e.wind=e.windLength=wait}
       a.zone=circle(g,e,p.x,p.z,3.1,{wind:wait,life:.08,attack:e.attack,burst:h=>{
         const o=h.area;g.fx.slam(o,c,d,.8,sort,soil);shake(g,.6);g.sound.play('heavy',.8,.85,o);g.sound.play('cut',.7,.7,o)
         for(const s of [-1,1]){const w=e.angle+s*.8;g.fx.ray(g.fx.above({x:o.x-sin(w)*4,z:o.z-cos(w)*4},s>0?2.6:.4),g.fx.above({x:o.x+sin(w)*4,z:o.z+cos(w)*4},s>0?.4:2.6),c,{r:.3,time:.4,power:2})}
       }})
     }
     const t=a.t-a.base,s=a.zone.area
     if(t<.18){f.squat=ease(t/.14);f.raise=.6;face(g,e);return}
     if(!a.up){a.up=true;takeoff(g,e)}
     const rise=ease((t-.18)/.2),fall=limit((t-(wait-.13))/.13)
     f.squat=0;f.raise=1-fall;f.strike=fall;f.lean=-.4*rise*(1-fall)+.8*fall;f.spin=t<wait-.2?0:6.28*fall;e.lift=10*rise*(1-fall**1.6)
     if(t<wait-.3)follow(a.zone,p,dt,9.5)
     if(t>.34)glide(g,e,clampHome(e,{x:s.x,z:s.z}),dt,wait-.1-t)
     if(t>=wait){
       touchdown(g,e);f.spin=0;f.strike=1;a.zone=null;a.up=false;a.n++
       if(a.n===2)a.end=a.t
     }
   }},
 // Lightning follows the steps of the hero. Keep walking.
 storm:{
   start(g,e,a){a.n=0;return .6},
   step(g,e,a){
     const [c,d]=tone(g,e),f=e.form
     face(g,e);f.raise=ease(a.t/.25);f.lean=-.12;f.spin=.1*sin(a.t*30)
     while(a.n<8&&a.t>=a.n*.17){
       const p=g.p,o={x:p.x+(random()-.5)*.8,z:p.z+(random()-.5)*.8};a.n++
       const attack=a.n%3===1?a.attack=e.attack={dodged:false}:a.attack
       circle(g,e,o.x,o.z,1.85,{wind:.6,life:.08,power:.9,attack,burst:()=>{
         g.fx.bolt(g.fx.above({x:o.x+(random()-.5)*5,z:o.z+(random()-.5)*5},11),g.fx.above(o,0),d,.085,.3,3);g.fx.decal(o,2.2,mark.crack,c,0x4a1838,.8,{power:1.3,lift:.12});g.fx.light(o,c,46,.2,2)
         g.sound.play('snap',.55,.6+random()*.3,o);shake(g,.2)
         for(let k=0,n=g.fx.dust.many(9);k<n;k++)g.fx.dust.put(o.x,height(o.x,o.z)+.2,o.z,(random()-.5)*10,2+random()*6,(random()-.5)*10,.45,.07,k%2?d:c,kind.streak,{power:3,gravity:11,drag:1})
       }})
     }
     return a.t<1.6
   }},
 // The seals themselves leave the halo and fall one by one.
 meteor:{
   start(g,e,a){a.n=0;g.sound.play('rise',.5,.7,e);return 1.05},
   step(g,e,a){
     const f=e.form
     face(g,e);f.raise=ease(a.t/.4)*(1-ease((a.t-1.5)/.3));f.lean=-.1
     while(a.n<5&&a.t>=a.n*.27){
       const j=a.n++,p=g.p,[c,d,sort,soil]=tones[j],o={x:p.x,z:p.z},w=j*1.257
       circle(g,e,o.x,o.z,2.6,{wind:1,life:.08,power:1,attack:{dodged:false},burst:()=>{g.fx.slam(o,c,d,.72,sort,soil);shake(g,.42);g.sound.play('heavy',.62,.6+j*.07,o)}})
       g.fx.lob([{from:g.fx.above({x:e.x+cos(e.angle)*3*cos(w),z:e.z-sin(e.angle)*3*cos(w)},3.4+3*sin(w)),to:o,delay:0,time:1,rise:3.6,size:1.15}],{name:'dart',dark:0x181024,hot:c,trail:c,sort,power:2.4})
     }
     return a.t<1.6
   }}
}

export function begin(g,e,type){
 e.act={type,t:0};e.form={squat:0,raise:0,strike:0,spin:0,lean:0,reach:0,recoil:0}
 e.attack={dodged:false}
 const wind=plays[type].start(g,e,e.act)
 e.wind=e.windLength=wind;e.walk=0
}
// Returns true while the attack lasts.
export function perform(g,e,dt){
 const a=e.act
 a.t+=dt;e.timer=.2
 if(plays[a.type].step(g,e,a,dt)!==false)return true
 calm(e);return false
}
export const still=e=>!!(e.act&&plays[e.act.type].still)
