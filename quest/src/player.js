import {dress,outline} from './portraits.js'
import {helpers,assigned} from './data/helpers.js'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {village,at,regions} from './data/regions.js'
import {height} from './world.js'
import {blades} from './items.js'
export const maxHP=p=>100+12*(p.level-1),maxMP=p=>40+6*(p.level-1)
export const need=p=>100
export const power=p=>4+2*(p.level-1)+blades[p.sword].attack
export function player(data={}){
 return {parries:0,maxParries:0,hitsTaken:0,shown:[],chests:[],special:0,materials:0,maxCombo:0,opened:data.books?.slice()||[],staggerCounts:[],streak:0,lastHit:-10,...at(village.spawn),angle:Math.PI,level:1,hp:100,mp:40,xp:0,gold:0,ores:[],zone:-1,cleared:0,portal:null,defeated:[],elapsed:0,deaths:0,unsealed:[],watched:{},hints:{},kills:0,sword:0,books:[],stage:0,finished:false,met:!!data.books?.length,healed:[],portals:{[data.zone]:data.portal},charge:0,...data,oxide:0,cut:0,forgot:0,
  guard:0,parry:0,buffer:0,roll:0,immune:0,slash:0,chain:0,combo:0,cd:regions.map(()=>0),eye:0,crit:0,history:[],dead:0,flash:0,walk:0,cast:0}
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
 const lib={},requests={}
 const load=keys=>Promise.all(keys.map(key=>requests[key]??=loader.loadAsync('./assets/models/'+key+'.glb')
   .then(g=>lib[key]=g.scene).catch(e=>{delete requests[key];throw e})))
 let faces
 const villageParty=helpers.filter(h=>h.region==='village').map(h=>h.model)
 actor.available=name=>!!lib[name]
 actor.forLand=(zone,books)=>{
   if(zone<0)return
   const region=regions[zone]
   const models=[region.boss,...region.mobs.map(m=>m.kind),assigned(books[zone]).model,
     'sword'+zone,'sword'+Math.min(4,zone+1)]
   if(zone===regions.length-1)models.push(...helpers.map(h=>h.model))
   if(models.some(k=>!lib[k]))return load([...new Set(models)])
 }
 actor.prepare=async(data,books)=>{
   const atlas=faces||new T.TextureLoader().loadAsync('./assets/art/faces.webp')
   const party=data?.cleared===regions.length?helpers.map(h=>h.model):villageParty
   const [map]=await Promise.all([atlas,load(['hero','sage','smith','sword0','helper',...party,'sword'+(data?.sword||0)]),
     actor.forLand(data?.zone??-1,books)])
   faces=map;faces.colorSpace=T.SRGBColorSpace
 }
 const steps=new T.DataTexture(new Uint8Array([35,89,179,249]),4,1,T.RedFormat)
 steps.minFilter=steps.magFilter=T.NearestFilter;steps.needsUpdate=true
 const brownInk=outline()
 const line=new T.MeshBasicMaterial({color:0x322037,side:T.BackSide})
 line.onBeforeCompile=shader=>{
   shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',`
     #include <project_vertex>
     vec3 direction=normalize(normalMatrix*normal);
     vec2 edge=direction.xy*vec2(projectionMatrix[0][0]/projectionMatrix[1][1],1.);
     gl_Position.xy+=edge*.0057*gl_Position.w;
     gl_Position.z+=.000015*gl_Position.w;`)
 }
 actor.sword=i=>{
   const b=lib['sword'+i].clone()
   b.traverse(v=>{if(v.isMesh){
     v.material=new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:[.84,.34,.26,.37,.2][i],metalness:[.03,.41,.55,.46,.5][i]})
     v.material.onBeforeCompile=shader=>{
       shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\n totalEmissiveRadiance+=diffuseColor.rgb*smoothstep(.48,.9,max(diffuseColor.g,diffuseColor.r))*'+(i?1.42+i*.29:0).toFixed(2)+';')
     }
     v.material.customProgramCacheKey=()=>'blade'+i
     v.castShadow=true
   }})
   return b
 }
 return actor
 function actor(name){
   const root=new T.Group(),body=lib[name].clone(),joint={},mat=new T.MeshToonMaterial({vertexColors:true,gradientMap:steps})
   // Invisible actors remain available for the next trip to town. Their
   // joint matrices can wait until the hierarchy is visible again.
   root.updateMatrixWorld=function(force){
     if(this.visible)T.Group.prototype.updateMatrixWorld.call(this,force)
   }
   const dustPose=new T.Object3D()
   root.add(body)
   body.traverse(o=>{if(o.isMesh){o.material=mat;o.castShadow=true;o.receiveShadow=true;joint[o.name.slice(name.length)]=o}})
   const face=joint.Face?dress(joint,mat,name,faces):null
   for(const o of Object.values(joint)){
     const shell=new T.Mesh(o.geometry,face?brownInk:line)
     shell.name='Outline';o.add(shell)
   }
   if(joint.Hood)joint.Hair.attach(joint.Hood)
   if(joint.Tool)joint.ArmR.attach(joint.Tool)
   const boss=regions.some(r=>r.boss===name),machine=['bat','drone','wolf'].includes(name)
   const shadow=new T.Mesh(new T.CircleGeometry(boss?1.68:.63,16),new T.MeshBasicMaterial({color:0x251831,opacity:.21,transparent:true,depthWrite:false}))
   shadow.rotation.x=-Math.PI/2;shadow.position.y=.044;root.add(shadow)
   let blade,tier=-1
   const hero=name==='hero',bat=name==='bat',hover=name==='drone'
   const spot=new T.Mesh(new T.OctahedronGeometry(boss?.42:.19),new T.MeshBasicMaterial({color:0xfff769}))
   spot.visible=false;root.add(spot)
   if(!face){
     mat.onBeforeCompile=shader=>{
       shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',
        'outgoingLight+=vec3(.34,.76,1.)*.32*pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);\n#include <opaque_fragment>')
       shader.uniforms.pulse={value:face?0:.36}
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
     const step=o.walk?Math.sin(o.walk)*.65:0
     const prep=o.winding?Math.min(1,(.25-o.slash)*10):0
     const sw=o.slash&&!o.winding?Math.sin(Math.PI*o.slash/.15):0
     const guard=o.guard||o.parry,wind=o.wind?1-o.wind/o.windLength:0
     if(face){
       const blink=(t+Math.abs(o.x)*.17)%3.87<.126
       const expression=o.expression??(o.flash||o.dead?3:o.cast||o.parry?2:blink?4:o.smile||o.swing?1:0)
       face.map.offset.set((expression%2)*.5,(2-Math.floor(expression/2))/3)
       face.emissive.setScalar(o.flash?.07:0)
       const sway=Math.sin(t*2.8+.46),stride=o.walk?Math.sin(o.walk-.4):0
       joint.Face.rotation.set(.026*sin2(t)-(o.cast?.139:0)+.076*prep+(guard?.12:0),
          .045*Math.sin(t*1.4)-.19*sw,.028*Math.sin(t*2)-.04*stride)
       joint.Hair.rotation.copy(joint.Face.rotation)
       joint.Hair.rotation.x+=.013*sway+.032*stride
       joint.Hair.rotation.z+=.011*sin2(t)
       joint.Cape.rotation.set(.041*sway+(o.walk?.35+.09*stride:0)+(o.cast?.19:0)+.11*sw,
          .045*Math.sin(t*2.4)+.11*stride,.031*sway)

     }
     const action=o.swing?Math.sin(o.swing/.5*Math.PI):0
     root.position.set(o.x,height(o.x,o.z),o.z);root.rotation.y=o.angle||0
     if(o.flash>0)mat.emissive.setScalar(face?.16:2.14)
     else if(o.wind)mat.emissive.setHex(o.red?0xff0922:0x9e19ff).multiplyScalar((boss?1.75:.95)*(.3+wind*.9))
     else mat.emissive.setHex(boss?0x10091a:0)
     const squash=Math.sin(Math.PI*Math.min(1,(o.squash||0)/.23))
     body.scale.set(1+.19*squash,1-.32*squash,1+.19*squash)
     if(hero)body.visible=true
     body.rotation.z=o.state==='recoil'?.18*Math.cos(t*23):0
     if(mat.userData.pulse)mat.userData.pulse.value=machine?1.35+1.25*sin2(t*4):boss?.83:face?0:.09
     if(machine)mat.userData.diode.scale.setScalar(.9+.39*Math.sin(t*12))
     if(o.memory)mat.color.set(0x8ed5ff)
     spot.visible=!!o.weak;spot.rotation.y=t*4
     if(o.weak){spot.position.set(0,boss?2.41:bat||hover?1.56:.87,boss?1.37:.69);spot.scale.setScalar(1+.21*Math.sin(9*t))}
     if(hover){
       joint.ArmL.rotation.x=-.63+.47*Math.sin(t*3)
       joint.ArmR.rotation.x=-.63-.47*Math.sin(t*3)
     }
     body.position.y=(bat||hover?1+.182*Math.sin(6*t):face?-.028*Math.abs(step):.018+.035*sin2(t)+Math.abs(step)*.103)+(o.lift||0)
     body.rotation.x=(o.flash?-.15:0)+(o.fall||0)*1.57-.18*wind+(o.state==='recoil'?-.39:0)
     if(face){
       body.scale.y+=.007*sin2(t)
       body.rotation.x+=(o.walk?.087:0)+(o.cast?-.067:0)+.105*sw
       if(o.flash)body.rotation.z=-.096
     }
     if(o.roll){const a=(1-o.roll/.45)*Math.PI*2;body.rotation.x=a;body.position.y+=1.097*(1-Math.cos(a));body.position.z=-1.097*Math.sin(a)}
     else body.position.z=0
     if(name==='slime')body.scale.y+=.075*Math.sin(4*t)+(o.lift||0)*.21
     if(joint.LegL){
       joint.LegL.rotation.x=step;joint.LegR.rotation.x=-step
       joint.ArmL.rotation.x=-step*.71-(o.cast?1.47:0)-action*.88
       joint.ArmR.rotation.x=step*.71-sw*(o.combo===3?2.24:1.67)-action*1.94
       joint.ArmR.rotation.z=-.103-sw*(o.combo===2?-.69:.84)-action*.88
       body.rotation.y=sw*(o.combo===2?-1.01:o.combo===3?2.2:1.01)+action*.81
       if(face){
         joint.ArmL.rotation.z=.123+.025*sin2(t)+(o.cast?.58:0)+.35*sw
         joint.ArmR.rotation.z=(name==='sage'?-.06:-.15)-.025*sin2(t)-(o.cast?.42:0)-.32*prep-sw*(o.combo===2?-.69:.84)-action*.23
         joint.ArmR.rotation.x+=.62*prep-(o.cast?1.02:0)
         if(o.roll){
           joint.LegL.rotation.x=-.69;joint.LegR.rotation.x=-.82
           joint.ArmL.rotation.x=-.81;joint.ArmR.rotation.x=-.92
         }
         body.rotation.y+=prep*(o.combo===2?.71:-.71)
         if(guard){
           joint.ArmR.rotation.set(-1.29,0,.425)
           joint.ArmL.rotation.set(-1.04,0,-.395)
           body.rotation.y=-.43;body.rotation.x+=.125
         }
       }
     }
     if(bat){joint.ArmL.rotation.z=.66*Math.sin(14*t);joint.ArmR.rotation.z=-joint.ArmL.rotation.z}
     if(hero){
       if(o.sword!==tier){
         if(blade){joint.ArmR.remove(blade);blade.dust.geometry.dispose();blade.dust.dispose();blade.traverse(v=>{if(v.isMesh)v.material.dispose()})}
         tier=o.sword;blade=actor.sword(tier)
         const geo=[new T.OctahedronGeometry(),new T.OctahedronGeometry(),new T.BoxGeometry(),new T.BoxGeometry(),new T.RingGeometry(.68,1,6)][tier]
         const dust=new T.InstancedMesh(geo,new T.MeshBasicMaterial({side:T.DoubleSide,color:new T.Color(blades[tier].color).multiplyScalar(3.7)}),4+tier*3)
         dust.frustumCulled=false;blade.add(dust);blade.dust=dust
         joint.ArmR.add(blade);blade.position.set(-.032,-.481,.079)
       }
       blade.rotation.set(.73+sw*1.56-.91*prep,0,.83-sw*.26)
       if(guard)blade.rotation.set(1.65,0,-.89)
       const d=blade.dust,temp=dustPose
       for(let j=0;j<d.count;j++){
         const u=(t*.5+j*.618)%1,r=.12+.04*tier
         temp.position.set(r*Math.sin(j*3+t),.32+u*(1+tier*.22),r*Math.cos(j*4+t))
         temp.rotation.set(0,t+j,tier===2?0:j*.83)
         temp.scale.set(...[[.022,.022,.022],[.031,.078,.03],[.012,.32,.012],[.104,.022,.062],[.062,.062,.062]][tier]).multiplyScalar(Math.sin(u*Math.PI))
         temp.updateMatrix();d.setMatrixAt(j,temp.matrix)
       }
       d.instanceMatrix.needsUpdate=true

     }
     if(boss){
       body.rotation.z=o.stagger?.32:.033*Math.sin(3*t)
       if(o.stagger>0){body.rotation.x=1.16;body.position.y=.45}
     }
   }
   return {root,pose,joint,body,get tier(){return tier}}
 }
}
const sin2=t=>Math.sin(t*2.55)
export function stepPlayer(g,dt){
 const p=g.p,k=g.input.keys
 for(const f of ['roll','immune','slash','chain','eye','flash','cast','guard','parry','buffer'])p[f]=Math.max(0,p[f]-dt)
 if(p.winding&&p.slash<=.15)g.resolveSwing()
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
 const speed=p.guard?0:p.roll?11:len>.08?(p.slash?3.72:5.6)*Math.min(len,1):0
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
 if((k.has('KeyJ')||p.buffer)&&!p.guard){
   if(!speed&&g.boss?.seen){
     const b=g.boss,d=Math.hypot(b.x-p.x,b.z-p.z)
     if(d>3.55)g.world.move(p,4.7*dt*(b.x-p.x)/d,4.7*dt*(b.z-p.z)/d)
   }
   g.attack()
 }
}
