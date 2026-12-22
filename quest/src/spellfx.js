import * as T from 'three'
import {height} from './world.js'
import {mark,crystal} from './marks.js'
import {kind} from './particles.js'
import {radius} from './special.js'

// The five spellbooks as events in the scene. Each one follows its paper.
// 0 oxide captures oxygen, 1 copper oxide filaments rewind a memory,
// 2 a graphene lattice reveals, 3 perovskite carries light, 4 a charged storm.
export const hues=[[0xff7437,0xffd0a0],[0x4aa8ff,0xffb468],[0x55ffd1,0xe8fff6],[0xffa721,0xfff0b0],[0xff7bba,0xffe4f2]]
const {sin,cos,PI,sqrt,random}=Math
const pulse=(t,a,b)=>T.MathUtils.smoothstep(t,a,b)
const pop=t=>t<=0?0:t>=1?1:1+2.7*(t-1)**3+1.7*(t-1)**2
export function spellbook(scene,{anim,decal,pillar,dome,bolt,dust,light,ripple},g){
 const pose=new T.Object3D(),root=new T.Group();root.name='Spells';scene.add(root)
 function solids(geo,mat,count){
   const m=new T.InstancedMesh(geo,mat,count)
   m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.frustumCulled=false;m.visible=false;root.add(m)
   return m
 }
 const spire=new T.CylinderGeometry(.0,.5,.34,6).translate(0,.83,0)
 const shaft=new T.CylinderGeometry(.5,.62,.68,6).translate(0,.32,0)
 function join(a,b){
   const p=[...a.toNonIndexed().attributes.position.array,...b.toNonIndexed().attributes.position.array]
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));return geo
 }
 const oxide=solids(join(shaft,spire),crystal(0x2c0c22,0xff5a2c,1.2),40)
 const copper=solids(new T.BoxGeometry(1,1,1).translate(0,.5,0),crystal(0xa8481c,0xffa050,1.05),26)
 const perovskite=solids(new T.OctahedronGeometry(.62).translate(0,.62,0),crystal(0xc4560c,0xffc850,1.1),mobileCount(150,84))
 const rings=[2.1,2.75,3.4].map((r,i)=>{
   const m=new T.Mesh(new T.TorusGeometry(r,.035+.012*i,5,72),new T.MeshBasicMaterial({color:new T.Color(i%2?0xffa65c:0x4aa8ff).multiplyScalar(2.8),transparent:true,depthWrite:false,fog:false}))
   m.visible=false;root.add(m);return m
 })
 function mobileCount(a,b){return g?.mobile?b:a}
 function borrow(items,time,fn){
   for(const m of items)m.visible=true
   const token=new T.Object3D()
   token.userData.borrowed=true
   anim(token,time,fn,()=>{for(const m of items)m.visible=false})
 }
 // Emission is counted by time so it does not depend on the frame rate.
 function stream(time,rate,fn){
   let made=0
   const token=new T.Object3D();token.userData.borrowed=true
   const total=dust.many(rate*time)
   anim(token,time,u=>{for(const goal=total*u;made<goal;made++)fn(made,u)})
 }
 const ground=(x,z)=>height(x,z)
 function open(o,i,level,r){
   // Pale blossom already fills the last land, so its circle stays dimmer.
   const [a,b]=hues[i],soft=i===4?.6:1
   decal(o,3.6+level*.7,mark.seal,b,a,1.5,{power:1.05*soft,lift:.1})
   decal(o,r,mark.shock,a,a,.9,{power:.85*soft})
   pillar(o,a,a,1+level*.2,9+level*2,.9,.5*soft)
   light(o,a,(22+8*level)*soft,.9,3)
   ripple(o,1.3,.026+.006*level,1.35,.7)
   for(let j=0,n=dust.many(26+level*8);j<n;j++){
     const w=j*2.4,s=5+random()*7
     dust.put(o.x,ground(o.x,o.z)+.5,o.z,sin(w)*s,1.5+random()*5,cos(w)*s,.5+random()*.45,.07,j%3?a:b,kind.streak,{power:3,drag:3.4,gravity:4})
   }
 }
 const books=[
  // Manganese oxide spires rise and pull red oxygen out of the air.
  (o,level,r)=>{
    const n=24+Math.min(16,level*5),spots=Array.from({length:n},(_,j)=>{
      const k=sqrt((j+.8)/n),a=j*2.4,d=2+k*(r*.74-2)
      return {x:o.x+sin(a)*d,z:o.z+cos(a)*d,k,h:(1.1+random()*1.7)*(1.1-.3*k),w:.36+random()*.36,tilt:.16+random()*.2,a}
    })
    oxide.count=n
    borrow([oxide],1.7,u=>{
      spots.forEach((s,j)=>{
        const up=pop((u-s.k*.2)/.16)*(1-pulse(u,.76+.1*s.k,.92+.08*s.k))
        pose.position.set(s.x,ground(s.x,s.z)-.12,s.z);pose.rotation.set(cos(s.a)*s.tilt,s.a,-sin(s.a)*s.tilt)
        pose.scale.set(s.w*up,s.h*up,s.w*up);pose.updateMatrix();oxide.setMatrixAt(j,pose.matrix)
      })
      oxide.instanceMatrix.needsUpdate=true
    })
    spots.forEach((s,j)=>{if(j%4===0)decal(s,1.5,mark.crack,0xff6a2c,0x5a1420,1.1,{delay:s.k*.26})})
    decal(o,r*.85,mark.swirl,0xff3a1c,0xff9a5a,1.5,{power:.42})
    stream(1.05,150,()=>{
      const s=spots[Math.floor(random()*n)],a=random()*7,d=3+random()*3,y=1+random()*3,t=.55+random()*.3
      dust.put(s.x+sin(a)*d,ground(s.x,s.z)+y,s.z+cos(a)*d,-sin(a)*d/t,(1-y)/t,-cos(a)*d/t,t,.1+random()*.13,random()<.7?0xff3a48:0xffd8c8,random()<.6?kind.bubble:kind.glow,{power:1.7})
    })
  },
  // Copper cubes run backwards along glowing filaments under a clock face.
  (o,level,r)=>{
    const n=20+level*2,y=ground(o.x,o.z),at=[]
    decal(o,4.7+level*.8,mark.dial,0x3aa0ff,0xffa85a,1.6,{power:1.25,lift:.13})
    copper.count=n
    let next=0
    borrow([copper,...rings],1.65,u=>{
      const back=1-u,show=pop(u/.16)*(1-pulse(u,.8,1))
      for(let j=0;j<n;j++){
        const k=j/n,a=j*2.4-back*back*(5+4*k),d=1.7+(2.4+level*.5)*k*(1-.35*sin(PI*u)),s=(.2+.2*k)*show
        pose.position.set(o.x+sin(a)*d,y+.5+k*2.9+.3*sin(u*9+j),o.z+cos(a)*d)
        pose.rotation.set(a*1.3,a,j);pose.scale.setScalar(s);pose.updateMatrix();copper.setMatrixAt(j,pose.matrix)
        at[j]=pose.position.clone()
      }
      copper.instanceMatrix.needsUpdate=true
      rings.forEach((m,i)=>{
        m.position.set(o.x,y+1.35,o.z);m.rotation.set(PI/2+(i-1)*.42*sin(u*4),(i-1)*.5*cos(u*4),-u*u*(9-i*2))
        m.scale.setScalar(Math.max(.01,(1.5-.5*pulse(u,0,.7)+pulse(u,.8,1)*1.6)*(u<.05?u*20:1)));m.material.opacity=1-pulse(u,.78,1)
      })
      if(u*1.65>next&&u<.82){
        next+=.13
        const j=Math.floor(random()*(n-5));bolt(at[j],at[j+2+Math.floor(random()*3)],0x5ab8ff,.028,.2,1)
      }
    })
    stream(1.2,110,()=>dust.put(o.x,y+.1,o.z,2+random()*3.4,.6+random()*1.9,random()*7,.7+random()*.5,.06+random()*.06,random()<.6?0x6cc4ff:0xffb060,kind.glow,{power:2.4,orbit:true}))
  },
  // A honeycomb dome sweeps outwards. It marks what stands inside.
  (o,level,r)=>{
    const R=Math.max(8,r*.8)
    dome(o,0x1fd0a4,0x6affdc,R,1.5,15,1);decal(o,R,mark.hex,0x24d8ac,0x7affe0,1.5,{power:.9})
    stream(1,130,()=>{
      const a=random()*7,d=sqrt(random())*R
      const x=o.x+sin(a)*d,z=o.z+cos(a)*d
      dust.put(x,ground(x,z)+.1,z,0,1+random()*2.6,0,.8+random()*.6,.1+random()*.17,random()<.75?0x55ffd1:0xffffff,kind.hex,{power:1.7,drag:.8})
    })
    for(const e of g?.foes||[])if(e.hp>0&&Math.hypot(e.x-o.x,e.z-o.z)<R){
      decal(e,e.boss?3:1.6,mark.hex,0xffe071,0xffffff,1.2,{delay:.28,power:1.4,lift:.12})
      pillar(e,0xffe071,0x55ffd1,e.boss?1.3:.5,e.boss?7:3.4,1,.45)
    }
  },
  // Corner sharing octahedra stand up behind a front of captured sunlight.
  (o,level,r)=>{
    const step=1.95,spots=[],max=perovskite.instanceMatrix.count
    for(let x=-8;x<=8;x++)for(let z=-8;z<=8;z++){
      const d=Math.hypot(x,z)*step
      if(d>1.6&&d<r*.86)spots.push({x:o.x+x*step,z:o.z+z*step,d})
    }
    spots.sort((a,b)=>a.d-b.d);spots.length=Math.min(max,spots.length)
    perovskite.count=spots.length
    decal(o,r*.92,mark.lattice,0xff8a10,0xffd060,1.6,{power:.85})
    borrow([perovskite],1.65,u=>{
      spots.forEach((s,j)=>{
        const t=u*1.65-s.d/(r*1.7),up=pop(t/.22)*(1-pulse(t,.5,.95))
        pose.position.set(s.x,ground(s.x,s.z)+.18*up+.5*pulse(t,.1,.8),s.z)
        pose.rotation.set(0,PI/4+t*1.6,0);pose.scale.setScalar(Math.max(.001,.72*up));pose.updateMatrix();perovskite.setMatrixAt(j,pose.matrix)
      })
      perovskite.instanceMatrix.needsUpdate=true
    })
    stream(1.1,140,()=>{
      const s=spots[Math.floor(random()*spots.length)],y=ground(s.x,s.z)
      if(random()<.5)dust.put(s.x+random()-.5,y+7,s.z+random()-.5,0,-15,0,.45,.055,0xffe9a0,kind.streak,{power:3})
      else dust.put(s.x,y+.8,s.z,(random()-.5)*2,2+random()*3,(random()-.5)*2,.7,.09,0xffb030,kind.glow,{power:2.4,drag:1})
    })
  },
  // Blossom circles the caster while the stored charge strikes around it.
  (o,level,r)=>{
    const y=ground(o.x,o.z),strikes=6+level*2
    decal(o,r*.8,mark.swirl,0xff4fa4,0xffb0dc,1.7,{power:.5})
    stream(1.15,220,(j,u)=>{
      const pink=[0xff7ab8,0xffb0d6,0xffe6f2,0xf0468c][j%4]
      dust.put(o.x,y+.2+random()*.8,o.z,2+random()*(r*.5),1+random()*3.2,random()*7,1+random()*.7,.12+random()*.1,pink,kind.petal,{power:.95,orbit:true})
    })
    let made=0
    const token=new T.Object3D();token.userData.borrowed=true
    anim(token,1.15,u=>{
      while(made<strikes&&made/strikes<=u){
        const a=made*2.4+random(),d=2.6+random()*(r*.55),x=o.x+sin(a)*d,z=o.z+cos(a)*d,h=ground(x,z)
        bolt(new T.Vector3(x+(random()-.5)*4,h+10,z+(random()-.5)*4),new T.Vector3(x,h,z),made%2?0xffc8f0:0xc8e4ff,.05,.26,2)
        decal({x,z},2,mark.crack,0xffb0e0,0x6a2a80,.7,{power:1.2})
        for(let k=0,n=dust.many(9);k<n;k++)dust.put(x,h+.2,z,(random()-.5)*9,2+random()*6,(random()-.5)*9,.45,.06,0xffe0fa,kind.streak,{power:3,gravity:12,drag:1})
        if(made++%3===0)light({x,z},0xe08cff,34,.22,2)
      }
    })
  }]
 return (i,level,p)=>{
   const o={x:p.x,z:p.z},r=level?radius(level):7
   open(o,i,level,r);books[i](o,level,r)
 }
}
