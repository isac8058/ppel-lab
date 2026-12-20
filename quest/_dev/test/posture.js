import * as T from 'three'
import {height} from '../src/world.js'
import {sweepAngle,wrap,point,strideLength} from '../src/motion.js'
import {collisionCheck,sample} from './motion.js'

const {PI,sin,cos,hypot,atan2,abs,min,max}=Math
const V=(...args)=>new T.Vector3(...args)
const deg=180/PI
const sub=(p,q)=>p.clone().sub(q)
const range=a=>[min(...a),max(...a)]
const span=a=>max(...a)-min(...a)
const fmt=x=>Number(x.toFixed(5))
function posture(J){
 const spine=sub(J.chest,J.pelvis)
 return [deg*atan2(spine.z,spine.y),deg*atan2(spine.x,hypot(spine.y,spine.z))]
}
function crown(a){
 // Map the top opaque pixel of each column onto the actual head quad.
 const m=a.paper,{index,attributes:{position:p,uv},drawRange}=m.geometry
 const n=index.getX(drawRange.start+drawRange.count-6)
 const map=m.material.map.image,c=document.createElement('canvas')
 const w=c.width=map.width,h=c.height=map.height,ctx=c.getContext('2d')
 ctx.drawImage(map,0,0)
 const rgba=ctx.getImageData(0,0,w,h).data
 const x0=uv.getX(n)*w,y0=(1-uv.getY(n))*h
 const dx=uv.getX(n+1)*w-x0,dy=(1-uv.getY(n+3))*h-y0
 const pixels=[]
 for(let x=Math.ceil(x0);x<x0+dx;x++)for(let y=Math.ceil(y0);y<y0+dy;y++){
   if(rgba[4*(y*w+x)+3]<92)continue
   pixels.push([(x+.5-x0)/dx,(y+.5-y0)/dy]);break
 }
 return ()=>{
   let top=-Infinity
   for(const [u,v] of pixels)top=max(top,p.getY(n)+(p.getY(n+1)-p.getY(n))*u+(p.getY(n+3)-p.getY(n))*v)
   return top
 }
}
export async function measure(g){
 const cam=new T.PerspectiveCamera(),out={failed:[]}
 function assert(ok,name){if(!ok)out.failed.push(name)}
 const basic={x:0,z:37,angle:PI,sword:0,expression:0}
 function play(a,o,t,pitch=.41){
   cam.rotation.set(-pitch,0,0)
   a.pose({...basic,...o},t)
   a.root.billboard(cam);a.root.updateMatrixWorld()
   return a.frame.J
 }
 const idle=g.actor('hero'),guard=g.actor('hero')
 play(idle,{},0);play(guard,{guard:true},0)
 const high=crown(idle),low=crown(guard)
 const idleEnd=[],idleHeight=[],idleElbow=[],pulse=[],tilt=[],forearm=[],outside=[]
 const lean=[],drop=[],spacing=[],head=[],hand=[],clear=[],left=[],right=[]
 for(let i=1;i<=240;i++){
   const j=play(idle,{},i/120),k=play(guard,{guard:true},i/120)
   const tip=point(0).applyQuaternion(guard.frame.blade.rotation).add(k.wristR)
   const restTip=point(0).applyQuaternion(idle.frame.blade.rotation).add(idle.frame.blade.grip)
   idleEnd.push((restTip.z-j.toeR.z)*100);idleHeight.push(100*restTip.y)
   idleElbow.push(deg*sub(j.elbowR,j.shoulderR).angleTo(sub(j.wristR,j.elbowR)))
   pulse.push(k.pelvis.z*100);tilt.push(deg*Math.asin(sub(tip,k.wristR).normalize().y))
   forearm.push(100*(k.wristR.z-k.chest.z))
   outside.push(deg*atan2(k.ankleR.x-k.toeR.x,k.toeR.z-k.ankleR.z))
   lean.push(posture(k)[0]);drop.push(100*(j.pelvis.y-k.pelvis.y))
   spacing.push(100*(k.ankleL.z-k.ankleR.z))
   hand.push(100*(tip.y-k.wristR.y));clear.push(100*(tip.z-k.chest.z))
   head.push(100*(high()-low())/2.15)
   for(const [s,log] of [['R',right],['L',left]])log.push(deg*sub(k['knee'+s],k['hip'+s]).angleTo(sub(k['ankle'+s],k['knee'+s])))
 }
 out.idle={aheadOfToe:range(idleEnd),height:range(idleHeight),elbow:range(idleElbow)}
 out.guard={pulse:range(pulse),tilt:range(tilt),wrist:range(forearm),outside:range(outside),lean:range(lean),drop:range(drop),spacing:range(spacing),reduction:range(head),
    lift:min(...hand),ahead:min(...clear),kneeL:range(left),kneeR:range(right)}
 assert(min(...lean)>=12&&max(...lean)<=15&&min(...drop)>=7&&min(...spacing)>=45&&min(...head)>=3&&min(...hand,...clear)>0,'guard')
 const mover=g.actor('hero'),walkLean=[],holding=[],walkRoll=[]
 for(const speed of [2,5.6])for(let i=0;i<240;i++){
   const k=play(mover,{guard:true,z:-56-speed*i/120},20*speed+i/120)
   if(i<120)continue
   walkLean.push(posture(k)[0])
   holding.push(deg*Math.asin(point(0).normalize().applyQuaternion(mover.frame.blade.rotation).y))
   if(speed===2)walkRoll.push(deg*Math.asin(sub(k.shoulderL,k.shoulderR).normalize().y))
 }
 out.moving={lean:range(walkLean),blade:range(holding),walkRoll:range(walkRoll)}
 assert(min(...walkLean)>=10&&min(...holding)>25,'moving')
 const cast=g.actor('hero'),pain=g.actor('hero')
 const wizard=[],arm=[],rise=[],thrust=[],knock=[],back=[]
 for(let i=-30;i<66;i++){
   const t=i/120
   const c=play(cast,{cast:t>=0?max(0,.52-t):0},t+3)
   const h=play(pain,{flash:t>=0?max(0,.1-t):0,hitAngle:0},t+3)
   wizard.push(posture(c)[0]);arm.push(c.wristL.y-c.head.y)
   rise.push(c.ankleL.z);thrust.push(c.wristL.z-c.chest.z)
   knock.push(posture(h)[0]);back.push(h.ankleR.z)
 }
 out.magic={lean:range(wizard),overHeadCenter:max(...arm)*100,step:span(rise)*100,reach:max(...thrust)*100}
 out.hit={lean:min(...knock),step:span(back)*100}
 out.strikes=[]
 for(const combo of [1,2,3]){
   const a=g.actor('hero'),leg=combo===2?'ankleR':'ankleL'
   const y=[],feet=[],pitch=[],roll=[],shift=[]
   for(let i=-30;i<30;i++){
     const j=play(a,{guard:true,combo,slash:i>=0?.25-i/120:0},1+i/120)
     if(i<0)continue
     const [p,r]=posture(j)
     pitch.push(p);roll.push(abs(r));y.push(j.pelvis.y*100);feet.push(j[leg])
     shift.push(hypot(j.pelvis.x,j.pelvis.z)*100)
   }
   const step=100*max(...feet.flatMap(p=>feet.map(q=>hypot(p.x-q.x,p.z-q.z))))
   out.strikes.push({drop:span(y),step,lean:max(...pitch),side:max(...roll),travel:max(...shift)})
   assert(span(y)>=8&&step>=25&&max(...pitch)>=(combo===2?18:25)&&(combo===3||max(...roll)>=8)&&max(...shift)<=20,'cut '+combo)
 }
 const cycles=120,flight=[],hip=[],heels=[],shoulder=[],pelvis=[]
 const period=strideLength(5.6,2.15)/5.6
 const a=g.actor('hero')
 const {views,size}=await (await fetch('./assets/art/cast/hero.json')).json(),view=views[1]
 let time=-.8
 const at=t=>play(a,{x:5.6*(t+.8),z:-66,angle:PI*.5},t+2,.045)
 at(time)
 const markers=[0,1].map(i=>{
   const [X,Y,,,cx,cy,U,V]=view.parts['leg'+i],n=a.parts.legs[1]/2
   return view.soles[i].map(([x,y])=>sample(a.paper,[i*n,n],(U+cx+x-X)/size[0],1-(V+cy+y-Y)/size[1]))
 })
 for(let i=0;i<12;i++){
   const target=period*i/12
   while(time+1/120<target-.000001)at(time+=1/120)
   const j=at(time=target)
   for(const side of ['L','R']){
     const leg=sub(j['knee'+side],j['hip'+side]),shin=sub(j['ankle'+side],j['knee'+side])
     hip.push(deg*atan2(leg.z,-leg.y));heels.push(deg*leg.angleTo(shin))
   }
   const slope=(r,l)=>deg*Math.asin(sub(l,r).normalize().y)
   shoulder.push(slope(j.shoulderR,j.shoulderL));pelvis.push(slope(j.hipR,j.hipL))
   const heights=markers.flat().map(read=>{const p=read();return p.y-height(p.x,p.z)})
   if(min(...heights)>.022)flight.push(i+1)
 }
 out.gait={flight,hip:max(...hip),knee:max(...heels),shoulder:range(shoulder),pelvis:range(pelvis)}
 assert(flight.length>=2&&max(...hip)>=50,'flight')
 out.swords=[]
 let arc=[0,0,0],collisions={},checks=0
 for(let sword=0;sword<5;sword++){
   const a=g.actor('hero')
   play(a,{sword},0)
   const blade=a.blade.getObjectByName('sword'+sword),collision=collisionCheck(a,blade)
   const edge=blade.geometry.attributes.position,pts=Array.from({length:edge.count},(_,i)=>V().fromBufferAttribute(edge,i))
   const high=max(...pts.map(p=>p.y))
   const end=new T.Box3().setFromPoints(pts.filter(p=>p.y>high-.00001)).getCenter(V())
   const tip=()=>end.clone().applyMatrix4(blade.matrixWorld)
   const ground=[],rear=[],flat=[],side=[],socket=[]
   for(let i=0;i<cycles*2;i++){
     const t=i*period/cycles,z=-56-5.6*t
     play(a,{sword,z},t+2)
     if(i<cycles)continue
     const p=tip(),d=sub(p,a.blade.getWorldPosition(V()))
     ground.push(100*(p.y-height(p.x,p.z)))
     if(a.sheath){
       socket.push(p.distanceTo(a.sheath.localToWorld(end.clone())))
       socket.push(a.blade.getWorldPosition(V()).distanceTo(a.sheath.getWorldPosition(V())))
     }
     flat.push(deg*atan2(d.x,-d.y));side.push(deg*atan2(-d.y,d.z))
     rear.push(deg*atan2(d.x,-d.y*cos(.41)+d.z*sin(.41)))
   }
   out.swords.push({cm:min(...ground),flat:range(flat),rear:range(rear),side:range(side)})
   // On a back mount the tip points left of the grip. The old trailing
   // sword pointed to the right. Test the appropriate rigid attachment.
   if(a.sheath)assert(min(...ground)>=25&&max(...socket)<1e-5&&max(...rear,...flat)<0&&min(...side)>0&&max(...side)<90,'scabbard '+sword)
   else assert(min(...ground)>=25&&min(...rear,...flat)>=35&&max(...rear,...flat)<=55&&min(...side)>=15&&max(...side)<=25,'sword '+sword)
   for(const angle of [0,PI*.25,PI*.5,PI*.75,PI,-PI*.75,-PI*.5,-PI*.25]){
     const test=(o,t,label)=>{
       play(a,{angle,sword,...o},t)
       checks++
       const part=collision()
       if(part){
         const key=label+' '+part
         const val=collisions[key]??={count:0,first:[sword,angle,t]}
         val.count++
       }
     }
     for(let i=0;i<12;i++){
       test({previewStep:i*PI/6,guard:true},i/12,'move')
       test({guard:true},2+i*.33,'guard')
       test({},7+i*.33,'idle')
     }
     for(let i=0;i<90;i++){
       const t=i/120,combo=1+Math.floor(t/.25),age=t-(combo-1)*.25
       test({guard:true,combo,previousCombo:combo-1,slash:.25-age},15+t,'slash'+combo)
       if(age>=.1-1e-8&&age<=.225+1e-8){
         const d=tip().sub(a.root.position)
         const diff=abs(wrap(atan2(d.x,d.z)-angle-sweepAngle(combo,(age-.1)/.125)))*deg
         arc[combo-1]=max(arc[combo-1],diff)
       }
     }
   }
 }
 out.hits={checks,collisions,arc}
 assert(!Object.keys(collisions).length&&max(...arc)<15,'blade')
 const live=g.actor('hero')
 let n=0,below=0,smallest=90,first,travel=0
 for(let i=-60;i<720;i++){
   const t=i/60,guard=i>=0
   const o={guard}
   const speed=i<56?0:i<157?2:i<240?5.6:i>=360&&i<387?11:0
   travel+=speed/60;o.z=37-travel
   if(i>=270&&i<315){o.combo=1+Math.floor((i-270)/15);o.slash=.25-(i%15)/60;o.previousCombo=o.combo-1}
   if(i>=315&&i<322){o.combo=3;o.recovery=.102-(i-315)/60}
   if(i>=360&&i<387)o.roll=.45-(i-360)/60
   if(i>=450&&i<456){o.flash=.1-(i-450)/60;o.hitAngle=0}
   if(i>=510&&i<541)o.cast=.52-(i-510)/60
   if(i>=590&&i<621){o.cast=.52-(i-590)/60;o.shout=true}
   const J=play(live,o,t+2)
   if(!guard||o.roll||o.slash||live.frame.hit>0)continue
   const p=posture(J)[0]
   smallest=min(smallest,p);n++
   if(p<10){below++;first??=i}
 }
 out.active={n,below,smallest,first}
 assert(!below,'active')
 return JSON.parse(JSON.stringify(out,(k,v)=>typeof v==='number'?fmt(v):v))
}

// Traverse the actual road in each direction. Read the rigid sword tip
// and sample terrain at the tip rather than the centre of the hero.
export function grades(g){
 const actor=g.actor('hero'),cam=new T.PerspectiveCamera()
 cam.rotation.set(-.41,0,0)
 const sword=g.p.sword
 let count=0,clear=Infinity,rise=0
 for(const direction of [1,-1]){
   for(let i=0;i<=1260;i++){
     const z=direction*(-58+5.6*i/60),x=1.6*direction
     actor.pose({x,z,angle:direction===1?0:PI,sword},i/60)
     if(i<30)continue
     actor.root.billboard(cam);actor.root.updateMatrixWorld()
     const tip=actor.blade.localToWorld(point(sword))
     const ground=height(tip.x,tip.z)
     rise=Math.max(rise,ground-height(x,z))
     clear=min(clear,tip.y-ground)
     count++
   }
 }
 return {sword,count,rise:fmt(100*rise),clear:fmt(100*clear)}
}
