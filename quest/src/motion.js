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

export const mix=(a,b,f)=>a+(b-a)*f
export const radians=PI/180
export const cycle=x=>x-Math.floor(x)

// Phase, hip flexion, knee flexion, toe pitch, displacement in cm.
// Nonuniform cubic interpolation with zero slope at every extremum.
const sprint=[
 [0,30,20,5,-1],[.08,18,42,12,-4.5],[.2,0,30,8,-1],
 [.33,-28,10,-35,2],[.42,-18,70,-20,4.5],[.5,0,103,-13,-1],
 [.55,10,110,-10,-4],[.58,18,108,-8,-4.5],[.7,48,95,-2,-1],
 [.75,52,85,0,.2],[.83,49,57,3,2],[.9,42,35,5,4.3],[.92,40,29,6,4.5]]
const stroll=[
 [0,25,5,10,-2],[.12,18,18,0,-.5],[.3,0,5,3,2],[.5,-18,8,8,-2],
 [.62,-10,40,-20,-.5],[.75,15,60,-5,1.8],[.8,22,47,0,2],[.9,28,10,8,.2]]
function curve(keys,u,k){
 const n=keys.length
 let i=0
 while(i<n-1&&u>=keys[i+1][0])i++
 const t=j=>keys[(j+n)%n][0]+Math.floor(j/n),v=j=>keys[(j+n)%n][k]
 const slope=j=>(v(j+1)-v(j))/(t(j+1)-t(j))
 const tangent=j=>{
   const a=slope(j-1),b=slope(j)
   return a*b>0?2*a*b/(a+b):0
 }
 const h=t(i+1)-t(i),f=(u-t(i))/h
 return mix(v(i),v(i+1),ease(f))+h*f*(1-f)*((1-f)*tangent(i)-f*tangent(i+1))
}
function sample(u,run,k){return mix(curve(stroll,u,k),curve(sprint,u,k),run)}
export function strideLength(speed,H){
 return (.82+.53*ease(speed/3)+.81*ease((speed-2.9)/2.7))*H/2.15
}
function foot(u,span,run,leg){
 const stance=mix(.62,.33,run),air=1-stance
 const hip=sample(u,run,1)*radians,bend=sample(u,run,2)*radians
 const pitch=sample(u,run,3)*radians
 const travel=span*(stance*.48-u)
 if(u<=stance)return {u,z:travel,lift:0,pitch,bend,stance,support:true}
 const v=(u-stance)/air
 // Continue backwards while the sole is close to the ground. The ankle
 // describes a loop, with the heel closest to the seat before knee drive.
 const arc=sin(PI*v)
 const swing=.5*leg*(sin(hip)+sin(hip-bend))
 const z=travel+span*ease((v-.07)/.86)
 const lift=leg*(1-.5*(cos(hip)+cos(hip-bend)))
 return {u,z:mix(z,swing,.55*arc*arc),lift:arc*(.049+.04*run)+lift*arc**1.45,
   pitch,bend,stance,support:false}
}

export function walker(H,leg){
 let x,z,t,phase=0,blend=0,speed=0,heading=0,turn=0,guard=0,wasMoving=false
 let settle=0,accelerate=0,stopSpeed=0,jog=0,talking=0
 const anchors=[null,null]
 return (o,now,scale=1)=>{
   const dt=now-t,dx=o.x-x,dz=o.z-z,dist=Math.hypot(dx,dz)/scale
   const still=o.previewStep!==undefined
   const reset=t===undefined||dt<0||dt>.3||dist>1.1
   const moving=!reset&&dist>.00001&&!o.roll&&!o.flash&&!o.dead
   const desired=moving&&!o.slash&&!o.cast?Math.atan2(dx,dz):o.angle||0
   const ready=Number(!!o.guard)
   let acceleration=0
   if(reset||still){
     blend=speed=phase=settle=turn=accelerate=jog=talking=0
     heading=desired;guard=ready;wasMoving=false
     anchors.fill(null)
   }else if(dt>0){
     const actual=moving?Math.min(9,dist/dt):0
     if(!moving&&wasMoving){settle=1;stopSpeed=speed}
     if(moving&&!wasMoving){accelerate=1;phase=.01;settle=0}
     const delta=wrap(desired-heading),maxTurn=4*PI*dt
     const rotation=Math.sign(delta)*Math.min(maxTurn,Math.abs(delta)*(1-Math.exp(-dt*31)))
     heading+=rotation
     turn+=(rotation/maxTurn-turn)*(1-Math.exp(-dt*17))
     guard=limit(guard+(ready?1:-1)*dt/.2)
     talking=limit(talking+(o.talking?dt:-dt)/.12)
     blend=limit(blend+(moving?dt/.12:-dt/.18))
     speed=moving?wasMoving?mix(speed,actual,1-Math.exp(-dt*23)):actual:stopSpeed
     acceleration=(moving?speed:0)-(wasMoving?stopSpeed:0)
     if(moving){
       phase=cycle(phase+dist/strideLength(speed,H))
       stopSpeed=speed
     }else if(settle)phase=cycle(phase+.25*dt*settle*speed/strideLength(speed,H))
     settle=limit(settle-dt/.18);accelerate=limit(accelerate-dt/.06)
     wasMoving=moving
   }
   const weight=still?1:ease(blend),rate=still?5.6*(o.pace??1):speed
   const goal=ease((rate-3)/.6)
   jog=still||weight===0?goal:jog+Math.sign(goal-jog)*Math.min(Math.abs(goal-jog),dt>0?dt/.12:0)
   const run=jog,length=strideLength(rate,H)
   const u=still?cycle(o.previewStep/(2*PI)):phase
   const feet=[0,.5].map((offset,i)=>{
     const f=foot(cycle(u+offset),length,run,leg)
     const lane=(i?1:-1)*H*.076
     f.x=lane
     // Store the planted point in world space, even on a bend or a speed change.
     const c=cos(heading),s=sin(heading)
     if(!f.support||still||o.slash||o.cast||(!moving&&dt!==0))anchors[i]=null
     else{
       const a=anchors[i]??={x:o.x+scale*(lane*c+f.z*s),z:o.z+scale*(f.z*c-lane*s)}
       const dx=(a.x-o.x)/scale,dz=(a.z-o.z)/scale
       f.x=dx*c-dz*s;f.z=dx*s+dz*c
       if(Math.abs(f.x-lane)>.19||Math.abs(f.z)>.49)anchors[i]=null
     }
     return f
   })
   x=o.x;z=o.z;t=now
   return {feet,heading,run:run*weight,weight,cycle:u,dt:reset?0:dt,reset,still,turn:turn*weight,
     talk:ease(talking),moving:wasMoving,desired,guard:ease(guard),launch:sin(PI*accelerate),stop:sin(PI*settle),
     pulse:sample(u,run,4)*weight*H/215,acceleration,rate,
     stride:weight*cos(2*PI*(u-.005))}
 }
}

const upAxis=new T.Vector3(0,1,0),edgeAxis=new T.Vector3(0,0,1)
export function bladeRotation(dir,tier){
 const shape=point(tier)
 const x=upAxis.clone().addScaledVector(dir,-dir.y).normalize()
 const z=new T.Vector3().crossVectors(x,dir)
 const rotation=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,dir,z))
 return rotation.multiply(new T.Quaternion().setFromAxisAngle(edgeAxis,Math.atan2(shape.x,shape.y)))
}
