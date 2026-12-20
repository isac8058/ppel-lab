import * as T from 'three'

const {sin,cos,PI,sqrt}=Math
export const limit=x=>Math.max(0,Math.min(1,x))
export function ease(x){
 x=limit(x)
 return x*x*(3-2*x)
}
export const wrap=a=>Math.atan2(sin(a),cos(a))
export const progress=slash=>limit((.15-slash)/.125)
export const halfArc=combo=>Math.acos(combo===3?-.46:.09)
export const reach=(combo,boss)=>(boss?4.65:3.45)+(combo===3?.59:0)
export const sweepAngle=(combo,u)=>(combo===2?1-2*u:2*u-1)*halfArc(combo)
export const atAngle=(combo,angle)=>.5+(combo===2?-.5:.5)*angle/halfArc(combo)

// Local +Z is forward. The two curved blades have an off-axis tip.
export function point(tier){
 return new T.Vector3([0,.16,0,.19,0][tier],1.338+.237*tier,0)
}
// Solve for the end of a rigid blade on the requested azimuth, measured
// from the character, rather than rotating the sword around its centre.
export function cut(combo,u,tier){
 const a=sweepAngle(combo,u),x=sin(a),z=cos(a)
 const slope=combo===1?1-2*u:combo===3?.42*cos(PI*u):0
 const grip=new T.Vector3(-.14+.35*x,1.11+.22*slope,.685+.125*z)
 const rise=(.55+.085*tier)*slope
 const d=grip.x*x+grip.z*z
 const r=d+sqrt(d*d+point(tier).lengthSq()-grip.x**2-grip.z**2-rise**2)
 const tip=new T.Vector3(r*x,grip.y+rise,r*z)
 return {grip,tip,r,a}
}

// One cycle spans two steps. The stance travels backwards by exactly the
// distance the root advances. Hermite recovery matches velocity at toe-off.
export function strideLength(speed,H){
 return (.98+.88*ease((speed-1)/4.6))*H/2.15
}
export function foot(u,length,run){
 u-=Math.floor(u+.5)
 const hold=.25-.073*run,span=1-2*hold
 if(Math.abs(u)<=hold)return {z:-u*length,lift:0,support:true}
 const v=((u<0?u+1:u)-hold)/span
 return {z:length*(ease(v)-span*v-hold),lift:(.073+.133*run)*sin(v*PI)**1.24,support:false}
}
export function walker(H){
 let x,z,t,phase=0,weight=0,speed=0,heading=0
 return (o,now,scale)=>{
   const dt=now-t,dx=o.x-x,dz=o.z-z,dist=Math.hypot(dx,dz)/scale
   const initial=t===undefined||dt<0||dt>.3||dist>1.1
   const moving=!initial&&dist>.00001&&!o.roll&&!o.flash&&!o.dead
   const desired=moving&&!o.slash&&!o.cast?Math.atan2(dx,dz):o.angle||0
   if(initial){
     weight=speed=phase=0;heading=desired
   }else if(dt>0){
     const actual=moving?Math.min(8,dist/dt):0
     weight=limit(weight+(moving?1:-1)*dt*11)
     speed+=((actual||speed)-speed)*(1-Math.exp(-dt*24))
     if(moving)phase=(phase+dist/strideLength(speed,H))%1
     heading+=wrap(desired-heading)*(1-Math.exp(-dt*31))
     if(o.slash&&o.slash<=.15)heading=desired
   }else if(o.previewStep!==undefined)heading=o.angle
   t=now;x=o.x;z=o.z
   // A single still pose (for the character gallery) supplies its own phase.
   const still=o.previewStep!==undefined
   const mix=o.roll?0:still?1:limit(weight)
   const rate=still?5.6*(o.pace??1):speed,run=ease((rate-1)/4.6)
   const length=strideLength(rate,H)
   const cycle=still?o.previewStep/(2*PI):phase
   const feet=[0,.5].map(offset=>{
     const f=foot(cycle+offset,length,run)
     f.z*=mix;f.lift*=mix
     return f
   })
   return {feet,heading,run:run*mix,weight:mix,cycle,
     pulse:mix*(.017+.024*run)*sin(2*PI*cycle)**2,
     stride:mix*sin(2*PI*cycle)}
 }
}

// Poses are authored in actor coordinates and never in camera coordinates.
export function swordFrame(o,gait,t){
 const tier=o.sword||0,combo=o.combo||1
 const cast=limit((o.cast||0)*5),raise=cast*(o.shout?1:.35)
 const grip=new T.Vector3(-.492-.11*gait.weight-.08*raise,.79+.103*gait.weight+gait.pulse+.046*gait.stride+.15*raise+.011*sin(t*2.85),
   .385+.145*gait.stride+.105*gait.run)
 const dir=new T.Vector3(-.59,.43+.68*raise-.15*gait.run,.91).normalize()
 const shape=point(tier)
 const active=o.slash>0||o.recovery>0
 let weight=0
 if(active){
   const u=o.contactPhase??progress(o.slash)
   const q=cut(combo,u,tier)
   weight=o.slash?ease((.25-o.slash)/.10):ease(o.recovery/.102)
   if(o.slash>.15&&o.previousCombo){
     const old=cut(o.previousCombo,1,tier)
     grip.copy(old.grip)
     dir.copy(old.tip).sub(old.grip).normalize()
   }
   grip.lerp(q.grip,weight)
   grip.z+=.19*sin(PI*weight)
   grip.y+=.158*sin(PI*weight)
   // Interpolate via the forward direction so the edge never returns through the torso.
   const target=q.tip.sub(q.grip).normalize()
   const yaw=(1-weight)*Math.atan2(dir.x,dir.z)+weight*Math.atan2(target.x,target.z)
   const pitch=(1-weight)*Math.asin(dir.y)+weight*Math.asin(target.y)
   dir.set(sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch))
 }
 // Use the actual point on the curved edge. Keep the crosspiece upright.
 const x=new T.Vector3(0,1,0).addScaledVector(dir,-dir.y).normalize()
 const z=new T.Vector3().crossVectors(x,dir)
 const rotation=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,dir,z))
 rotation.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),Math.atan2(shape.x,shape.y)))
 return {grip,rotation}
}
