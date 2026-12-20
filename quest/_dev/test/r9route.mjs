globalThis.location=new URL(import.meta.url)
const {buildWorld}=await import('../src/world.js')
const {resetWalk}=await import('../src/locomotion.js')
const {player}=await import('../src/player.js')
const {route}=await import('./r9.js')
const p=player({cleared:0,zone:0,books:[0],defeated:[0,1,2,3,4],x:-2.3,z:-33,angle:Math.PI-.32})
const world=buildWorld(false,0)
world.sync(p);world.activate()
const h={x:-3.9,z:-32.2,angle:p.angle,data:{},actor:{pose(h){this.gait={heading:h.angle,feet:[]}}},swing:0,cast:0,wait:0}
resetWalk(h,p)
const frames=route({p,world,companion:h,locals:[h],input:{keys:new Set()},foes:[],sound:{play(){}},hazards:[]})
for(const [a,b] of [[0,5],[5,8],[8,13],[13,20.5],[20.5,23],[23,25]]){
 let gap=[99],max=[0],acc=0,err=0
 for(const s of frames)if(s.t>=a&&s.t<=b){
   const d=Math.hypot(s.h[0]-s.p[0],s.h[1]-s.p[1])
   if(d<gap[0])gap=[d,s.t]
   if(d>max[0])max=[d,s.t]
   acc=Math.max(acc,s.acc)
   if(s.speed>.8)err=Math.max(err,s.error)
 }
 console.log(a,...gap,...max,acc,err)
}
