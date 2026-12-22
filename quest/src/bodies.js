// Local x, forward offset, radius (metres). Boss dimensions include scene scale.
export const shapes={
 king:[[0,.18,1.76],[2.08,.24,1.01],[-2.25,2.44,1.6]],
 golem:[[0,0,1.16],[-1.69,.13,.76],[.98,1.27,1.34]],
 mist:[[0,0,.65]],
 wraith:[[0,0,1.8],[-2.44,0,1.18],[2.44,0,1.18]],
 tyrant:[[0,.17,.98]],
 decay:[[0,0,.86],[.98,-.24,.57],[-2.77,.16,1.23]],
 slime:[[0,0,.64]],bat:[[0,0,.37]],drone:[[0,0,.53]],wolf:[[0,0,.67]],mushroom:[[0,0,.85]],
 hero:[[0,0,.37]],resident:[[0,0,.33]],sage:[[0,0,.42]],smith:[[0,0,.41]],helper:[[0,0,.36]]
}
const {cos,sin,hypot,ceil,abs,min,max,PI}=Math
const wall=o=>o.boss?1.18:o.kind&&o.hp!=null?.42:.37
const light=(g,o)=>o!==g.p&&o.hp==null
const active=o=>!o.clone&&(o.hp==null||o.hp>0)
export function actors(g){
 return [g.p,...(g.foes||[]).filter(active),...(g.locals||[]),...(g.people||[])]
}
export function circles(o,x=o.x,z=o.z,a=o.solidYaw??(o.angle||0)){
 const disks=shapes[o.kind]||shapes[o.data?'helper':'hero']
 const c=cos(a),s=sin(a)
 let scale=o.minion?.75:1
 if(o.kind==='wraith'){
   scale=o.contact??(o.state==='landed'?1:0)
   if(!scale)return []
 }
 // A body in the air, or gone for a moment, touches nobody.
 if(o.air!=null){
   scale*=o.air
   if(!scale)return []
 }
 return disks.map(([u,v,r])=>({x:x+(c*u+s*v)*scale,z:z+(c*v-s*u)*scale,r:r*scale}))
}
// Positive gap means separate. The normal points from b to a.
export function contact(a,b){
 if(abs(a.x-b.x)>10||abs(a.z-b.z)>10)return null
 const left=circles(a),right=circles(b)
 let best=null
 for(const l of left)for(const r of right){
   const x=l.x-r.x,z=l.z-r.z,d=hypot(x,z),gap=d-l.r-r.r
   if(!best||best.gap>gap)best={gap,x:d?x/d:0,z:d?z/d:1}
 }
 return best
}
export function inReach(p,e,range){
 if(hypot(p.x-e.x,p.z-e.z)<range)return true
 return e.boss&&(contact(p,e)?.gap??Infinity)<range-2.21
}
function blocked(g,o,set,skip){
 for(const q of set)if(q!==o&&q!==skip&&abs(q.z-o.z)<6&&abs(q.x-o.x)<6){
   const n=contact(o,q)
   if(n&&n.gap<-.00001)return q
 }
}
export function vacant(g,o,x,z,a=o.angle){
 if(g.world.valid&&!g.world.valid(x,z,wall(o)))return false
 const test={...o,x,z,angle:a,solidYaw:a}
 return !blocked(g,test,actors(g),o)
}
export function placeFree(g,o,reachable=false){
 if(vacant(g,o,o.x,o.z))return true
 for(let i=1;i<=32;i++)for(let j=0;j<i*5;j++){
   const a=j*2*PI/(i*5),x=o.x+.28*i*sin(a),z=o.z+.28*i*cos(a)
   if(!vacant(g,o,x,z))continue
   if(reachable){
     if(o===g.p&&o.duel&&hypot(x,z+66)>12.6)continue
     const test={x:o.x,z:o.z}
     g.world.move(test,x-o.x,z-o.z,wall(o))
     if(hypot(test.x-x,test.z-z)>.0001)continue
   }
   o.x=x;o.z=z;return true
 }
 return false
}
export function dissolve(g){
 for(const c of g.foes||[])if(c.clone&&c.hp&&(contact(g.p,c)?.gap??1)<=.04){
   c.hp=0;c.actor.root.visible=false
   g.fx?.summon?.(c,0xa1fff1)
 }
}
function terrain(g,o,x,z){
 const ox=o.x,oz=o.z
 g.world.move(o,x,z,wall(o))
 if(o===g.p&&o.duel){
   const d=hypot(o.x,o.z+66)
   if(d>12.6)g.world.move(o,-o.x*(1-12.6/d),-(o.z+66)*(1-12.6/d))
 }
 // External pushes, ordinary locomotion and impulses share the frame budget.
 if(o.stepAtTime===g.time&&o.maxStep&&hypot(o.x-o.startX,o.z-o.startZ)>o.maxStep+1e-7){
   o.x=ox;o.z=oz
 }
}
// An overlap present at frame start is different from a new impact. Even
// stationary actors need a separation step. Only non-boss actors yield here.
const extent=Object.fromEntries(Object.entries(shapes).map(([name,parts])=>
 [name,max(...parts.map(([x,z,r])=>hypot(x,z)+r))]))
function depth(o,set){
 let worst=0
 for(const q of set)if(q!==o){
   const n=contact(o,q)
   if(n)worst=max(worst,-n.gap)
 }
 return worst
}
function separate(g,o,set,dt){
 const x=o.x,z=o.z,r=(extent[o.kind]??(o.data?.36:.37))*(o.minion?.75:1)
 // Include the adjacent discs of the same boss. Going directly away from
 // one disc can point into a shield. Choose the best reachable direction
 // against the whole set, with facing as the tie breaker at a centre.
 let obstacles
 let worst=.00001,angle=o.angle||0
 for(const q of set)if(q!==o){
   const range=r+(extent[q.kind]??.37)+6.3*dt
   if(abs(q.x-x)>range||abs(q.z-z)>range)continue
   for(const c of circles(q)){
     const d=hypot(x-c.x,z-c.z),over=r+c.r-d
     if(over< -6.3*dt)continue
     if(over>worst){
       worst=over
       if(d>.000001)angle=Math.atan2(x-c.x,z-c.z)
     }
     if(!obstacles)obstacles=[]
     obstacles.push({x:c.x,z:c.z,r:c.r+r})
   }
 }
 if(worst<=.00001)return
 o.maxStep=7.2*dt
 const limit=6.3*dt,step=min(worst+.0001,limit)
 let best=worst,bx=x,bz=z
 for(let j=0;j<48;j++){
   const a=angle+ceil(j/2)*(j%2?1:-1)*PI/24
   o.x=x;o.z=z
   const stride=j?limit:step
   terrain(g,o,stride*sin(a),stride*cos(a))
   let remaining=0
   for(const c of obstacles)remaining=max(remaining,c.r-hypot(o.x-c.x,o.z-c.z))
   if(remaining<best-1e-8){
     best=remaining;bx=o.x;bz=o.z
     if(best<=max(0,worst-step)+1e-7)break
   }
 }
 o.x=bx;o.z=bz
 const moved=hypot(bx-x,bz-z)
 if(!moved){
   // All local exits blocked by bodies or walls. Relocate only in this case.
   if(placeFree(g,o,true)){o.startX=o.x;o.startZ=o.z}
   return
 }
 o.escape={x:(bx-x)/moved,z:(bz-z)/moved,dt}
}
// Keep the useful part of the drive. Limit the sum of the automatic move
// and player/AI input, without ever undoing the automatic move.
function steerOut(g,o,dx,dz,mode){
 const {x,z,dt}=o.escape
 if(mode==='roll')o.maxStep=11*dt
 const inward=min(0,dx*x+dz*z)
 dx-=inward*x;dz-=inward*z
 const length=hypot(dx,dz)
 if(length<1e-9)return false
 const ax=o.x-o.startX,az=o.z-o.startZ
 const dot=(ax*dx+az*dz)/length
 const room=Math.sqrt(max(0,dot*dot+o.maxStep**2-ax*ax-az*az))-dot
 if(room<1e-8)return false
 const set=actors(g),scale=min(1,room/length),count=ceil(length*scale/.065)
 for(let i=0;i<count;i++){
   const ox=o.x,oz=o.z,before=depth(o,set)
   terrain(g,o,dx*scale/count,dz*scale/count)
   if(depth(o,set)>before+1e-8){o.x=ox;o.z=oz;return false}
   if(o===g.p)dissolve(g)
 }
 return true
}
export function beginMotion(g,dt){
 const set=actors(g)
 for(const o of set){
   o.startX=o.x;o.startZ=o.z;o.stepAtTime=g.time;o.maxStep=21*dt
   o.escape=null
 }
 // Let bystanders step aside before asking the hero to move.
 if(dt>0)for(let i=set.length-1;i>=0;i--){
   const o=set[i]
   if(!o.boss)separate(g,o,set,dt)
 }
}
// Move a chain of lighter bodies. A wall or a closed loop returns the unused
// displacement to the mover. Never push the same body twice down a chain.
function displace(g,o,dx,dz,set,chain){
 const x=o.x,z=o.z
 terrain(g,o,dx,dz)
 chain.push(o)
 for(let i=0;i<4;i++){
   const b=blocked(g,o,set,chain.at(-2))
   if(!b)break
   const n=contact(o,b)
   if(b.boss){
     terrain(g,o,n.x*(.0001-n.gap),n.z*(.0001-n.gap))
     continue
   }
   if(!chain.includes(b)&&b!==g.p&&chain.length<6){
     displace(g,b,dx,dz,set,chain)
     if(contact(o,b).gap>=-.00001)continue
   }
   o.x=x;o.z=z;break
 }
 chain.pop()
 if(blocked(g,o,set,chain.at(-1))){o.x=x;o.z=z}
}
function solve(g,o,set,mode,dx,dz){
 const player=o===g.p
 for(let i=0;i<7;i++){
   const b=blocked(g,o,set)
   if(!b)return true
   if(o.boss&&b.escape&&b.stepAtTime===g.time)return false
   let n=contact(o,b)
   const human=light(g,b),push=mode!=='kick'&&(o.boss||player||!light(g,o)&&human)
   if(push&&!b.boss&&(o.boss||b!==g.p)){
     const amount=-n.gap+.00015
     const share=o.boss||human?1:.48
     // Step to the side of an approaching traveller instead of being dragged.
     const side=human?Math.sign(dz*n.x-dx*n.z||1)*.84:0
     if(player&&mode!=='kick'&&!human&&g.world.valid&&!g.world.valid(o.x,o.z,1.3)){
       displace(g,b,dx*1.08,dz*1.08,set,[o])
       // A line of minions may end at a corner. Let the front one
       // sidestep toward free ground instead of pinning the whole line.
       if(contact(o,b).gap<-.001){
         for(const side of [-1,1]){
           if(!g.world.valid(b.x+side*dz*5,b.z-side*dx*5,wall(b)))continue
           displace(g,b,dx*.6+side*dz,dz*.6-side*dx,set,[o])
           break
         }
       }
     }else displace(g,b,amount*(-n.x*share+side*n.z),amount*(-n.z*share-side*n.x),set,[o])
     n=contact(o,b)
     if(n.gap>=-.00001)continue
   }
   if(mode==='kick'||o.boss)return false
   const pad=mode==='roll'&&b.boss?.008:.00005
   terrain(g,o,n.x*(pad-n.gap),n.z*(pad-n.gap))
   if(mode==='roll'&&!o.bump&&!human&&(b.boss||!g.world.valid||g.world.valid(o.x,o.z,1.3))&&-(dx*n.x+dz*n.z)>=hypot(dx,dz)*cos(PI/12)){
     o.bump={x:n.x,z:n.z,left:.105,pose:o.roll}
     const point={x:o.x-.37*n.x,z:o.z-.37*n.z,angle:o.angle,y:.48}
     g.fx?.rollDust?.(point);g.fx?.spark?.(point,0xffdc89,false)
     g.sound?.play('step',.21,.78,o)
   }
 }
 return !blocked(g,o,set)
}
export function travel(g,o,dx,dz,mode='walk'){
 if(o.escape&&o.stepAtTime===g.time)return steerOut(g,o,dx,dz,mode)
 const count=max(1,ceil(hypot(dx,dz)/.065)),set=actors(g)
 dx/=count;dz/=count
 for(let j=0;j<count;j++){
   const {x,z}=o
   terrain(g,o,dx,dz)
   if(mode==='kick'&&hypot(o.x-x-dx,o.z-z-dz)>.00001){o.x=x;o.z=z;return false}
   // Give bystanders a little lead time to sidestep. In a tight space
   // the ordinary contact solver still uses the actual body radius.
   if(o===g.p&&mode!=='kick')for(const q of set){
     if(!light(g,q)||abs(q.x-o.x)>1||abs(q.z-o.z)>1)continue
     const n=contact(o,q)
     if(n.gap>=.08||dx*n.x+dz*n.z>=0)continue
     const side=Math.sign(dz*n.x-dx*n.z||1)*.84,step=.0801-n.gap
     displace(g,q,step*(-n.x+side*n.z),step*(-n.z-side*n.x),set,[o])
   }
   if(!solve(g,o,set,mode,dx,dz)){
     o.x=x;o.z=z
     return false
   }
   if(o===g.p){
     dissolve(g)
     if(mode==='roll'&&o.bump)break
   }
 }
 return true
}
// Bounded changes of pose keep the outer edge of a turning shield or a
// descending wing from crossing a character between two samples.
export function orient(g,b,from,dt){
 const delta=b.angle-from
 const limit=dt*4.2,turn=max(-limit,min(limit,Math.atan2(sin(delta),cos(delta))))
 const landing=b.kind==='wraith'
 const start=b.contact||0
 const next=landing?max(0,min(1,start+(b.state==='landed'?1:-1)*dt*3.8)):0
 const steps=max(1,ceil((abs(turn)+abs(next-start))/.015)),set=actors(g)
 b.solidYaw=undefined
 b.angle=from
 // Clear the point below the body before its first solid cross section.
 // At the exact centre there is no unique normal, so use the facing axis.
 if(landing&&!start&&next){
   for(const q of set)if(q!==b){
     const x=q.x-b.x,z=q.z-b.z,d=hypot(x,z)
     if(d>1.3)continue
     const r=circles(q)[0]?.r||0
     if(d>=r)continue
     const push=min(13*dt,r-d+.001)
     travel(g,q,push*(d?x/d:sin(from)),push*(d?z/d:cos(from)))
     if(hypot(q.x-b.x,q.z-b.z)<r)return
   }
 }
 for(let i=0;i<steps;i++){
   const a=b.angle,h=b.contact
   b.angle+=turn/steps
   if(landing)b.contact=start+(next-start)*(i+1)/steps
   if(!solve(g,b,set,'turn',0,0)){b.angle=a;b.contact=h;break}
 }
}
// A boss that comes down grows solid again in small steps, so that whoever
// stands below is moved aside instead of ending up inside.
export function settle(g,b,dt){
 if(b.air==null||b.hover)return
 const next=min(1,b.air+dt*4.4),start=b.air,steps=max(1,ceil((next-start)/.015)),set=actors(g)
 b.solidYaw=undefined
 if(!start)for(const q of set)if(q!==b){
   const x=q.x-b.x,z=q.z-b.z,d=hypot(x,z)
   if(d>1.3)continue
   const r=circles(q)[0]?.r||0
   if(d>=r)continue
   const push=min(13*dt,r-d+.001)
   travel(g,q,push*(d?x/d:sin(b.angle)),push*(d?z/d:cos(b.angle)))
   if(hypot(q.x-b.x,q.z-b.z)<r)return
 }
 for(let i=0;i<steps;i++){
   const old=b.air
   b.air=start+(next-start)*(i+1)/steps
   if(!solve(g,b,set,'turn',0,0)){b.air=old;break}
 }
 if(b.air>=1-1e-9)b.air=null
}
// Forget a special attack, wherever it was interrupted.
export function calm(b){
 b.act=b.form=null;b.hover=b.gone=b.disarmed=false
}
export const gravity=8*.73/.415**2
export const arc=(time,duration)=>.5*gravity*max(0,time*(duration-time))
export function impulse(o,angle,distance){
 if(distance)(o.kicks??=[]).push({x:distance*sin(angle),z:distance*cos(angle),left:.2})
}
export function friction(g,o,dt){
 if(!o.kicks?.length)return
 let dx=0,dz=0
 for(const k of o.kicks){
   const end=max(0,k.left-dt),portion=(k.left**2-end**2)/.04
   dx+=k.x*portion;dz+=k.z*portion;k.left=end
 }
 o.kicks=travel(g,o,dx,dz,'kick')?o.kicks.filter(k=>k.left>1e-8):[]
}
