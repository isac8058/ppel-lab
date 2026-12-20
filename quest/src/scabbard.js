import * as T from 'three'
import {height} from './world.js'
import {bladeRotation,point,ease,limit,radians as rad} from './motion.js'

const V=(...p)=>new T.Vector3(...p)
const {sin,cos,PI}=Math

// The collar stops below the wings. Section sizes are half dimensions in
// the blade's own XY plane. The tapered seams follow the two offset tips.
export const lips=[.289,.449,.547,.644,.741]
const depth=[.078,.084,.082,.087,.101]
const cross=[1.024,1.225,1.32,1.53,1.55]
const inclines=[29,27,28,25,25]
export function section(tier){
 const a=lips[tier],tip=point(tier),b=tip.y
 const w=[.102,.178,.185,.272,.273][tier],d=depth[tier]
 const profiles=[
   [[a,w],[1.122,w],[1.306,.065],[b,.019]],
   [[a,.156],[.574,.16],[1.246,.118],[1.364,w],[b,.012,.16]],
   [[a,w],[.615,.18],[1.31,.173],[1.362,.172],[b,.016]],
   [[a,w],[.86,w],[.94,.175],[1.61,.156],[1.678,.155],[1.924,.136,.06],[b,.018,.19]],
   [[a,w],[.86,w],[.947,.153],[1.405,.189],[1.698,.208],[1.88,.265],[2.239,.102],[b,.016]]
 ]
 const profile=profiles[tier],band=a+(b-a)*.56
 const knots=[[0,0,'dark'],[.012,.004,'edge'],[.049,.004,'brass'],[.065,0,'dark'],
   [.071,0,'leather'],[band-a-.019,0,'leather'],[band-a-.015,.003,'dark'],
   [band-a+.01,.003,'brass'],[band-a+.014,.003,'edge'],[band-a+.021,0,'leather'],
   [b-a-.069,0,'leather'],[b-a-.06,.003,'dark'],[b-a-.044,.003,'brass'],[b-a-.039,.003,'edge']]
 for(const [y] of profile.slice(1,-1))knots.push([y-a,0,'leather'])
 const rings=knots.sort((p,q)=>p[0]-q[0]).map(([offset,extra,color])=>{
   const y=offset+a
   const j=profile.findIndex(p=>p[0]>y)
   const [lo,r,l=0]=profile[j-1],[hi,R,L=0]=profile[j],k=(y-lo)/(hi-lo)
   return [y,l+(L-l)*k,r+(R-r)*k+extra,d+extra,color]
 })
 rings.push([b,tip.x,.024,d,'brass'],[b+.018,tip.x,.017,d*.73,'edge'],[b+.036,tip.x,.009,d*.39,'dark'])
 return rings
}
export function scabbard(tier,steps,ink){
 const colorsByPart={leather:[0x844629,0x7e301e,0x294064,0x164b47,0x1e3151][tier],
   brass:tier===2?0xb2d6ed:0xe9ab4b,edge:tier===2?0xecfaff:0xffdf8f,dark:0x422536}
 const rings=section(tier)
 const points=[],colors=[],index=[],open=[]
 // Each leather half rolls back from the mouth along the outside seam.
 // The channel opens towards the rear; the two straps stay on the liner.
 for(const sign of [1,-1]){
   const start=points.length/3
   const contour=[[1,.72],[.92,1],[0,1],[0,-1],[.92,-1],[1,-.72]]
   if(sign<0)contour.reverse()
   for(const [y,x,r,z,color] of rings){
     const base=points.length/3
     for(const [a,b] of contour){
       points.push(x+sign*r*a,y,z*b)
       const lip=b>0?1:.01
       open.push(x+sign*(r*a+((1-a)*r+.016)*lip),y,-z+(b+1)*.012)
       colors.push(...new T.Color(colorsByPart[color]).multiplyScalar(sign<0?.78:1).toArray())
     }
     if(base>start)for(let j=0;j<6;j++){
       const a=base+j,b=base+(j+1)%6
       index.push(a-6,a,b,b,b-6,a-6)
     }
   }
   const top=points.length/3-6
   for(let i=1;i<5;i++)index.push(start,start+i,start+i+1,top,top+i+1,top+i)
 }
 // Leather straps turn over the face and meet the back at both edges.
 const housing=points.length/3
 const d=depth[tier]
 for(const y of [cross[tier]-.105,cross[tier]+.105]){
   const j=rings.findIndex(q=>q[0]>y)
   const [a,,ra]=rings[j-1],[b,,rb]=rings[j],w=ra+(rb-ra)*(y-a)/(b-a)
   const path=[[-w*.82,-d-.046],[-w-.004,-d],[-w-.004,d*.8],[-w*.89,d+.004],
     [w*.89,d+.004],[w+.004,d*.8],[w+.004,-d],[w*.82,-d-.046]]
   for(let i=0;i<path.length;i++){
     const [x,z]=path[i],base=points.length/3
     for(const [dy,dz] of [[-.026,0],[.026,0],[.026,.004],[-.026,.004]]){
       points.push(x,y+dy,z+dz)
       open.push(x,y+dy,Math.min(z,-d)+dz)
       colors.push(...new T.Color(dy>0?0x854627:0x512837).toArray())
     }
     if(i)for(let j=0;j<4;j++){
       const a=base+j,b=base+(j+1)%4
       index.push(a-4,a,b,b,b-4,a-4)
     }
   }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geo.userData.housing=housing;geo.setIndex(index);geo.computeVertexNormals()
 const mesh=new T.Mesh(geo,new T.MeshToonMaterial({gradientMap:steps,vertexColors:true}))
 const closed=geo.attributes.position.array.slice()
 let last=0
 mesh.aperture=out=>{
   const lift=ease(out/.135)*(1-ease((out-.38)/.25))
   if(last===lift)return
   last=lift
   const pos=geo.attributes.position
   for(let i=0;i<closed.length;i++)pos.array[i]=closed[i]+lift*(open[i]-closed[i])
   pos.needsUpdate=true
   geo.computeVertexNormals()
 }
 const outline=new T.Mesh(geo,ink)
 outline.name='Outline';mesh.add(outline);mesh.name='Scabbard';mesh.castShadow=true
 return mesh
}

// The clock belongs to the rig. It cannot delay an attack or change a hit.
export function swordClock(){
 let draw=0,quiet=0,from=0,last=false,zone,initialized=false
 return (o,g,hit)=>{
   const safe=o.talking||o.unarmed||o.zone<0&&!o.slash
   const strike=!!o.slash
   if(!initialized||g.still||zone!==o.zone){
     // A pose first seen midway through a combo already has a drawn sword.
     draw=Number(o.guard&&!safe&&(!initialized||g.still)||(o.previousCombo||o.combo>1)&&strike)
     initialized=true;last=false;quiet=0
   }
   zone=o.zone
   if(strike&&!last)from=draw
   last=strike
   if(safe){draw=0;quiet=0}
   else if(strike){
     quiet=0
     draw=Math.max(draw,from+(1-from)*limit((.25-o.slash)/.07))
   }else if(!o.roll&&!o.dead&&!o.cast&&!hit&&!o.flash){
     if(o.guard)quiet=0
     else quiet+=g.dt
     if(o.guard||quiet<1.5&&draw>0)draw=limit(draw+g.dt/.232)
     else if(quiet>=1.5)draw=limit(draw-Math.min(g.dt,quiet-1.5)/.36)
   }
   return draw
 }
}

// Orient the broad face parallel to the painted back. Local positive X
// is the hero's left. Up and aft turn with the actual torso inclination.
export function mount(J,tier,sway,o,g,scale){
 const {neck,pelvis}=J
 const up=V(0,neck.y-pelvis.y,neck.z-pelvis.z).normalize()
 const aft=V(0,up.z,-up.y)
 const origin=pelvis.clone().lerp(neck,.555-.22*(J.tuck||0)).addScaledVector(aft,0.148+depth[tier])
 const length=cross[tier],tip=point(tier);tip.y+=.036
 const c=cos(g.heading),s=sin(g.heading),ground=height(o.x,o.z)
 let pitch=(inclines[tier]+.75*sway)*rad
 const x=V(),y=V(),q=new T.Quaternion(),h=V()
 for(let i=0;i<5;i++){
   x.copy(up).multiplyScalar(cos(pitch));x.x=sin(pitch)
   y.copy(up).multiplyScalar(-sin(pitch));y.x=cos(pitch)
   q.setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,aft))
   h.copy(origin).addScaledVector(y,-length)
   const cap=tip.clone().applyQuaternion(q).add(h)
   const rise=(height(o.x+scale*(c*cap.x+s*cap.z),o.z+scale*(c*cap.z-s*cap.x))-ground)/scale
   if(cap.y-rise>.33)break
   pitch=Math.max(.22,pitch-(rise+.353-cap.y)/Math.max(.3,tip.y-length))
 }
 return {grip:h,rotation:q,thickness:depth[tier]}
}
export function weaponPose(J,tier,draw,sway,rotation,o,g,scale){
 const {chest,wristR}=J
 const sheath=mount(J,tier,sway,o,g,scale)
 const {grip:h,rotation:q}=sheath
 const reach=ease((draw-.06)/.25),out=limit((draw-.31)/.69)
 if(!out){
   wristR.lerp(h,reach)
   wristR.z+=0.29*sin(PI*reach)
   wristR.x-=0.565*sin(PI*reach)
   // Approach the middle of the leather wrap sideways, past the pommel.
   if(reach>.53){
     const axis=V(0,1,0).applyQuaternion(q)
     wristR.addScaledVector(axis,-axis.dot(wristR.clone().sub(h))*ease((reach-.53)/.32))
     // Pass beside the raised gem on the guard before closing the glove.
     wristR.addScaledVector(V(-1,0,0).applyQuaternion(q),.18*sin(PI*reach)*ease((reach-.53)/.28))
     wristR.lerp(h,ease((reach-.81)/.19))
   }
   return {sheath,grip:h,rotation:q,draw,out,reach}
 }
 // Draw along the ferrule first. Its rear seam lets the point swing
 // clear of the right shoulder without changing the length of the sword.
 const k=ease((out-.19)/.39),m=ease((out-.58)/.42)
 const pulled=h.clone().add(V(0,-.175*ease(out/.22),0).applyQuaternion(q))
 const mid=chest.clone().add(V(-.83,.51,-.10))
 const hand=pulled.lerp(mid,k).lerp(wristR,m)
 hand.x-=.205*sin(PI*m)+.065*sin(PI*limit((draw-.83)/.17))
 hand.z-=.09*sin(PI*k)
 const roll=q.clone().multiply(new T.Quaternion().setFromAxisAngle(V(1,0,0),1.47*ease((out-.16)/.24)))
 const via=bladeRotation(V(-.76,.48,-.44).normalize(),tier)
 wristR.copy(hand)
 return {sheath,grip:wristR,rotation:roll.slerp(via,ease((out-.37)/.21)).slerp(rotation,m),draw,out,reach}
}

// The roll sheet covers the gear. Keep the socket with the curled rib
// cage, including when a roll interrupts an ongoing draw.
export function tuckMount(o,frame,scale){
 const {curl:{local,base,turn,k},blade}=frame
 const p=local.pelvis,c=local.chest,n=local.neck
 const pelvis=V(frame.J.pelvis.x,p.y+base,p.z)
 const neck=V(frame.J.neck.x,n.y+base,n.z).lerp(
   V(0,p.y+base+1.2*(c.y-p.y),p.z+1.2*(c.z-p.z)),k)
 const socket=mount({pelvis,neck,tuck:k},o.sword||0,0,o,frame.g,scale)
 const rot=new T.Quaternion().setFromAxisAngle(V(1,0,0),turn*2*PI)
 const pivot=V(0,base,0)
 socket.grip.sub(pivot).applyQuaternion(rot).add(pivot)
 socket.rotation.premultiply(rot)
 blade.sheath=socket
 if(!blade.out){blade.grip=socket.grip;blade.rotation=socket.rotation}
}
