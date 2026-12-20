import {contactGaps,calibrate} from './r10bcontact.js'
import * as T from 'three'
import {point,strideLength,wrap} from '../src/motion.js'
import {height} from '../src/world.js'
import {stature} from '../src/cutout.js'
import {player,stepPlayer} from '../src/player.js'
import {attack,resolveSwing} from '../src/combat.js'
import {beginMotion} from '../src/bodies.js'
const {sin,cos,PI,abs,max,min,hypot}=Math,V=(...p)=>new T.Vector3(...p)
const span=a=>max(...a)-min(...a),range=a=>[min(...a),max(...a)]
const heroLeg=316.5*2.15/913
export const leg=name=>fetch('./assets/art/cast/'+name+'.json').then(r=>r.json()).then(({views:[f]})=>
  f.soles.reduce((sum,sole)=>sum+max(...sole.map(p=>p[1])),0)/2*(stature[name]||2.08)/f.height)
const contact=(a,f)=>{
 const v=f.sole.clone().applyQuaternion(a.root.quaternion).multiplyScalar(a.root.scale.x).add(a.root.position)
 return {v,on:v.y-height(v.x,v.z)<=.022+1e-8}
}
export function stride(g,name,speed,l,scale=1,sword=0,guard=false){
 const a=g.actor(name),hz=120,dt=1/hz,steps=480
 a.root.scale.setScalar(scale)
 const prev=[],x=[],y=[],dx=[],dy=[],dz=[],angle=[],ahead=[],above=[],rise=[],slip=[],bend=[]
 let phase,cycles=0,air=0,reverse=0,over=0,release=0
 for(let i=-120;i<=steps;i++){
   const t=i*dt
   a.pose({x:0,z:55-speed*t,angle:PI,sword,guard,pedestrian:name!=='hero'||scale!==1},t+2)
   const {J,g:m,blade}=a.frame
   if(i>0){
     cycles+=(m.cycle-phase+1)%1
     x.push(J.pelvis.x);y.push(J.pelvis.y)
     let down=false
     for(const [j,s] of ['R','L'].entries()){
       const f=m.feet[j],{v,on}=contact(a,f)
       if(on){
         down=true
         if(prev[j])slip.push(100*hypot(v.x-prev[j].x,v.z-prev[j].z))
       }
       prev[j]=on?v:null
       if(f.released)release++
       const A=J['hip'+s],B=J['knee'+s],C=J['ankle'+s],axis=C.clone().sub(A).normalize()
       const pole=V(j?.08:-.08,0,1).projectOnPlane(axis)
       if(B.clone().sub(A).dot(pole)<0)reverse++
       if(A.distanceTo(C)>l*.88+1e-6)over++
       bend.push(B.clone().sub(A).angleTo(C.clone().sub(B))*180/PI)
     }
     if(!down)air++
     if(blade){
       const d=point(sword).applyQuaternion(blade.rotation),tip=d.clone().add(blade.grip)
       dx.push(tip.x);dy.push(tip.y);dz.push(tip.z)
       ahead.push(tip.z-J.chest.z);above.push(tip.y-J.pelvis.y)
       angle.push(Math.asin(d.normalize().y)*180/PI);rise.push(blade.grip.y-J.chest.y)
     }
   }
   phase=m.cycle
 }
 const hzStep=2*cycles/(steps*dt)
 return {name,speed,l:l*scale,hz:hzStep,step:speed/hzStep,air:air/steps,vertical:100*span(y)*scale,sway:100*span(x)*scale,
   slip:slip.reduce((a,b)=>a+b,0)/slip.length,maxSlip:max(...slip),contacts:slip.length,reverse,over,release,bend:range(bend),
   tip:dx.length?{x:range(dx),y:range(dy),z:range(dz),ahead:min(...ahead),above:min(...above),angle:range(angle),hand:range(rise)}:null}
}
// Closest points between two finite segments including the parallel case.
function distance(a,b,c,d){
 const ab=b.clone().sub(a),cd=d.clone().sub(c),ac=a.clone().sub(c)
 const A=ab.lengthSq(),B=ab.dot(cd),C=cd.lengthSq(),D=ab.dot(ac),E=cd.dot(ac)
 const det=A*C-B*B,clamp=x=>max(0,min(1,x))
 let u=det>1e-12?clamp((B*E-C*D)/det):0
 const v=C?clamp((B*u+E)/C):0
 u=A?clamp((B*v-D)/A):0
 return ac.addScaledVector(ab,u).addScaledVector(cd,-v).length()
}
const widths=[.125,.19,.195,.271,.28]
function waist(g){
 return widths.map((w,tier)=>{
   const a=g.actor('hero'),len=point(tier).length(),r={tier,blade:10,shoe:10,leg:10,rear:0}
   for(let i=0;i<360;i++){
     a.pose({x:0,z:-56-i*5.6/120,sword:tier,angle:PI},i/120)
     if(i<120)continue
     const {J,g:m}=a.frame,theta=(28+1.5*m.stride)*PI/180
     const h=J.pelvis.clone().add(V(.445,.15,.18)),d=V(0,-sin(theta),-cos(theta))
     const end=h.clone().addScaledVector(d,len+.06),lip=h.clone().addScaledVector(d,.30)
     r.rear=max(r.rear,-end.z)
     r.blade=min(r.blade,end.y+.06*sin(theta));r.shoe=min(r.shoe,end.y)
     for(const s of ['L','R'])for(const [a,b] of [['hip','knee'],['knee','ankle']])
       r.leg=min(r.leg,distance(lip,end,J[a+s],J[b+s])-w-.12)
   }
   return r
 })
}
function first(g,sword){
 const p=player({zone:0,x:0,z:37,sword,angle:PI}),actor=g.actor('hero')
 const target={kind:'slime',hp:1000,x:0,z:35}
 const game={p,foes:[target],mode:'play',time:0,fx:{arc(){},spark(){},extend(){}},sound:{play(){}},ui:{float(){}},input:{keys:new Set(),x:0,y:0},yaw:PI}
 game.resolveSwing=()=>resolveSwing(game)
 const log=[]
 for(let i=-60;i<=30;i++){
   game.time=1+i/120
   if(!i)attack(game,true)
   if(i>0)stepPlayer(game,1/120)
   actor.pose(p,game.time)
   if(i<0)continue
   const {blade,J}=actor.frame,tip=point(sword).applyQuaternion(blade.rotation).add(blade.grip)
   log.push({ms:i/120*1000,damage:1000-target.hp,yaw:Math.atan2(tip.x,tip.z)*180/PI,tip:tip.toArray(),wrist:J.wristR.toArray()})
 }
 return log
}
export async function measure(g){
 const {skin}=await import('./r10b.js')
 calibrate(skin(g.actor('hero'),await (await fetch('./assets/art/cast/hero.json')).json()))
 const gait=[],ratesCapped=[]
 for(const [n,v,s] of [['hero',5.6],...Array.from({length:7},(_,i)=>['fellow'+i,7.6]),['helper',1.55],['smith',1.55,.89],['hero',1.55,.89],['helper',5]]){
   ratesCapped.push([stature[n]||2.08,s||1])
   gait.push(stride(g,n,v,await leg(n),s))
 }
 const graph=Array.from({length:38},(_,i)=>stride(g,'hero',(i+1)/5,heroLeg))
 const blade=[0,1,2,3,4].map(i=>[false,true].map(f=>stride(g,'hero',5.6,heroLeg,1,i,f).tip))
 const out={ratesCapped,gait,graph,blade,waist:waist(g),attack:[0,4].map(i=>first(g,i))}
 if(typeof extra==='function')out.extra=await extra(g)
 return JSON.parse(JSON.stringify(out,(_,x)=>typeof x==='number'?+x.toFixed(8):x))
}

function canvas(w,h){
 const c=document.createElement('canvas');c.width=w;c.height=h
 const ctx=c.getContext('2d')
 ctx.imageSmoothingQuality='high'
 return ctx
}
function label(c,x,y,t,size=17,color='#fff6e4',align='left'){
 c.textAlign=align;c.fillStyle=color;c.font='bold '+size+'px "Malgun Gothic"'
 c.fillText(t,x,y)
}
export async function row(g,tag,tier,phone=false,fellow='fellow0'){
 const kind=tag.replace('Game',''),town=tag==='town',boss=tag==='boss',helper=tag==='helper'
 const game=town||boss||tag==='land'||tag.endsWith('Game')
 const tiers=kind==='tiers'||kind==='back',back=kind==='back'
 const draw=kind==='draw',put=kind==='return',attack=kind==='attack',action=draw||put||attack
 const a=g.actor(helper?fellow:'hero')
 const count=phone?1:tiers?5:draw||put?8:town||kind==='land'?6:12
 const w=game?372:tiers?452:action?390:300,h=game?296:tiers?384:action?332:255
 const c=canvas(count*w,h+38),raw=document.getElementById('view')
 const speed=helper?7.6:tiers||attack?0:5.6
 const name=helper?fellow:'hero',l=await leg(name)
 const interval=draw?.25/7:put?.4/7:attack?.0225:strideLength(speed||5.6,stature[name]||2.08,l)/(speed||5.6)/12
 const span=action?4.85:tiers?2.92:helper?2.64:tier?3.43:2.98
 const width=span*innerWidth/innerHeight
 const cam=game?g.cam:new T.OrthographicCamera(-width/2,width/2,span/2,-span/2,.01,100)
 const scene=game?g.universe:new T.Scene()
 const angle=back||game?PI:PI/2
 const base=boss?-60.4:town?74:action?42:60
 const start=put?-1.9:-.77
 if(game){
   Object.assign(g.p,{zone:town?-1:0,books:[0],defeated:boss||put||attack?[0,1,2,3,4]:[],cleared:0,met:true,sword:tier,angle,x:0,z:base,duel:false})
   await g.enter(g.p.zone,true)
   g.mode='review';g.input.reset();g.sound.clear()
   g.scene.remove(g.hero.root);g.hero=a;g.scene.add(a.root)
   g.p.stage=boss?7:3
   if(boss)Object.assign(g.boss,{seen:true,state:'idle',angle:0})
   if(draw)Object.assign(g.foes[0],{x:0,z:base-8+.001})
   for(const o of g.foes){o.actor.root.visible=o.boss?boss:true;o.actor.pose(o,2)}
   for(const o of g.locals){o.actor.root.visible=town;o.actor.pose(o,2)}
   g.ui.setup()
 }else{
   const sun=new T.DirectionalLight(0xffe9d3,1.8);sun.position.set(3,6,5)
   scene.add(a.root,sun,new T.HemisphereLight(0xfffaf7,0xb7d8ff,1.86))
   cam.rotation.x=back?-.17:-.045
   const center=action?1.53:1.12
   cam.position.set(0,center,0).addScaledVector(V(0,0,1).applyQuaternion(cam.quaternion),30)
   const bg=canvas(innerWidth,innerHeight),grad=bg.createLinearGradient(0,0,0,innerHeight)
   grad.addColorStop(0,'#bcddeb');grad.addColorStop(.82,'#fff7e4');grad.addColorStop(1,'#dbe4db')
   bg.fillStyle=grad;bg.fillRect(0,0,innerWidth,innerHeight)
   bg.fillStyle='#9bb8b4';bg.fillRect(0,innerHeight*(.5+center*cos(cam.rotation.x)/span),innerWidth,2)
   scene.background=new T.CanvasTexture(bg.canvas);scene.background.colorSpace=T.SRGBColorSpace
 }
 g.display.reset()
 let t=start
 function step(next,i){
   const dt=next-t;t=next
   const p=game?g.p:{}
   Object.assign(p,{angle,x:speed*t*sin(angle),z:(game?base:-66)+speed*t*cos(angle),
    guard:boss||draw&&t>=0||put&&t< -1.5,sword:tiers?i:tier,blinkOffset:.5,
    slash:attack&&t>=0?max(0,.25-t):0,combo:attack?1:0,pedestrian:helper})
   a.pose(p,t+4)
   if(game){
     g.time=t+4;g.life(p,g.time,town?1:0,false)
     g.world.camera(cam,p,PI+(boss?.72:action?.65:phone?.52:.24),boss?.36:.41,false,false,max(.001,dt))
     g.world.lightScene(p,cam,g.time,false,town?1:0,0)
   }
 }
 step(start,0)
 for(let i=0;i<count;i++){
   const target=tiers?0:phone?.13:i*interval
   while(t+1/120<target-1e-7)step(t+1/120,i)
   step(target,i)
   if(!game)a.root.position.set(action?-.35:helper||back?0:tiers?.28:tier?.61:.37,0,0)
   g.display.draw(0,scene,cam)
   if(phone){g.mode='play';g.ui.tick();g.mode='review';return}
   const left=i*w
   if(game){
     const center=a.paper.localToWorld(a.projected.chest.clone()).project(cam)
     const sh=raw.height*(boss?.75:.62),sw=sh*w/h
     const x=min(raw.width-sw,max(0,(center.x+1)*raw.width/2-sw*(boss?.38:.5)))
     const y=min(raw.height-sh,max(0,(1-center.y)*raw.height/2-sh*(boss?.58:.54)))
     c.drawImage(raw,x,y,sw,sh,left,0,w,h)
   }else{
     c.drawImage(raw,left,0,w,h)
     if(!tiers)for(const [j,f] of a.gait.feet.entries())if(f.sole.y<=.022){
       const v=a.root.localToWorld(f.sole.clone()).project(cam)
       c.fillStyle=j?'#007672':'#d74b24';c.beginPath();c.arc(left+w*(.5+.5*v.x),h*(.5-.5*v.y)+6,4.6,0,2*PI);c.fill()
     }
   }
   c.fillStyle=i%2?'#16364a':'#102b3f';c.fillRect(left,h,w,38)
   c.fillStyle='#f4f5ec';c.fillRect(left,0,2,h)
   label(c,left+16,h+26,tiers?'강화 '+i:town?'마을':kind==='land'?'첫째 땅':String(i+1).padStart(2,'0'),18,'#78e2d8')
   if(!tiers)label(c,left+w-16,h+26,Math.round(target*1000)+' ms',18,'#fff5da','right')
 }
 if(!game)scene.background.dispose()
 return c.canvas.toDataURL()
}

function lines(a,tier){
 const {J,blade}=a.frame,{sheath}=blade
 const start=blade.grip,end=point(tier).applyQuaternion(blade.rotation).add(start)
 const cap=point(tier);cap.y+=.036;cap.applyQuaternion(sheath.rotation).add(sheath.grip)
 const pommel=V(0,-.296-.013*tier,0).applyQuaternion(blade.rotation).add(start)
 // The old 25 cm body capsule included empty space behind the cutout.
 // Measure from the side artwork and both head views, and keep the
 // independent segment check for the blade across the spine.
 const gaps=contactGaps(a,tier)
 const steel=distance(pommel,end,J.pelvis,J.neck)-.126-.08
 const ground=v=>{
   const p=v.clone().applyQuaternion(a.root.quaternion).add(a.root.position)
   return p.y-height(p.x,p.z)
 }
 const hand=start.distanceTo(J.wristR),dock=start.distanceTo(sheath.grip)
 const tilt=Math.asin((end.y-start.y)/point(tier).length())*180/PI
 return {low:ground(cap),tip:ground(end),rear:-cap.z,back:gaps.back,head:gaps.head,case:gaps.shell,edge:min(steel,gaps.edge),gap:gaps.gap,
   tilt,free:min(hand,dock)>1e-6,dock,hand,x:abs(end.x),ahead:end.z-J.chest.z,above:end.y-J.pelvis.y}
}
function observe(r,a,tier,prev){
 const q=lines(a,tier),m=a.gait,J=a.frame.J
 r.frames++;r.undocked+=Number(q.dock>1e-6||a.frame.blade.draw>0)
 r.free+=Number(q.free);r.rear=max(r.rear,q.rear)
 r.low+=Number(min(q.low,q.tip)<=.15)
 r.through+=Number(min(q.case,q.edge)<=0)
 r.gap=max(r.gap||0,q.gap);r.backMin=min(r.backMin??Infinity,q.back);r.headMin=min(r.headMin??Infinity,q.head)
 r.height=min(r.height,q.low);r.tip=min(r.tip,q.tip);r.margin=min(r.margin,q.case,q.edge)
 for(const [j,s] of ['R','L'].entries()){
   const {on,v}=contact(a,m.feet[j]),p=prev[j]
   if(p&&on){
     const slip=100*hypot(p.x-v.x,p.z-v.z)
     r.samples++;r.sum+=slip;r.peak=max(r.peak,slip)
   }
   prev[j]=on?v:null
   r.release+=Number(!!m.feet[j].released)
   const A=J['hip'+s],B=J['knee'+s],C=J['ankle'+s]
   if(A.distanceTo(C)>.88*heroLeg+1e-6)r.long++
   if(B.clone().sub(A).dot(V(j?.08:-.08,0,1).projectOnPlane(C.clone().sub(A).normalize()))<0)r.reverse++
 }
}
const near=(p,foes)=>p.zone>=0&&foes.some(e=>e.hp>0&&(e.boss&&e.seen||(e.x-p.x)**2+(e.z-p.z)**2<64))
export async function road(g,tier){
 const p=player({sword:tier,met:true}),a=g.actor('hero'),prev=[]
 const dt=1/60,sim={p,time:0,mode:'play',foes:[],input:{keys:new Set(['KeyW']),x:0,y:0},yaw:PI}
 const r={tier,frames:0,low:0,undocked:0,free:0,through:0,tip:10,height:10,margin:10,rear:0,
   samples:0,peak:0,sum:0,release:0,long:0,reverse:0,travel:0,replants:[]}
 for(const zone of [-1,0]){
   if(zone===0)Object.assign(p,{x:0,z:66,zone,books:[0],defeated:[0,1,2,3,4]})
   sim.world=await g.loadWorld(p)
   a.pose(p,sim.time)
   while(sim.time<30-1e-6){
     if(zone<0&&p.z<64)break
     if(zone===0&&p.z< -43)sim.yaw=0
     const x=p.x,z=p.z
     sim.time+=dt
     beginMotion(sim,dt);stepPlayer(sim,dt)
     p.guard=near(p,sim.foes)
     a.pose(p,sim.time)
     r.travel+=hypot(p.x-x,p.z-z)
     observe(r,a,tier,prev)
     if(a.gait.feet.some(f=>f.released)){
       const turn=abs(wrap(a.gait.desired-a.gait.heading))
       r.replants.push({zone,time:sim.time,z:p.z,turn:turn*180/PI})
     }
   }
   if(zone<0){r.town=r.frames;prev.length=0}
 }
 r.mean=r.sum/r.samples
 return r
}
export function encounter(g,tier,hz){
 const a=g.actor('hero'),p=player({x:0,z:58,zone:0,sword:tier,angle:PI,books:[0]})
 const e={x:0,z:47,hp:26,kind:'slime',index:0}
 const empty=()=>{},dt=1/hz
 const sim={p,world:g.world,mode:'play',time:0,foes:[e],input:{keys:new Set(['KeyW']),x:0,y:0},yaw:PI,
   s:{gold:'G'},ui:{float:empty,toast:empty},sound:{play:empty},fx:{arc:empty,spark:empty,extend:empty,beam:empty},commit:empty}
 sim.attack=()=>attack(sim);sim.resolveSwing=()=>resolveSwing(sim)
 const r={tier,hz,frames:0,free:0,run:0,wrong:0,hidden:0,through:0,minMargin:99}
 let last=0,quiet=0
 for(let i=0;i<6*hz;i++){
   sim.time=i*dt
   if(i){
     if(sim.freeze>0){sim.freeze=max(0,sim.freeze-dt);continue}
     if(e.z+2.25>p.z){
       sim.input.keys.clear()
       if(e.hp&&!p.slash)attack(sim,true)
     }
     beginMotion(sim,dt);stepPlayer(sim,dt)
   }
   p.guard=near(p,sim.foes)
   p.strikeYaw=sim.stroke?.angle
   a.pose(p,sim.time)
   const q=lines(a,tier),f=a.frame,d=f.blade.draw
   if(a.blade){
     a.root.billboard(g.cam);a.root.updateMatrixWorld(true)
     if(!a.blade.visible||!a.sheath.visible)r.hidden++
     const pos=a.blade.getWorldPosition(V()),h=a.root.localToWorld(f.J.wristR.clone())
     if(min(pos.distanceTo(h),pos.distanceTo(a.sheath.getWorldPosition(V())))>1e-5)r.free++
   }
   r.frames++;r.free+=Number(q.free)
   if(p.guard&&r.enter===undefined){r.enter=sim.time;r.distance=hypot(e.x-p.x,e.z-p.z)}
   if(d===1&&r.draw===undefined)r.draw=sim.time-r.enter
   if(d>0&&d<1){
     r.through+=Number(min(q.case,q.edge)<0)
     if(q.edge<0)(r.breach??=[]).push([i,d,q.edge,f.blade.grip.toArray(),f.J.head.toArray()])
     r.minMargin=min(r.minMargin,q.case,q.edge)
   }
   if(d===1&&p.guard&&p.walk&&!p.slash&&!f.attack){
     r.run++
     if(q.x>.45||q.ahead<=0||q.above<=0||q.tilt<20||q.tilt>45)r.wrong++
   }
   if(!e.hp){
     r.kill??=sim.time
     if(p.slash)quiet=0
     else quiet+=dt
     if(d<last&&r.wait===undefined)r.wait=quiet
     if(!d){r.sheathe=quiet-1.5;break}
   }
   last=d
 }
 return r
}
function pause(g,tier){
 const tests=[]
 for(const initial of [false,true])for(const action of ['roll','cast','flash','dead']){
   const a=g.actor('hero')
   const p={x:0,z:37,sword:tier,guard:initial,angle:PI,zone:0}
   for(let i=0;i<60;i++)a.pose(p,i/60)
   const start=a.frame.blade.draw
   let changed=0
   p.guard=!initial
   for(let i=0;i<24;i++){
     p[action]=action==='roll'?.45-i/60:.52-i/60
     a.pose(p,1+i/60)
     if(a.frame.blade.draw!==start)changed++
   }
   tests.push({action,start,changed})
 }
 return tests
}
async function extra(g){
 const routes=[],duels=[]
 g.loadWorld=async p=>{
   Object.assign(g.p,p)
   await g.enter(p.zone,true);g.mode='review';g.sound.clear()
   return g.world
 }
 for(let i=0;i<5;i++)routes.push(await road(g,i))
 for(const tier of [0,4])for(const hz of [30,60,120])duels.push(encounter(g,tier,hz))
 return {routes,duels,pause:pause(g,4)}
}

const ink='#10283c',mint='#63dfce',white='#fff9e8',muted='#b7cdd7'
function mast(c,w,id,title,note){
 c.fillStyle=ink;c.fillRect(0,0,w,c.canvas.height)
 c.fillStyle='#1d4356';c.fillRect(0,0,w,103)
 c.fillStyle=mint;c.fillRect(0,0,9,103)
 label(c,35,38,'PPEL QUEST     /     10     /     '+id,20,mint)
 label(c,33,83,title,33,white)
 label(c,w-32,79,note,22,muted,'right')
}
export function graph(b,a){
 const c=canvas(1960,946)
 mast(c,1960,'07','용사의 속도와 걸음','엉덩이 관절 높이 0.7453 m    ·    초당 120회 측정')
 const old='#ff996f',goal='#f3d581',step=a.gait[0]
 const speeds=a.graph.map(q=>q.speed)
 const reference=speeds.map(v=>{
   const ratio=heroLeg/(1.712*.53),speed=v/Math.sqrt(ratio)
   const smooth=u=>{u=min(1,max(0,u));return u*u*(3-2*u)}
   const step=1.79*ratio*(.82+.53*smooth(speed/3)+.81*smooth((speed-2.9)/2.7))/2.16
   return {step,hz:v/step}
 })
 const dash=(x,y,color,pattern,width=5)=>{
   c.strokeStyle=color;c.lineWidth=width;c.setLineDash(pattern)
   c.beginPath();c.moveTo(x,y);c.lineTo(x+64,y);c.stroke();c.setLineDash([])
 }
 for(const [x,color,t,pat] of [[42,old,'수정 전',[]],[292,mint,'수정 후',[]],[540,goal,'사람의 걸음을 다리 길이로 환산',[9,9]]]){
   dash(x,160,color,pat);label(c,x+82,168,t,24,white)
 }
 label(c,1910,168,'기준 속도 5.6 m/s    ·    점선과 수정 후 선이 겹침',22,muted,'right')
 for(const [j,[key,title,unit,high,spacing]] of [['hz','초당 걸음 수','걸음',8,2],['step','한 걸음 길이','m',1.6,.4],['air','두 발이 함께 뜬 시간','%',50,10]].entries()){
   const left=94+642*j,w=500,h=410,top=310
   const X=v=>left+v/8*w,Y=v=>top+h-h*v/high
   label(c,left-42,254,title,29,white);label(c,left+w,254,unit,23,muted,'right')
   if(key==='air'){
     c.fillStyle='#214751';c.fillRect(left,Y(45),w,Y(25)-Y(45))
     label(c,left+14,Y(43)+19,'목표 25~45 %',21,mint)
   }
   for(let k=0;k<=high+.001;k+=spacing){
     c.fillStyle='#355367';c.fillRect(left,Y(k),w,1)
     label(c,left-14,Y(k)+7,String(+k.toFixed(1)),21,muted,'right')
   }
   for(let i=0;i<=8;i+=2)label(c,X(i),top+h+35,String(i),21,muted,'center')
   label(c,left+w/2,top+h+78,'속도   m/s',22,muted,'center')
   c.fillStyle='#869caa';c.fillRect(X(5.6),top,1.5,h)
   for(const [arr,color,pat,width] of [[b.graph,old,[],5],[a.graph,mint,[],7],[reference,goal,[9,10],3]]){
     if(arr===reference&&key==='air')continue
     c.strokeStyle=color;c.lineWidth=width;c.setLineDash(pat);c.beginPath()
     arr.forEach((q,i)=>c.lineTo(X(speeds[i]),Y(q[key]*(key==='air'?100:1))))
     c.stroke();c.setLineDash([])
     if(arr!==reference){
       c.fillStyle=color;c.beginPath();c.arc(X(5.6),Y(arr[27][key]*(key==='air'?100:1)),8,0,2*PI);c.fill()
     }
   }
   const fmt=n=>key==='air'?(100*n).toFixed(1)+' %':n.toFixed(2)+' '+unit
   label(c,left+w/2,888,fmt(b.gait[0][key])+'     →     '+fmt(step[key]),28,mint,'center')
 }
 return c.canvas.toDataURL()
}
async function loadImage(name){
 const img=new Image()
 img.src='./test/r10_frames/'+name+'.png'
 await img.decode()
 return img
}
export async function board(tag){
 const json=async key=>(await fetch('./test/r10_'+key+'.json')).json()
 if(tag==='gait_graph')return graph(await json('before'),await json('after'))
 const both=(tag,t)=>[['수정 전   ·   '+t,'baseline'+tag],['수정 후   ·   '+t,'after'+tag]]
 const data={
  run_side:['01','옆에서 본 용사의 두 걸음','주황 점은 오른발    ·    청록 점은 왼발    ·    첫 칸부터 지난 시간',
    [...both('side0','강화 0'),...both('side4','강화 4')]],
  run_game:['02','마을에서 첫째 땅으로','게임 카메라 확대    ·    마을 강화 0    ·    첫째 땅 강화 4',
    [['수정 전','baselinetown0','baselineland4'],['수정 후','aftertown0','afterland4']]],
  draw:['03','적이 다가올 때와 처치한 뒤','강화 4    ·    넣기는 대기 1.5초가 끝난 시점부터 측정',
    [['뽑기   ·   게임 카메라','afterdrawGame4'],['뽑기   ·   옆모습','afterdraw4'],['넣기   ·   게임 카메라','afterreturnGame4'],['넣기   ·   옆모습','afterreturn4']]],
  draw_attack:['04','칼집에서 바로 첫 베기로','강화 4    ·    공격 입력 후 100~225 ms에 판정',
    [['옆모습','afterattack4'],['게임 카메라','afterattackGame4']]],
  combat_run:['05','산화 마왕 앞에서 달리기','강화 4    ·    초속 5.6 m    ·    게임 카메라 확대',both('boss4','전투 중')],
  sheath_tiers:['06','검을 강화할 때마다 바뀌는 칼집','오른쪽 어깨 위의 손잡이와 등 고정끈',
    [['옆모습','aftertiers4'],['뒷모습','afterback4']]],
  helper_run:['08','첫째 땅 동료가 달리는 두 걸음','초속 7.6 m    ·    주황 점은 오른발    ·    청록 점은 왼발',both('helper0','옆모습')],
  phone:['09','휴대폰에서 본 달리기','390 × 844    ·    기기 배율 3',[['첫째 땅','land','boss']]]
 }
 const [id,title,note,rows]=data[tag],phone=tag==='phone'
 const imgs=await Promise.all(rows.map(([t,...names])=>Promise.all(names.map(loadImage))))
 const width=phone?1560:max(...imgs.map(row=>row.reduce((n,v)=>n+v.width,0)))
 const heights=imgs.map(row=>Math.round(width*row[0].height/row[0].width/row.length))
 const c=canvas(width,103+heights.reduce((n,v)=>n+v+56,0)+12)
 mast(c,width,id,title,note)
 let y=103
 rows.forEach(([t],j)=>{
   const row=imgs[j],w=width/row.length,h=heights[j]
   label(c,30,y+38,phone?'칼집에 넣고 달릴 때':t,23,mint)
   if(phone)label(c,w+30,y+38,'전투 중 칼을 들고 달릴 때',23,mint)
   else if(tag==='run_game'){
     label(c,width*.25,y+38,'마을',22,white,'center');label(c,width*.75,y+38,'첫째 땅',22,white,'center')
   }
   y+=56
   row.forEach((v,i)=>c.drawImage(v,i*w,y,w,h))
   if(row.length>1){c.fillStyle=ink;c.fillRect(w-3,y,6,h)}
   y+=h
 })
 return c.canvas.toDataURL()
}
