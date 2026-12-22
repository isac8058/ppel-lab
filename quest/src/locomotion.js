import {wrap} from './motion.js'
import {travel,vacant,placeFree,contact} from './bodies.js'
import {dist,clamp,destination,restored} from './data/regions.js'

const {sin,cos,atan2,min,max,hypot,PI,sqrt}=Math
const face=(o,a,dt,rate=480)=>o.angle+=clamp(wrap(a-o.angle),-rate*dt*PI/180,rate*dt*PI/180)
// A leaping boss will come down where it hangs. The helper leaves that place in time.
const grounded=b=>b&&b.air!=null?{...b,air:null}:b
export function resetWalk(h,p){
 Object.assign(h,{vx:0,vz:0,walk:0,pedestrian:true,side:1,course:p.angle,px:p.x,pz:p.z})
}
// Apply one acceleration budget to the whole velocity vector, including turns.
function advance(g,h,dt,x,z,limit=7.6){
 if(!dt)return
 const speed=hypot(h.vx,h.vz),want=hypot(x,z)
 if(want>limit){x*=limit/want;z*=limit/want}
 if(want&&speed<.8){
   const turn=wrap(atan2(x,z)-h.angle)
   if(Math.abs(turn)>dt*8.38+.18){x=0;z=0;face(h,atan2(sin(turn+h.angle),cos(turn+h.angle)),dt)}
 }
 const ax=x-h.vx,az=z-h.vz
 const step=min(1,dt*(ax*h.vx+az*h.vz<0?16:12)/(hypot(ax,az)||1))
 const vx=h.vx+ax*step,vz=h.vz+az*step
 const oldX=h.x,oldZ=h.z
 if(hypot(vx,vz)>1e-7){
   travel(g,h,vx*dt,vz*dt)
   if(h===g.companion&&g.boss?.seen&&g.boss.hp){
     const n=contact(h,grounded(g.boss))
     if(n&&n.gap<2.5){
       const radial=n.x*(h.x-oldX)+n.z*(h.z-oldZ)
       if(radial<0){
         h.x=oldX;h.z=oldZ
         travel(g,h,vx*dt-radial*n.x,vz*dt-radial*n.z)
       }
     }
   }
 }
 h.vx=(h.x-oldX)/dt;h.vz=(h.z-oldZ)/dt
 const actual=hypot(h.vx,h.vz)
 h.walk=Number(actual>.001)
 if(actual>.001&&(!want||x||z||actual>.8))face(h,atan2(h.vx,h.vz),dt)
}
export function approach(g,h,dt,goal,limit){
 const d=dist(h,goal)
 const speed=min(limit,sqrt(26*max(0,d-.05)),d/dt)
 advance(g,h,dt,(goal.x-h.x)*speed/(d||1),(goal.z-h.z)*speed/(d||1))
}
export function patrol(g,h,dt){
 if(h.turning){
   face(h,h.direction<0?PI:0,dt,350)
   if(Math.abs(wrap(h.angle-(h.direction<0?PI:0)))<.001)h.turning=false
   return
 }
 const x=h.homeX-h.x,z=h.homeZ+(h.r??1.92)*h.direction-h.z,d=hypot(x,z)
 const speed=min(1.55,sqrt(2*9*max(0,d-.03)),d/dt)
 advance(g,h,dt,x*speed/(d||1),z*speed/(d||1))
 if(d<.06&&hypot(h.vx,h.vz)<.3){
   h.direction*=-1;h.turning=true;h.vx=h.vz=h.walk=0
 }
}
function offset(g,h,side){
 const {p}=g,b=grounded(g.boss),a=h.course,c=cos(a),s=sin(a)
 let x=p.x+side*1.72*c-.67*s,z=p.z-side*1.72*s-.67*c,clearance=Infinity
 if(b?.seen&&b.hp){
   const n=contact({x,z,data:h.data},b)
   if(n)clearance=n.gap
   if(n&&n.gap<2.5){x+=n.x*(2.5-n.gap);z+=n.z*(2.5-n.gap)}
 }
 return {x,z,clearance}
}
export function follow(g,h,dt){
 const {p}=g,b=grounded(g.boss),won=restored(p)
 if(!dt)return
 const x=p.x-h.px,z=p.z-h.pz,step=hypot(x,z)
 h.px=p.x;h.pz=p.z
 if(step>1e-5)h.course+=wrap(atan2(x,z)-h.course)*(1-Math.exp(-dt/.3))
 let goal=offset(g,h,h.side)
 if(won){
   const site=destination(p)
   goal={x:site.x-2.55,z:site.z+.6}
 }else if(goal.clearance<2.5||g.world.valid&&!g.world.valid(goal.x,goal.z,.37)){
   const other=offset(g,h,-h.side)
   const wall=g.world.valid&&!g.world.valid(goal.x,goal.z,.37)
   if((wall||other.clearance>goal.clearance+.65)&&vacant(g,h,other.x,other.z)){
     h.side*=-1;goal=other
   }
 }
 if(dist(h,p)>35){
   // Behind the camera, in the same connected area as the player.
   const back={x:p.x,z:p.z}
   g.world.move(back,-11*sin(g.yaw),-11*cos(g.yaw))
   if(dist(back,p)>6){
     Object.assign(h,back);placeFree(g,h)
     h.vx=h.vz=0;h.startX=h.x;h.startZ=h.z
   }
 }
 const d=dist(h,goal),gap=dist(h,p),drive=step>1e-5&&!won
 let vx=0,vz=0
 const avoid=b?.seen&&b.hp?contact(h,b):null
 const bx=b?.x-p.x,bz=b?.z-p.z,len=hypot(bx,bz)||1
 const along=((h.x-p.x)*bx+(h.z-p.z)*bz)/len,across=((h.x-p.x)*bz-(h.z-p.z)*bx)/len
 const inFront=b?.seen&&b.hp&&along>0&&along<len&&Math.abs(across)<1.45
 if(drive||won||gap>2.6||avoid&&avoid.gap<2.55||inFront){
   const target=drive?min(7.6,step/dt):0
   const rate=drive?2.8:min(5,sqrt(26/max(.001,d)))
   if(drive||d>.35||hypot(h.vx,h.vz)>.3){
     vx=(goal.x-h.x)*rate+(drive?x/step*target:0)
     vz=(goal.z-h.z)*rate+(drive?z/step*target:0)
   }
   // Keep room on the inside of a bend. Anticipate the closest approach.
   const ax=h.x-p.x,az=h.z-p.z
   const rx=h.vx-x/dt,rz=h.vz-z/dt
   const t=clamp(-(ax*rx+az*rz)/(rx*rx+rz*rz||1),0,.33)
   const u=ax+t*rx,v=az+t*rz,near=hypot(u,v)
   if(drive&&near<1.55){
     const k=28*(1.55-near)/max(.2,near)
     vx+=u*k;vz+=v*k
   }
   // Stay outside the line between a fighter and the target, even as
   // the camera tracks a charge or blink.
   if(inFront){
     const side=Math.sign(across||h.side)*7.6
     vx+=side*bz/len;vz-=side*bx/len
   }
   if(gap>3.6&&(!b||!b.seen)){
     // Catch up along the shortest line before resuming formation.
     vx=-7.6*ax/gap;vz=-7.6*az/gap
   }
   if(avoid&&avoid.gap<3.6){
     const outward=max(0,(3.15-avoid.gap)*5-vx*avoid.x-vz*avoid.z)
     vx+=avoid.x*outward;vz+=avoid.z*outward
   }
 }
 advance(g,h,dt,vx,vz,won?6.4:7.6)
 // A charge or a rotating arm can move faster than the helper can run.
 // Yield to the advancing surface, using the same swept moves and frame
 // limit as a push. Never warp across a wall or past the player.
 if(avoid)for(let i=0;i<4;i++){
   const n=contact(h,b)
   if(!n||n.gap>=2.5)break
   const d=min(21*dt,2.501-n.gap)
   travel(g,h,n.x*d,n.z*d)
 }
 if(!h.walk&&!drive&&gap<=2.6&&!won){
   const look=b?.hp&&b.seen?b:p
   face(h,atan2(look.x-h.x,look.z-h.z),dt)
 }
}
