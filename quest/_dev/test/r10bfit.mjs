import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
globalThis.location=new URL(import.meta.url)
const {scabbard,section,lips,mount}=await import('../src/scabbard.js')
const {cutout}=await import('../src/cutout.js')
const {point}=await import('../src/motion.js')
const {height}=await import('../src/world.js')
const sheet=JSON.parse(readFileSync('assets/art/cast/hero.json'))
const skin=JSON.parse(readFileSync('test/r10b_skin.json'))
const {abs,min,max,hypot,sqrt,PI}=Math,V=(...x)=>new T.Vector3(...x)
const parts=['head','torso','upperR','foreR','handR','upperL','foreL','handL','thighR','calfR','footR','thighL','calfL','footL']
const ranges=()=>Object.fromEntries(parts.map(k=>[k,100]))
const keep=(r,k,v)=>r[k]=min(r[k]??Infinity,v)
const peak=(r,k,v)=>r[k]=max(r[k]??-Infinity,v)
async function geometry(i){
 const bytes=readFileSync('assets/models/sword'+i+'.glb')
 const {scene}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')
 const geo=scene.getObjectByName('sword'+i).geometry
 const pos=geo.attributes.position
 const faces=[],keys=new Map(),all=[]
 for(let j=0;j<pos.count;j++){
   const p=V().fromBufferAttribute(pos,j),key=p.toArray().join(',')
   if(!keys.has(key))keys.set(key,{p,adj:[],max:p.y})
   all.push(keys.get(key))
 }
 const ix=geo.index.array
 for(let j=0;j<ix.length;j+=3){
   const face=[all[ix[j]],all[ix[j+1]],all[ix[j+2]]]
   faces.push(face)
   for(const v of face)v.adj.push(...face)
 }
 // Separate the blade and inlays from the grip, guard and its jewels.
 for(const k of keys.values())if(!k.seen){
   const queue=new Set([k])
   for(const v of queue)for(const q of v.adj)queue.add(q)
   const top=max(...Array.from(queue,p=>p.p.y))
   for(const v of queue){v.seen=true;v.top=top}
 }
 const blade=faces.filter(f=>f[0].top>max(.345,lips[i]))
 const points=Array.from(keys.values(),v=>v.p)
 const rings=section(i),caseGeo=scabbard(i,null,null).geometry
 const sheath=Array.from({length:caseGeo.userData.housing},(_,j)=>V().fromBufferAttribute(caseGeo.attributes.position,j))
 const result={tier:i,edge:0,depth:0,width:0,caseDepth:0,caseWidth:0,trimDepth:0,trimWidth:0}
 for(const [y,c,r,d,color] of rings){
   peak(result,'trimWidth',r*2);peak(result,'trimDepth',d*2)
   if(color==='leather'||y===lips[i]||rings.slice(1,-1).some(q=>q[0]===y&&q[4]==='leather')){
     peak(result,'caseWidth',r*2);peak(result,'caseDepth',d*2)
   }
 }
 // Test the whole triangle in each linear interval, including cuts on a
 // ring boundary. The eight half planes are linear between these rings.
 function assess(p){
   if(p.y<lips[i]-1e-7)return
   const j=max(1,rings.findIndex(r=>r[0]>=p.y))
   const [a,l,r,d]=rings[j-1],[b,L,R,D]=rings[j],f=(p.y-a)/(b-a)
   const u=abs(p.x-l-(L-l)*f)/(r+(R-r)*f),v=abs(p.z)/(d+(D-d)*f)
   const e=max(u,v,(.28*u+.08*v)/.3536)
   if(e>result.edge){result.worst=p.toArray();result.edge=e}
   peak(result,'depth',2*abs(p.z));peak(result,'width',2*abs(p.x))
 }
 for(const f of blade){
   for(let j=0;j<3;j++){
     const a=f[j].p,b=f[(j+1)%3].p
     assess(a)
     for(const [y] of rings)if((y-a.y)*(y-b.y)<0)assess(a.clone().lerp(b,(y-a.y)/(b.y-a.y)))
   }
 }
 return {scene,caseGeo,points,blade,hilt:faces.filter(f=>f[0].top<=max(.345,lips[i])),result,sheath,rings}
}
const gear=await Promise.all([0,1,2,3,4].map(geometry))
if(process.argv.includes('section')){
 console.log(gear.map(q=>q.result));process.exit()
}

const vec=V(),ray=new T.Ray(),tmp=V()
function primitive(a,b,c){
 return {tri:new T.Triangle(a,b,c),box:new T.Box3().setFromPoints([a,b,c])}
}
for(const [i,q] of gear.entries()){
 const mesh=scabbard(i,null,null).geometry
 const n=mesh.userData.housing,ix=mesh.index.array
 q.caseFaces=[]
 for(let j=0;j<ix.length&&ix[j]<n;j+=3)q.caseFaces.push(primitive(...Array.from(ix.slice(j,j+3),k=>q.sheath[k])))
 q.swordFaces=q.blade.map(f=>primitive(...f.map(v=>v.p)))
 q.hiltFaces=q.hilt.map(f=>primitive(...f.map(v=>v.p)))
 q.pommel=q.hiltFaces.filter((t,j)=>q.hilt[j][0].top<-.07)
 q.guardFaces=q.hiltFaces.filter((t,j)=>q.hilt[j][0].top>.25)
 q.guard=q.points.filter(v=>v.y<lips[i])
}
function segment(a,b,faces){
 const len=a.distanceTo(b),bounds=new T.Box3().setFromPoints([a,b])
 let best=16
 ray.origin.copy(a);ray.direction.subVectors(b,a).normalize()
 const u=bounds.min,v=bounds.max
 for(const {tri:t,box} of faces){
   const e=box.min,f=box.max
   const x=max(0,u.x-f.x,e.x-v.x),y=max(0,u.y-f.y,e.y-v.y),z=max(0,u.z-f.z,e.z-v.z)
   if(x*x+y*y+z*z>=best)continue
   if(len&&ray.intersectTriangle(t.a,t.b,t.c,false,vec)&&vec.distanceToSquared(a)<=len*len)return 0
   best=min(best,t.closestPointToPoint(a,vec).distanceToSquared(a))
   if(!len)continue
   best=min(best,t.closestPointToPoint(b,vec).distanceToSquared(b))
   for(let p=0;p<3;p++){
     const d=ray.distanceSqToSegment(p===0?t.a:p===1?t.b:t.c,p===0?t.b:p===1?t.c:t.a,tmp)
     if(d<best&&tmp.distanceToSquared(a)<=len*len)best=d
   }
 }
 return sqrt(max(0,best))
}
function limbs(out,J,anchor,faces,swing=false){
 const inv=anchor.rotation.clone().invert()
 const local=p=>p.clone().sub(anchor.grip).applyQuaternion(inv)
 for(const k of ['L','R']){
   const [a,b,c,d,e,f,g]=['shoulder','elbow','wrist','hip','knee','ankle','toe'].map(p=>local(J[p+k]))
   keep(out,'upper'+k,segment(a,b,faces)-.078)
   if(swing&&k==='R'&&anchor.cuff){
     const u=local(anchor.cuff)
     keep(out,'foreR',min(segment(b,u,faces),segment(u,c,faces))-.068)
   }else keep(out,'fore'+k,segment(b,c,faces)-.068)
   keep(out,'hand'+k,segment(c,c,faces)-.08)
   if(!swing){
     keep(out,'thigh'+k,segment(d,e,faces)-.104)
     keep(out,'calf'+k,segment(e,f,faces)-.091)
     keep(out,'foot'+k,segment(f,g,faces)-.106)
   }
 }
}
const {torso,head,calibrate}=await import('./r10bcontact.js')
calibrate(skin)
const actor=()=>cutout('hero',{map:null,...sheet},()=>({equip(){}}))
function trial(i,action,rate=60){
 const q=gear[i],a=actor(),r={action,frames:0,...ranges()},p={angle:PI,x:0,z:36,sword:i,zone:0}
 for(let j=-rate;j<rate*(action==='roll'?.45:1.2);j++){
   const t=j/rate
   if(action==='turn')p.angle=PI+max(t,0)*5
   const speed=action==='idle'?0:action==='walk'?1.55:action==='stop'&&j>=0?0:action==='roll'&&j>=0?11:5.6
   p.x+=speed/rate*Math.sin(p.angle);p.z+=speed/rate*Math.cos(p.angle)
   if(action==='roll'&&j>=0)p.roll=.45-t
   a.pose(p,2+t)
   if(j<0)continue
   const f=a.frame,J=f.J
   const anchor=f.blade.sheath
   if(f.curl){
     // Rotate the stowed equipment with the tucked spine for the clearance
     // audit. The rolling atlas itself has no visible weapons.
     const {local,base,turn}=f.curl
     const raw=Object.fromEntries(Object.keys(local).map(k=>[k,V(J[k].x,local[k].y+base,local[k].z)]))
     const R=new T.Quaternion().setFromAxisAngle(V(1,0,0),-turn*2*PI),pivot=V(0,base,0)
     const bind={grip:anchor.grip.clone().sub(pivot).applyQuaternion(R).add(pivot),
       rotation:R.multiply(anchor.rotation)}
     // Centred head quad and tilt used by the rolling side sheet.
     const k=f.curl.k,theta=1.04*k,sy=(.86-.13*k)*(1+.066*k)/327,sx=(.94-.145*k)*(1+.066*k)/356
     for(const pt of q.sheath.concat(q.guard)){
       vec.copy(pt).applyQuaternion(bind.rotation).add(bind.grip).sub(raw.head)
       const y=vec.y-.012*k,z=vec.z-.014*k
       const a=y*Math.cos(theta)+z*Math.sin(theta),b=z*Math.cos(theta)-y*Math.sin(theta)
       const row=skin[1].h0[max(0,min(skin[1].h0.length-1,Math.round(163-a/sy)))]
       const off=b-(23+(row[1]+row[2])*.5)*sx
       const radius=(row[2]-row[1])*.5*sx
       keep(r,'head',max(abs(a)-sy*163,(hypot(off/radius,vec.x/.48)-1)*min(.48,radius)))
     }
   }else{
     torso(f,anchor,i,r)
     head(r,f,anchor,q.sheath)
     head(r,f,anchor,q.guard)
   }
   limbs(r,J,anchor,q.caseFaces)
   limbs(r,J,anchor,q.hiltFaces)
   r.frames++
 }
 return r
}
function exchange(i,direction,hz,v){
 const q=gear[i],a=actor(),p={x:0,z:35,angle:PI,zone:0,sword:i,guard:direction<0}
 const result={direction,hz,v,frames:0,hits:0},errors={}
 for(let j=-hz;j<2*hz;j++){
   p.z-=v/hz
   if(j>=0)p.guard=direction>0
   a.pose(p,2+j/hz)
   const f=a.frame,{J,blade:b}=f
   if(j<0||!b.draw||b.draw===1)continue
   result.frames++
   const d={}
   limbs(d,J,b,q.swordFaces,true)
   limbs(d,J,b,q.guardFaces,true)
   // Only the gripping hand may touch the grip and its end cap.
   // Check the entire pommel against the right forearm too.
   const butt={}
   limbs(butt,J,b,q.pommel,true)
   keep(d,'foreR',butt.foreR)
   if(b.reach<.85)keep(d,'handR',butt.handR)
   const grip={}
   limbs(grip,J,b,q.hiltFaces,true)
   for(const key of ['upperL','foreL','handL','upperR'])keep(d,key,grip[key])
   head(d,f,b,q.points)
   const inv=b.rotation.clone().invert()
   const local=p=>p.clone().sub(b.grip).applyQuaternion(inv)
   d.body=min(segment(local(J.pelvis),local(J.neck),q.swordFaces),segment(local(J.pelvis),local(J.neck),q.hiltFaces))-.126
   const contact=[]
   for(const [k,value] of Object.entries(d)){
     if(typeof value!=='number')continue
     keep(result,k,value)
     if(value<0){
       const w=errors[k]??=[]
       w.push(+b.draw.toFixed(3))
       contact.push(k)
     }
   }
   if(contact.length)result.hits++
 }
 return {result,errors}
}
// Run the production route over the two terrain meshes and collect
// skin to gear distances at every step, including the pivot.
const {road}=await import('./r10.js')
const {buildWorld}=await import('../src/world.js')
let worlds
async function pathCheck(tier){
 const q=gear[tier],gaps={},a=cutout('hero',{map:null,...sheet},()=>({
   equip(){},blade:q.scene,sheath:{geometry:q.caseGeo}
 }))
 const pose=a.pose
 a.pose=(p,t)=>{
   pose(p,t)
   const {J,blade:b}=a.frame
   limbs(gaps,J,b.sheath,q.caseFaces)
   limbs(gaps,J,b.sheath,q.hiltFaces)
 }
 const r=await road({actor:()=>a,loadWorld:p=>{
   const w=worlds[p.zone+1]
   w.activate();w.sync(p)
   return w
 }},tier)
 return {gaps,r}
}
const results=[]
for(let i=0;i<5;i++){
 const exchanges=[]
 for(const rate of [30,60,120])for(const v of [0,5.6])for(const dir of [-1,1]){
   const {result:r,errors:e}=exchange(i,dir,rate,v)
   if(r.hits)console.log('interference',i,rate,v,dir,r.hits,e)
   exchanges.push(r)
 }
 const actions=['run','walk','idle','stop','turn','roll'].map(n=>trial(i,n))
 // The tucked sprite hides all equipment. Report the inferred limb
 // clearances in addition to the visible poses.
 delete actions.at(-1).torso
 const minima=Object.fromEntries(parts.map(k=>[k,min(...actions.map(t=>t[k]??Infinity))]))
 minima.gap=max(...actions.slice(0,-1).map(t=>t.gap))
 const codes=['head','body',...parts.slice(2,8)]
 const swept=Object.fromEntries(codes.map(k=>[k,min(...exchanges.map(t=>t[k]))]))
 results.push({section:gear[i].result,actions,minima,exchanges,swept})
 console.log(i,parts.concat('gap').map(k=>k+':'+Math.round(minima[k]*1000)).join(' '), 'draw and return',codes.map(k=>k+':'+Math.round(swept[k]*1000)).join(' '))
}
worlds=[buildWorld(false,-1),buildWorld(false,0)]
for(const row of results)row.path=await pathCheck(row.section.tier)
writeFileSync('test/r10b_fit.json',JSON.stringify(results,null,2))
for(const {path,section:s,minima:m,exchanges:e,actions} of results){
 assert.ok(Math.abs(path.r.travel-168)<1e-5 && path.r.frames===1800 && path.r.rear<=JSON.parse(readFileSync("test/r10_after.json")).extra.routes[s.tier].rear/2)
 assert.ok(path.r.backMin>=0 && path.r.gap<=.04 && !path.r.through && !path.r.undocked && !path.r.low)
 assert.ok(Object.values(path.gaps).every(x=>x>=0))
 assert.ok(s.edge<=1)
 assert.ok(s.trimWidth<=s.width+.05&&s.trimDepth<=s.depth+.04)
 assert.ok(s.caseWidth<=s.width+.04&&s.caseDepth<=s.depth+.03)
 assert.ok(m.gap<=.04&&parts.every(k=>m[k]>=0&&m[k]<10))
 assert.ok(actions.every(x=>x.frames>0))
 assert.ok(e.length===12 && e.every(x=>x.frames>0&&!x.hits))
}
console.log('PASS')
