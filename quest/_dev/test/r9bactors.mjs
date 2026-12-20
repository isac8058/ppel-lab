import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
globalThis.location=new URL(import.meta.url)
const {sandbox}=await import('./r9.js')
const {buildWorld}=await import('../src/world.js')
const {movement,overlaps,rectangle}=await import('../src/boundaries.js')
const {beginMotion,contact,circles}=await import('../src/bodies.js')
const {accompany}=await import('../src/companions.js')
const {updateEnemies}=await import('../src/enemies.js')
const {patrol,resetWalk}=await import('../src/locomotion.js')
const world=buildWorld(false,0)
world.sync({zone:0,books:[0],defeated:[0,1,2,3,4]});world.activate()
const dt=1/60,log={ai:[],pairs:[],corner:null}
const roles=['hero','helper','resident','sage','smith','slime','bat','mushroom','drone','wolf']
const bosses=['king','golem','mist','wraith','tyrant','decay']
const actor=()=>({root:{},pose(){}})
function add(g,role){
 if(role==='hero')return g.p
 const q={kind:role,angle:0,actor:actor()}
 if(role==='helper'){
   Object.assign(q,{data:{},swing:0,cast:0,wait:20})
   g.locals.push(q);g.companion=q
 }else if(roles.indexOf(role)>=5){
   Object.assign(q,{state:'idle',hp:10,timer:5,wind:0,swing:0,minion:true})
   g.foes.unshift(q)
 }else (g.people??=[]).push(q)
 return q
}
function record(g,a,b,drive){
 let clear=null,peak=0,again=0
 for(let i=1;i<=60;i++){
   const prev=contact(a,b)?.gap??1,x=a.x,z=a.z
   g.time=i*dt
   beginMotion(g,dt)
   drive?.()
   const gap=contact(a,b)?.gap??1
   if(prev<-.00001)peak=Math.max(peak,Math.hypot(a.x-x,a.z-z))
   if(gap>=-.03)clear??=g.time
   else if(clear)again++
 }
 return {clear,peak,again}
}
// Drive each actor using its own AI while the boss is holding a pose.
for(const kind of bosses)for(const role of roles.slice(1)){
 const n=circles(sandbox({world},kind).boss).length
 for(let index=0;index<n;index++)for(const d of [0,.05,.2,.5,1]){
   const g=sandbox({world},kind),b=g.boss,c=circles(b)[index]
   Object.assign(g.p,{stage:7,x:9,z:-66})
   Object.assign(b,{seen:true,actor:actor(),home:{x:0,z:-66},state:kind==='wraith'?'landed':'stuck',
     contact:1,timer:10,wind:0,swing:0,walk:0})
   const q=add(g,role)
   q.x=c.x;q.z=c.z+(d?Math.max(0,c.r+circles(q)[0].r-d):0)
   q.home={x:q.x,z:q.z};q.homeX=q.x;q.homeZ=q.z;q.direction=1
   if(!q.hp)resetWalk(q,g.p)
   const s=record(g,q,b,()=>{
     if(role==='resident')patrol(g,q,dt)
     updateEnemies(g,dt)
     if(g.companion)accompany(g,dt)
   })
   log.ai.push({kind,role,index,d,...s})
 }
}
for(let i=0;i<roles.length;i++)for(let j=Math.max(i,1);j<roles.length;j++){
 const g=sandbox({world},'slime')
 g.foes=[];g.p.x=9
 const a=add(g,roles[i]),b=add(g,roles[j])
 a.x=b.x=0;a.z=b.z=-66
 log.pairs.push({a:roles[i],b:roles[j],...record(g,a,b)})
}
// Both free axes point toward a fixed boss. The only exit requires relocation.
{
 const blocks=[]
 rectangle(blocks,-1,0,2,25);rectangle(blocks,0,-1,25,2)
 const corner=movement((x,z,r,test)=>blocks.some(test),()=>0)
 const g=sandbox({world:corner},'king'),p=g.p,b=g.boss
 p.x=p.z=.37;b.x=b.z=1.45
 const start=contact(p,b).gap
 beginMotion(g,dt)
 log.corner={start,end:contact(p,b).gap,x:p.x,z:p.z,valid:corner.valid(p.x,p.z,.37)}
 assert(start<-.3&&log.corner.end>=0&&log.corner.valid&&p.x>=.37&&p.z>=.37)
}
writeFileSync('test/r9b_actors.json',JSON.stringify(log))
console.log('corner',log.corner)
for(const [key,list] of [['ai',log.ai],['pairs',log.pairs]]){
 const failed=list.filter(q=>q.again||!q.clear||q.clear>.5||q.peak>.120001)
 console.log(key,list.length,'slowest',Math.max(...list.map(q=>q.clear)),'max',Math.max(...list.map(q=>q.peak)),failed.length,failed.slice(0,2))
 assert(!failed.length)
}
console.log('PASS')
