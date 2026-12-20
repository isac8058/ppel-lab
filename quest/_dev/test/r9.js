import {stepPlayer,player} from '../src/player.js'
import {accompany} from '../src/companions.js'
import {roll} from '../src/combat.js'
import {height} from '../src/world.js'
import {wrap} from '../src/motion.js'
const {sin,cos,PI,hypot,atan2}=Math
const kinds=['king','golem','mist','wraith','tyrant','decay','slime','bat','mushroom','drone','wolf','resident']
const round=n=>+n.toFixed(7)
const xy=o=>[round(o.x),round(o.z)]
const angle=PI-.32
export async function land(g){
 Object.assign(g.p,{cleared:0,zone:0,books:[0],defeated:[0,1,2,3,4],x:-2.3,z:-33,angle})
 await g.enter(0,true)
 g.mode='review'
 g.boss.actor.root.visible=false
 g.foes=[];g.boss=null;g.time=0;g.yaw=PI;g.input.reset()
 Object.assign(g.companion,{x:-3.9,z:-32.2,angle})
}
export function sample(h){
 const a=h.actor,f=a.gait,b=f.heading
 const feet=f.feet.map(({sole:s,support})=>{
   const x=h.x+s.x*cos(b)+s.z*sin(b),z=h.z+s.z*cos(b)-s.x*sin(b)
   return [round(x),round(z),round(s.y+height(h.x,h.z)-height(x,z)),support]
 })
 return {h:xy(h),heading:round(b),angle:round(h.angle),feet}
}
export function steer(g,a,v=1){
 g.input.x=sin(g.yaw-a)*v;g.input.y=cos(g.yaw-a)*v
}
export function route(g,draw,begin){
 const {p,companion:h}=g,dt=1/60,log=[]
 let vx=0,vz=0
 for(let i=0;i<=1470;i++){
   const t=i/60,old={x:h.x,z:h.z}
   const a=t<=5?angle:t<=10?angle+PI/2:t<=13?angle-PI/2:t<=17?angle-PI/2+2*PI*(t-13)/4:angle+PI/2
   g.yaw=PI+2*PI*Math.min(1,Math.max(0,(t-17.5)/3))
   const moving=t<=8||t>10&&t<=17||t>21.65&&t<=23.65
   const dodge=i===1231||i===1273
   steer(g,a,Number(moving||dodge))
   if(dodge)roll(g)
   if(i){g.time=t;begin?.(g,dt);stepPlayer(g,dt);accompany(g,dt)}
   h.actor.pose(h,t)
   const frame=sample(h),x=(h.x-old.x)*60,z=(h.z-old.z)*60,s=hypot(x,z)
   log.push({...frame,t:round(t),p:xy(p),v:[round(x),round(z)],speed:round(s),acc:round(hypot(x-vx,z-vz)*60),
     error:s>.0001?round(Math.abs(wrap(frame.heading-atan2(x,z)))*180/PI):0})
   vx=x;vz=z
   draw?.(i,frame)
 }
 return log
}
export function sandbox(g,kind){
 const p=player({zone:0,books:[0],x:0,z:-62}),dummy=()=>{}
 const target={kind,x:0,z:-66,angle:0,hp:100,boss:kinds.indexOf(kind)<6,state:kind==='wraith'?'landed':'idle'}
 const human=kind==='resident'
 if(human)delete target.hp
 return {p,time:0,target,world:g.world,input:{keys:new Set(),x:0,y:1},fx:{},sound:{play:dummy},
   hazards:[],foes:human?[]:[target],locals:human?[target]:[],boss:target.boss?target:null}
}
function paths(g,variant=false,begin=null){
 const out=[]
 const roster=variant?['sage','smith','helper','resident',...kinds.slice(6,11)]:kinds
 for(const kind of roster)for(const fps of [60,20])for(const dodge of [false,true])
 for(const tilt of [0,.43])for(let k=0;k<8;k++){
   const sim=sandbox(g,kind),{p,target:b}=sim
   if(variant){
     b.boss=false;sim.boss=null
     if(kinds.slice(6,11).includes(kind))b.minion=true
     else{delete b.hp;sim.foes=[];sim.locals=[b]}
   }
   const u=k*PI/4,r=kind==='king'&&k===7?5.3:kind==='king'?3.68:kind==='golem'?3.45:kind==='decay'?4.65:kind==='wraith'?4.18:2.55
   p.x=sin(u)*r;p.z=-66+cos(u)*r
   sim.yaw=p.angle=u+PI+tilt
   if(dodge)roll(sim)
   const points=[[...xy(p),...xy(b)]]
   for(let j=0;j<fps*(dodge?.45:1.35);j++){
     sim.time+=1/fps;begin?.(sim,1/fps);stepPlayer(sim,1/fps)
     points.push([...xy(p),...xy(b)])
   }
   out.push({kind,fps,dodge,k,tilt,points})
 }
 return out
}
export async function run(g,mode){
 await land(g)
 const begin=mode==='after'?(await import('../src/bodies.js')).beginMotion:null
 const result={route:route(g,null,begin),paths:paths(g,false,begin)}
 if(begin)result.variants=paths(g,true,begin)
 if(mode==='after')Object.assign(result,await (await import('./r9checks.js')).checks(g,result))
 return result
}
