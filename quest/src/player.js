import {helpers} from './data/helpers.js'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {village,at,regions} from './data/regions.js'
import {height} from './world.js'
import {blades} from './items.js'
export const maxHP=p=>100+12*(p.level-1),maxMP=p=>40+6*(p.level-1)
export const need=p=>100
export const power=p=>4+2*(p.level-1)+blades[p.sword].attack
export function player(data={}){
 return {...at(village.spawn),angle:Math.PI,level:1,hp:100,mp:40,xp:0,gold:0,ores:[],zone:-1,cleared:0,portal:null,defeated:[],elapsed:0,deaths:0,unsealed:[],watched:{},hints:{},kills:0,sword:0,books:[],stage:0,finished:false,met:!!data.books?.length,healed:[],portals:{[data.zone]:data.portal},charge:0,...data,oxide:0,cut:0,forgot:0,
  roll:0,immune:0,slash:0,chain:0,combo:0,cd:regions.map(()=>0),eye:0,crit:0,history:[],dead:0,flash:0,walk:0,cast:0}
}
export function gain(g,n){
 const p=g.p
 if(p.level>=12)return
 p.xp+=n
 while(p.level<12&&p.xp>=need(p)){
   p.xp-=need(p);p.level++;p.hp=maxHP(p);p.mp=maxMP(p)
   if(p.level===12)p.xp=0
   g.ui.toast(g.s.up+'   '+p.level);g.fx.beam(p);g.sound.play('level')
 }
 g.commit()
}
export async function models(){
 const loader=new GLTFLoader()
 const files=['hero','sage','smith','king','slime','bat','sword0','sword1','sword2','mxene','sword3','helper','drone','wolf','mushroom','golem','mist','wraith','tyrant',...helpers.map(h=>h.model)]
 const lib={}
 await Promise.all(files.map(async key=>{
   lib[key]=(await loader.loadAsync('./assets/models/'+key+'.glb')).scene
 }))
 return function actor(name){
   const root=new T.Group(),body=lib[name].clone(),joint={},mat=new T.MeshLambertMaterial({vertexColors:true,flatShading:true})
   root.add(body)
   body.traverse(o=>{if(o.isMesh){o.material=mat;o.castShadow=true;o.receiveShadow=true;joint[o.name.slice(name.length)]=o}})
   if(joint.Tool)joint.ArmR.attach(joint.Tool)
   const boss=regions.some(r=>r.boss===name),machine=['bat','drone','wolf'].includes(name)
   const shadow=new T.Mesh(new T.CircleGeometry(boss?1.68:.63,16),new T.MeshBasicMaterial({color:0x251831,opacity:.21,transparent:true,depthWrite:false}))
   shadow.rotation.x=-Math.PI/2;shadow.position.y=.044;root.add(shadow)
   let blade,tier=-1
   const hero=name==='hero',bat=name==='bat',hover=name==='drone'
   const spot=new T.Mesh(new T.OctahedronGeometry(boss?.42:.19),new T.MeshBasicMaterial({color:0xfff769}))
   spot.visible=false;root.add(spot)
   if(boss||machine){
     mat.onBeforeCompile=shader=>{
       shader.uniforms.pulse={value:1}
       mat.userData.pulse=shader.uniforms.pulse
       shader.fragmentShader='uniform float pulse;\n'+shader.fragmentShader.replace('#include <color_fragment>',
        '#include <color_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * smoothstep(0.57,0.94,max(diffuseColor.r,diffuseColor.g))*pulse;')
     }
   }
   if(machine){
     const diode=new T.Mesh(new T.OctahedronGeometry(name==='bat'?.135:.155),new T.MeshBasicMaterial({color:0xff2828}))
     diode.position.set(0,...(bat?[.49,.294]:hover?[.49,.374]:[1.4,.975]))
     body.add(diode);mat.userData.diode=diode
   }
   const armor=name==='king'?new T.Mesh(new T.IcosahedronGeometry(1,1),
     new T.MeshBasicMaterial({color:0xffbb58,wireframe:true,transparent:true,depthWrite:false})):null
   if(armor){root.add(armor);armor.position.y=2.4;armor.scale.set(2.45,2.62,1.78)}
   if(name==='mist')mat.transparent=true
   function pose(o,t){
     if(armor){
       armor.visible=!o.stripped&&o.hp>0
       armor.rotation.y=.32*t;armor.material.opacity=.42+.12*Math.sin(t*3)
     }
     if(name==='mist'){
       const hidden=o.mist>0&&!o.weak&&o.hp>0
       mat.opacity=hidden?.46:1
       body.position.x=hidden?.39*Math.sin(t*5):0
       shadow.material.opacity=hidden?.04:.21
     }
     const step=o.walk?Math.sin(o.walk)*.685:0,sw=o.slash?Math.sin(Math.PI*o.slash/.34):0
     const action=o.swing?Math.sin(o.swing/.5*Math.PI):0
     root.position.set(o.x,height(o.x,o.z),o.z);root.rotation.y=o.angle||0
     mat.emissive.setHex(o.flash>0?(boss?0x752e19:0xffb18f):boss?0x10091a:0)
     if(mat.userData.pulse)mat.userData.pulse.value=machine?1.35+1.25*sin2(t*4):.76
     if(machine)mat.userData.diode.scale.setScalar(.9+.39*Math.sin(t*12))
     if(o.memory)mat.color.set(0x8ed5ff)
     spot.visible=!!o.weak;spot.rotation.y=t*4
     if(o.weak){spot.position.set(0,boss?2.41:bat||hover?1.56:.87,boss?1.37:.69);spot.scale.setScalar(1+.21*Math.sin(9*t))}
     if(name==='helper'||hover){
       joint.ArmL.rotation.x=-.63+.47*Math.sin(t*3)
       joint.ArmR.rotation.x=-.63-.47*Math.sin(t*3)
     }
     body.position.y=(bat||hover?1+.182*Math.sin(6*t):.018+.035*sin2(t)+Math.abs(step)*.103)+(o.lift||0)
     body.rotation.x=(o.flash?.19:0)+(o.fall||0)*1.57
     if(o.roll){const a=(1-o.roll/.45)*Math.PI*2;body.rotation.x=a;body.position.y+=1-Math.cos(a)}
     if(name==='slime')body.scale.y=1+.075*Math.sin(4*t)+(o.lift||0)*.21
     if(joint.LegL){
       joint.LegL.rotation.x=step;joint.LegR.rotation.x=-step
       joint.ArmL.rotation.x=-step*.71-(o.cast?1.47:0)-action*.88
       joint.ArmR.rotation.x=step*.71-sw*1.67-action*1.94
       joint.ArmR.rotation.z=-.103-sw*(o.combo===2?-.69:.84)-action*.88
       body.rotation.y=sw*(o.combo===2?-1.01:1.01)+action*.81
     }
     if(bat){joint.ArmL.rotation.z=.66*Math.sin(14*t);joint.ArmR.rotation.z=-joint.ArmL.rotation.z}
     if(hero){
       if(o.sword!==tier){
         if(blade)joint.ArmR.remove(blade)
         tier=o.sword;blade=lib[['sword0','sword1','sword2','mxene','sword3'][tier]].clone()
         blade.traverse(v=>{if(v.isMesh){
           v.material=new T.MeshPhongMaterial({vertexColors:true,shininess:tier?65:1,specular:tier?0xffca90:0x111111,emissive:[0,0x140500,0x204048,0x002f29,0x00225c][tier]})
           v.castShadow=true
         }})
         joint.ArmR.add(blade);blade.position.set(0,-.482,.09)
       }
       blade.rotation.set(1.32+sw*1.43,0,.86-sw*.26)

     }
     if(boss)body.rotation.z=.033*Math.sin(3*t)
   }
   return {root,pose}
 }
}
const sin2=t=>Math.sin(t*2.55)
export function stepPlayer(g,dt){
 const p=g.p,k=g.input.keys
 for(const f of ['roll','immune','slash','chain','eye','flash','cast'])p[f]=Math.max(0,p[f]-dt)
 p.cd=p.cd.map(c=>Math.max(0,c-dt))
 p.mp=Math.min(maxMP(p),p.mp+Math.max(0,dt-p.cut)*1.8)
 p.cut=Math.max(0,p.cut-dt);p.forgot=Math.max(0,p.forgot-dt)
 const {hp,mp,eye,crit,immune,chain,combo}=p
 p.history.push({time:g.time,hp,mp,eye,crit,immune,chain,combo})
 while(p.history.length>1&&p.history[1].time<=g.time-3)p.history.shift()
 const x=Number(k.has('KeyD')||k.has('ArrowRight'))-Number(k.has('KeyA')||k.has('ArrowLeft'))+g.input.x
 const y=Number(k.has('KeyW')||k.has('ArrowUp'))-Number(k.has('KeyS')||k.has('ArrowDown'))+g.input.y
 const len=Math.hypot(x,y)
 if(len>.08&&!p.roll&&!p.slash&&!p.cast)p.angle=g.yaw-Math.atan2(x,y)
 const speed=p.roll?11:len>.08?(p.slash?3.72:5.6)*Math.min(len,1):0
 p.walk=speed?p.walk+dt*11:0
 if(speed){
   const a=p.roll?p.angle:g.yaw-Math.atan2(x,y)
   const {x:oldX,z:oldZ}=p
   g.world.move(p,Math.sin(a)*speed*dt,Math.cos(a)*speed*dt)
   if(p.books.includes(4)){
     const walked=Math.min(speed*dt,Math.hypot(p.x-oldX,p.z-oldZ))
     p.charge=Math.min(1,p.charge+walked/(5.6*6))
     if(p.charge>1-1e-9)p.charge=1
   }
 }
 if(k.has('KeyJ')){
   if(!speed&&g.boss?.seen){
     const b=g.boss,d=Math.hypot(b.x-p.x,b.z-p.z)
     if(d>3.55)g.world.move(p,4.7*dt*(b.x-p.x)/d,4.7*dt*(b.z-p.z)/d)
   }
   g.attack()
 }
}
