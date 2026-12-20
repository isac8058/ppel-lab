// Run from the game directory. Isolate initial penetration from attacks and
// animation, but use the actual frame boundary, world, controls and sweeps.
import {writeFileSync,existsSync} from 'node:fs'
import assert from 'node:assert/strict'
globalThis.location=new URL(import.meta.url)
const {buildWorld}=await import('../src/world.js')
const {sandbox}=await import('./r9.js')
const {stepPlayer}=await import('../src/player.js')
const {roll}=await import('../src/combat.js')
const {beginMotion,circles,contact,travel,actors}=await import('../src/bodies.js')
const {sin,cos,hypot,max,min,PI}=Math
const world=buildWorld(false,0)
world.sync({zone:0,books:[0],defeated:[0,1,2,3,4]});world.activate()
const bosses=['king','golem','mist','wraith','tyrant','decay']
const monsters=['slime','bat','mushroom','drone','wolf']
const roles=['hero','helper',...monsters,'resident','sage','smith']
const inputs=['idle','out','in','side','roll']
const depths=[.05,.2,.5,1,'center']
const before=process.argv.includes('before'),stress=process.argv.includes('stress')
const path='test/r9b_'+(stress?'stress_cases':before?'before':'after')+'.json'
if(before&&existsSync(path))throw Error('Keep the original baseline')
const cases=[]
const clean=x=>+x.toFixed(8)
function trial(kind,index,role,depth,input,fps=60,theta=null){
 const g=sandbox({world},kind),b=g.target,dt=1/fps
 b.angle=theta==null?0:.419
 const o=role==='hero'?g.p:{kind:role,angle:0}
 if(o!==g.p){
   g.p.x=9;g.p.z=-66
   if(monsters.includes(role)){
     Object.assign(o,{hp:1,minion:true});g.foes.unshift(o)
   }else if(role==='helper'){o.data={};g.companion=o;g.locals.push(o)}
   else g.people=[o]
 }
 const part=circles(b)[index],r=circles(o,0,0)[0].r+part.r
 const d=depth==='center'?0:max(0,r-depth)
 // Sample the exposed side of each disc for the named depths. Also exercise
 // shared interiors with unscreened directions in the stress test.
 const normal=index?Math.atan2(part.x-b.x,part.z-b.z):0
 let a=normal
 for(let j=0;j<72;j++){
   a=theta??(normal+(j%2?1:-1)*Math.ceil(j/2)*PI/36)
   o.x=part.x+d*sin(a);o.z=part.z+d*cos(a)
   if(!d||theta!=null||-contact(o,b).gap<=depth+1e-6)break
 }
 const initial=-contact(o,b).gap,origin=[o.x,o.z]
 if(theta==null)assert(Math.abs(initial-(r-d))<1e-5)
 const dir=a+(input==='in'?PI:input==='side'?PI/2:0)
 g.yaw=a+PI;g.input.y=0
 if(input!=='idle')g.input.keys.add(input==='in'?'KeyW':input==='side'?'KeyD':'KeyS')
 if(input==='roll'&&o===g.p)roll(g)
 let peak=0,rollPeak=0,clear=null,again=0,still=0,worse=0,prev=initial,first=0,side=0
 for(let i=1;i<=fps;i++){
   const x=o.x,z=o.z,dodge=input==='roll'&&i<=Math.round(.45*fps)
   g.time=i/fps
   if(i>fps*.8)g.input.keys.clear()
   beginMotion(g,dt)
   if(o===g.p)stepPlayer(g,dt)
   else if(input!=='idle'&&i<=fps*.8){
     // Apply the same five prescribed drives to each non-player body.
     const step=dt*(dodge?11:5.6)
     travel(g,o,step*sin(dir),step*cos(dir),dodge?'roll':'walk')
   }
   const move=hypot(o.x-x,o.z-z),value=max(0,-(contact(o,b)?.gap??1))
   if(i===1){first=move;side=(o.x-x)*cos(a)-(o.z-z)*sin(a)}
   if(prev>1e-5){
     if(dodge)rollPeak=max(rollPeak,move)
     else peak=max(peak,move)
     if(move<1e-7)still++
     if(value>prev+1e-6)worse++
   }
   if(value<=.03+1e-8)clear??=i*dt
   else if(clear!==null)again++
   prev=value
 }
 const rec={kind,index,role,depth,input,fps,a:clean(a),initial:clean(initial),clear:clear&&clean(clear),peak:clean(peak),rollPeak:clean(rollPeak),
   still,worse,again,end:clean(prev),first:clean(first),side:clean(side),moved:clean(hypot(o.x-origin[0],o.z-origin[1]))}
 cases.push(rec)
}
for(const kind of bosses)for(const i of circles(sandbox({world},kind).target).keys()){
 if(!stress){
   for(const role of roles)for(const depth of depths)for(const key of inputs)trial(kind,i,role,depth,key)
 }else{
   for(const role of ['hero','mushroom'])for(const fps of [60,20])for(const d of [.05,.5,1,'center'])
     for(let j=0;j<12;j++)for(const key of inputs)trial(kind,i,role,d,key,fps,j*PI/6)
 }
}
const bad=cases.filter(c=>c.clear===null||c.clear>.500001||c.peak*c.fps>7.20001||c.rollPeak*c.fps>11.00001||c.again||c.end>.0001||c.still)
const summary={total:cases.length,failed:bad.length,late:cases.filter(c=>c.clear===null||c.clear>.500001).length,
  noMovement:cases.filter(c=>!c.moved&&c.end>.03).length,reentered:cases.filter(c=>c.again).length,
  deeper:cases.filter(c=>c.worse).length,slowest:cases.reduce((a,c)=>max(a,c.clear||0),0)}
console.log(summary)
console.log('hero',cases.filter(c=>c.role==='hero').length,'failed',bad.filter(c=>c.role==='hero').length)
if(bad.length)console.log(bad.slice(0,2))
writeFileSync(path,JSON.stringify({summary,cases}))
if(!before)assert.equal(bad.length,0)
