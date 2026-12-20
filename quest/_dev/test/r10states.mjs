// Extra coverage for turning, interrupted draws and changes of scene.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
globalThis.location=new URL(import.meta.url)
const sheet=JSON.parse(readFileSync(new URL('../assets/art/cast/hero.json',import.meta.url)))
const {skeleton}=await import('../src/skeleton.js'),{point}=await import('../src/motion.js')
const solve=()=>skeleton('hero',sheet.views,2.15)
const runs=[]
for(let tier=0;tier<5;tier++){
 let lo=Infinity,hi=-Infinity,side=0,vertical=Infinity,fwd=Infinity,clamp=0,gaps=0,n=0
 for(const hz of [30,60,120]){
   const p={sword:tier,zone:0,x:0,z:35,angle:Math.PI},pose=solve(),dt=1/hz
   for(let i=0;i<7*hz;i++){
     const t=i/hz
     p.guard=t>=.5
     const speed=t<1?0:5.6
     if(speed){
       p.angle=Math.PI+Math.sin(t*3.1)*1.52
       p.x+=dt*speed*Math.sin(p.angle);p.z+=dt*speed*Math.cos(p.angle)
     }
     const {blade,J,g}=pose(p,t,1)
     const d=point(tier).applyQuaternion(blade.rotation),tip=d.clone().add(blade.grip)
     if(Math.min(blade.grip.distanceTo(J.wristR),blade.grip.distanceTo(blade.sheath.grip))>1e-6)gaps++
     if(!speed)continue
     assert.equal(blade.draw,1)
     n++
     const angle=180/Math.PI*Math.asin(d.normalize().y)
     lo=Math.min(lo,angle);hi=Math.max(hi,angle)
     vertical=Math.min(vertical,tip.y-J.pelvis.y)
     fwd=Math.min(fwd,tip.z-J.chest.z)
     side=Math.max(side,Math.abs(tip.x))
     if(angle<20||angle>45||tip.y<=J.pelvis.y||tip.z<=J.chest.z||Math.abs(tip.x)>.45)clamp++
   }
 }
 runs.push({tier,n,lo,hi,side,vertical,fwd,clamp,gaps})
}
for(const sample of runs){
  assert.equal(sample.n,1260)
  assert.equal(sample.clamp,0)
  assert.equal(sample.gaps,0)
}
console.table(runs)
let frames=0
for(let tier=0;tier<5;tier++)for(const hz of [30,60,120]){
  const pose=solve(),p={sword:tier,zone:0,x:0,z:35,angle:Math.PI}
  let i=0
  function play(seconds,props){
    Object.assign(p,props)
    let d
    for(let j=0;j<Math.round(seconds*hz);j++){
      const {blade,J}=pose(p,i++/hz,1)
      d=blade.draw
      const grip=blade.grip
      assert.ok(Math.min(grip.distanceTo(J.wristR),grip.distanceTo(blade.sheath.grip))<1e-6)
      if(!d)assert.ok(blade.rotation.angleTo(blade.sheath.rotation)<1e-6)
      frames++
    }
    return d
  }
  assert.equal(play(.2,{guard:false}),0)
  const moving=play(.14,{guard:true})
  assert.ok(moving>0 && moving<1)
  assert.equal(play(.2,{roll:.4}),moving)
  assert.equal(play(.2,{roll:0}),1)
  const puttingAway=play(1.7,{guard:false})
  assert.ok(puttingAway>0 && puttingAway<1)
  assert.equal(play(.25,{guard:true}),1)
  assert.equal(play(.1,{talking:true}),0)
  assert.equal(play(.3,{talking:false}),1)
  assert.equal(play(.1,{zone:-1}),0)
  assert.equal(play(.2,{zone:1,guard:false}),0)
}
console.log('Interruptions and transitions',frames,'frames PASS')
