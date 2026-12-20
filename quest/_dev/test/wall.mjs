import {buildWorld} from '../src/world.js'
globalThis.location=new URL(import.meta.url)
const {inhabitants}=await import('../src/life.js')
const {station,accompany}=await import('../src/companions.js')
import {regions} from '../src/data/regions.js'
import {readFileSync} from 'node:fs'
const {spellbooks}=JSON.parse(readFileSync(new URL('../data_spellbooks_r3.json',import.meta.url)))
const books=regions.map(r=>spellbooks.find(b=>b.region===r.card))
let actors=0
import * as T from 'three'
let ok=true
for(const index of [0,-1,1,2,3,4]){
 const w=buildWorld(false,index)
 const o={x:0,z:66,stage:3,zone:index,books:[index],defeated:[]}
 w.sync?.(o)
 if(index===0){
 for(let j=0;j<1400;j++) w.move(o,0,-.1)
 const safe=o.z>=-49.5
 console.log('Energy straight walk from shrine, five enemies alive, z',o.z.toFixed(2),'arena excluded',safe?'PASS':'FAIL')
 ok&&=safe
 const rock=new T.Matrix4(),q=new T.Vector3(),scale=new T.Vector3()
 let near=Infinity
 w.scene.traverse(m=>{
 if(!m.isInstancedMesh||m.geometry.type!=='DodecahedronGeometry')return
 for(let i=0;i<m.count;i++){
 m.getMatrixAt(i,rock);rock.decompose(q,new T.Quaternion(),scale)
 if(Math.abs(q.z)>47||scale.y<1.9||scale.x<2.99||scale.z<3.99)continue
 const pos=m.geometry.attributes.position
 for(let j=0;j<pos.count;j++)near=Math.min(near,Math.abs(q.fromBufferAttribute(pos,j).applyMatrix4(rock).x))
 }
 })
 console.log('Roadside rock nearest projected x',near.toFixed(2))
 }
 if(index<0){o.x=5;o.z=54;for(let j=0;j<35;j++)w.move(o,0,-.1)}
 else {o.z=0;w.move(o,0,-90)}
 const safe=index<0?o.z>52:o.z>=-49.5
 console.log(index<0?'Village fence':'Locked arena '+index,'z',o.z.toFixed(2),safe?'PASS':'FAIL')
 ok&&=safe
}
if(!ok)process.exitCode=1

import {movement,overlaps} from '../src/boundaries.js'
import {height} from '../src/world.js'
import assert from 'node:assert/strict'

// Test each collider independently so a neighbour cannot mask a broken one.
// A radial binary search starts every push just short of the actual surface.
// Measure the real camera-facing artwork, including the outer corners of
// the trimmed hair and soles, at every camera position on the routes.
const {cutout}=await import('../src/cutout.js')
const sheet=JSON.parse(readFileSync(new URL('../assets/art/cast/hero.json',import.meta.url)))
const hero=cutout('hero',{map:null,...sheet},()=>({equip(){},blade:new T.Group()}))
const stats=['phone','pc'].map(screen=>({screen,count:0,opaque:0,faded:0,transition:0,max:0,maxWithTransition:0,over:0,near:0,inside:0}))
let pushed=0,samples=0,objects=0,penetrations=0,inside=0
for(let zone=-1;zone<=4;zone++){
 const w=buildWorld(false,zone),cam=new T.PerspectiveCamera(69,390/844,.08,525)
 const before=pushed
 // Check actual village orbits and party placement with portals near the rim.
 function checkActor(o,name){
   assert(w.valid(o.x,o.z,.001),name+' overlaps solid in zone '+zone+' at '+o.x+' '+o.z)
   actors++
 }
 function actor(name){
   return {root:new T.Group(),pose:o=>checkActor(o,name)}
 }
 const party={zone,books:[zone],cleared:zone+1,met:true,hp:100,level:1,healed:[],portal:[0,-66]}
 const g={world:w,scene:new T.Group(),actor,p:party,sage:actor('sage'),smith:actor('smith'),books,yaw:0,mode:'play'}
 const loop=inhabitants(g)
 w.sync(party)
 for(let j=0;j<240;j++){
   const a=j*Math.PI/120
   if(zone>=0)party.portal=[13.4*Math.sin(a),-66+13.4*Math.cos(a)]
   station(g)
   if(zone>=0)accompany(g,1/60)
   for(const h of g.locals)checkActor(h,h.data.model)
   loop(party,j/12,1,true)
 }
 if(zone>=0){
   for(const e of regions[zone].mobs)checkActor(e,e.kind)
   checkActor({x:0,z:-66},regions[zone].boss)
 }
 w.sync({zone,books:[],cleared:zone,defeated:[]})
 for(const b of w.blocks){
   objects++
   const one=movement((x,z,r,fn)=>fn(b),()=>0)
   for(let j=0;j<16;j++){
     const dx=Math.sin(j*Math.PI/8),dz=Math.cos(j*Math.PI/8)
     let lo=0,hi=b.r+1
     for(let i=0;i<18;i++){
       const t=(lo+hi)*.5
       if(overlaps(b,b.x+dx*t,b.z+dz*t,.37))lo=t
       else hi=t
     }
     const o={x:b.x+dx*(hi+.1),z:b.z+dz*(hi+.1)}
     for(let i=0;i<120;i++){
       one.move(o,-dx*5.6/60,-dz*5.6/60)
       if(overlaps(b,o.x,o.z,.001)){penetrations++;break}
     }
     pushed++
   }
 }

 // Independent point-in-mesh test. Use triangle normals in the original
 // model space and the inverse of each actual instance transform.
 const triangles=new Map(),meshes=[]
 function register(geo,matrix,gate){
   if(!triangles.has(geo)){
     const faces=[],v=i=>new T.Vector3().fromBufferAttribute(geo.attributes.position,geo.index?geo.index.getX(i):i)
     for(let j=0;j<(geo.index||geo.attributes.position).count;j+=3)
       faces.push(new T.Plane().setFromCoplanarPoints(v(j),v(j+1),v(j+2)))
     triangles.set(geo,faces)
   }
   const bounds=new T.Box3().setFromBufferAttribute(geo.attributes.position).applyMatrix4(matrix)
   meshes.push({bounds,gate,inv:matrix.clone().invert(),faces:triangles.get(geo)})
 }
 for(const mesh of w.scene.children){
   if(!mesh.isInstancedMesh||!mesh.instanceColor||mesh.frustumCulled===false)continue
   for(let i=0;i<mesh.count;i++){
     const m=new T.Matrix4()
     mesh.getMatrixAt(i,m)
     register(mesh.geometry,m)
   }
 }
 for(const gate of w.gates){
   gate.group.updateMatrix()
   for(const m of gate.group.children){
     m.updateMatrix()
     register(m.geometry,gate.group.matrix.clone().multiply(m.matrix),gate.b)
   }
 }
 const local=new T.Vector3()
 for(const test of stats){
   const was=samples,p={x:0,z:66,stage:3,zone,books:[zone],defeated:[0,1,2,3,4]}
   w.sync(p)
   w.cameraWalls.reset()
   cam.aspect=test.screen==='phone'?390/844:1280/720
   let shortest=Infinity
   function check(){
     samples++
     test.count++
     cam.updateMatrixWorld()
     const feet=height(p.x,p.z)
     let low=Infinity,high=-Infinity
     hero.pose({...p,angle:Math.PI,sword:0},samples/60)
     hero.root.billboard(cam)
     hero.root.updateMatrixWorld(true)
     const mesh=hero.paper,geo=mesh.geometry
     for(let i=0;i<geo.drawRange.count;i++){
       local.fromBufferAttribute(geo.attributes.position,geo.index.getX(i)).applyMatrix4(mesh.matrixWorld).project(cam)
       low=Math.min(low,local.y)
       high=Math.max(high,local.y)
     }
     const ratio=(high-low)*.5
     assert(Number.isFinite(ratio))
     // Ignore only clearly dithered frames. Near-opaque recovery frames
     // still count against the height limit. Do not clip to the viewport.
     const mask=cam.userData.heroFade*.79,masked=mask>=.4
     if(mask>0&&!masked)test.transition++
     if(mask>0)test.faded++
     else{
       test.opaque++
       test.max=Math.max(ratio,test.max)
     }
     if(!masked){
       test.maxWithTransition=Math.max(test.maxWithTransition,ratio)
       if(ratio>.35)test.over++
     }
     if(cam.position.distanceTo(local.set(p.x,feet+1.575,p.z))<2){
       test.near++
       assert(masked)
     }
     const c=cam.position
     assert(c.y>height(c.x,c.z))
     shortest=Math.min(shortest,Math.hypot(c.x-p.x,c.z-p.z,c.y-height(p.x,p.z)-1.47))
     for(const {bounds,inv,faces,gate} of meshes)if(!gate?.disabled&&bounds.containsPoint(c)){
       local.copy(c).applyMatrix4(inv)
       if(faces.every(f=>f.distanceToPoint(local)<-1e-6)){
         test.inside++
         if(++inside<5)console.error('camera inside',zone,c,bounds)
         break
       }
     }
   }
   for(let i=0;i<540;i++){
     const a=i*Math.PI/39
     if(zone===-1){
       const paths=[[0,76],[6,70],[0,63],[-8,66],[-14,64],[-7,75],[1,78],[0,55]]
       const [x,z]=paths[Math.floor(i/30)%paths.length]
       w.move(p,(x-p.x)*.17,(z-p.z)*.17)
     }else if(i<360){
       w.move(p,3.87*Math.sin(a*.42)-p.x,66-i*.315-p.z)
     }else{
       p.stage=7;w.move(p,13.65*Math.sin(a)-p.x,-66+13.65*Math.cos(a)-p.z)
     }
     assert(w.valid(p.x,p.z),'route '+JSON.stringify(p))
     for(let j=0;j<12;j++)
       w.camera(cam,p,a*1.8+j*.012,.44+.55*Math.cos(a*2.8),false,false,1/60)
     check()
   }
   if(zone===4){
     p.duel=true;p.cleared=5;p.stage=7;w.sync(p)
     for(let i=0;i<360;i++){
       const a=i*Math.PI/90,r=12.6*Math.sin(a*.5)
       w.move(p,r*Math.sin(a)-p.x,-66+r*Math.cos(a)-p.z)
       assert(w.valid(p.x,p.z),'gate arena '+i)
       for(let j=0;j<12;j++)w.camera(cam,p,a*2.1+j*.014,.41+.49*Math.sin(a*3),false,false,1/60)
       check()
     }
     p.duel=false;p.cleared=0
   }
   if(zone>=0){
     for(const gate of w.gates){
       p.stage=3;p.books=gate.key==='shrine'?[]:[zone];p.defeated=[]
       w.sync(p)
       p.x=0;p.z=gate.b.z+.69
       for(let i=0;i<60;i++){
         w.move(p,3*Math.sin(i*.16)-p.x,gate.b.z+.69-p.z)
         assert(w.valid(p.x,p.z))
         for(let j=0;j<12;j++)w.camera(cam,p,i*.105,.12,false,false,1/60)
         check()
       }
     }
   }
   console.log(test.screen,'zone',zone,'nearest camera',shortest.toFixed(2),'objects',w.blocks.length,'pushes',pushed-before,'camera',samples-was)
 }
}
console.log({objects,pushed,penetrations,samples,inside,actors})
console.log(stats)
assert.equal(inside+penetrations,0)
for(const r of stats){
 assert.equal(r.count,4200)
 assert.equal(r.over,0)
 assert.equal(r.opaque+r.faded,r.count)
 assert(r.opaque>0&&r.near>0)
}

// Leave a low overhang for open ground. The restored silhouette must not
// blink back into the mask as the boom catches up with the change of pitch.
const town=buildWorld(false,-1)
for(const [name,aspect] of [['phone',390/844],['pc',1280/720]]){
 for(const fps of [30,60,120]){
   const cam=new T.PerspectiveCamera(55,aspect,.08,525)
   const p={x:-7.61897,z:74.02559,zone:-1,stage:0,angle:Math.PI}
   town.activate()
   for(let i=0;i<fps;i++)town.camera(cam,p,58.4206,-.05878,false,false,1/fps)
   const d=cam.position.distanceTo(new T.Vector3(p.x,height(p.x,p.z)+1.575,p.z))
   assert(d<2&&cam.userData.heroFade===1)
   p.x=0;p.z=76
   let previous=1,restored
   for(let j=1;j<=2*fps;j++){
     town.camera(cam,p,Math.PI,.41,false,false,1/fps)
     const v=cam.userData.heroFade
     assert(v<=previous+1e-6,'mask reappeared on exit '+name+' '+fps+' '+j+' '+v)
     if(v<1e-6&&!restored)restored=j/fps
     previous=v
   }
   assert(Math.abs(restored-.2)<1e-6)
   console.log('exit',name,fps,'fps','head',d.toFixed(3),'m','opaque after',restored,'s')
 }
}

// Approach the two screenshot locations at walking speed, then return.
// Check the intervening frames as well as the settled views.
const memory=buildWorld(false,1)
for(const [x,z,yaw,aspect] of [[3.88,35,4.54,1280/720],[-3.82,26,1.51,390/844]]){
 const cam=new T.PerspectiveCamera(55,aspect,.08,525)
 const p={x:0,z,stage:3,zone:1,books:[1],defeated:[],angle:Math.PI}
 memory.activate()
 memory.sync(p)
 const prev=new T.Quaternion()
 let angle=0,lastY,maxStep=0
 for(let i=0;i<290;i++){
   const u=T.MathUtils.clamp(i<120?(i-30)/60:1-(i-120)/60,0,1)
   memory.move(p,x*u-p.x,0)
   memory.camera(cam,p,yaw,.55,false,false,1/60)
   if(i){
     angle=Math.max(angle,T.MathUtils.radToDeg(cam.quaternion.angleTo(prev)))
     maxStep=Math.max(maxStep,Math.abs(cam.position.y-lastY))
   }
   if(i===120)assert(Math.abs(p.x-x)<.001&&cam.userData.heroFade===0)
   assert(cam.position.y>height(cam.position.x,cam.position.z))
   prev.copy(cam.quaternion)
   lastY=cam.position.y
 }
 console.log('ridge',x,'peak angle step',angle.toFixed(3),'deg, height step',maxStep.toFixed(3),'m')
 assert(angle<4&&maxStep<.4)
}
