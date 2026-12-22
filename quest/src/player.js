import {advance} from './ultimate.js'
import {scabbard} from './scabbard.js'
import {travel,friction,dissolve} from './bodies.js'
import {creature} from './creature.js'
import {cutout,loadCutout,people} from './cutout.js'
import {helpers,assigned} from './data/helpers.js'
import * as T from 'three'
import {breathe} from './atmosphere.js'
import {village,at,regions} from './data/regions.js'
import {height} from './world.js'
import {blades} from './items.js'
export const maxHP=p=>100+12*(p.level-1),maxMP=p=>40+6*(p.level-1)
export const need=p=>100
export const power=p=>4+2*(p.level-1)+blades[p.sword].attack
export function player(data={}){
 return {perfectDodges:0,maxPerfectDodges:0,hitsTaken:0,shown:[],chests:[],special:0,held:0,materials:0,maxCombo:0,opened:data.books?.slice()||[],staggerCounts:[],streak:0,lastHit:-10,...at(village.spawn),angle:Math.PI,level:1,hp:100,mp:40,xp:0,gold:0,ores:[],zone:-1,cleared:0,portal:null,defeated:[],elapsed:0,deaths:0,unsealed:[],watched:{},hints:{},kills:0,sword:0,books:[],stage:0,finished:false,met:!!data.books?.length,healed:[],portals:{[data.zone]:data.portal},charge:0,...data,oxide:0,cut:0,forgot:0,
  perfect:false,recovery:0,buffer:0,roll:0,immune:0,slash:0,chain:0,combo:0,cd:regions.map(()=>0),eye:0,crit:0,history:[],dead:0,flash:0,walk:0,cast:0}
}
export function gain(g,n){
 const p=g.p
 if(p.level>=12)return
 p.xp+=n
 while(p.level<12&&p.xp>=need(p)){
   p.xp-=need(p);p.level++;p.hp=maxHP(p);p.mp=maxMP(p)
   if(p.level===12)p.xp=0
   g.ui.toast(g.s.up+'   '+p.level,'level');g.fx.beam(p);g.sound.play('level')
 }
 g.commit()
}
export async function models(){
 let loader
 const sculpted=new Set([...regions.map(r=>r.boss),'decay'])
 const lib={},requests={}
 async function request(key){
   if(people.includes(key))return loadCutout(key)
   if(sculpted.has(key))return (await import('./bosses/'+key+'.js')).default()
   loader??=new (await import('three/addons/loaders/GLTFLoader.js')).GLTFLoader()
   return (await loader.loadAsync('./assets/models/'+key+'.glb')).scene
 }
 const load=keys=>Promise.all(keys.map(key=>requests[key]??=request(key)
   .then(data=>lib[key]=data).catch(e=>{delete requests[key];throw e})))
 let faces
 const villageParty=helpers.filter(h=>h.region==='village').map(h=>h.model)
 actor.forFinal=()=>load(['decay',...new Set(regions.flatMap(r=>r.mobs.map(m=>m.kind)))])
 actor.available=name=>!!lib[name]
 actor.shape=name=>lib[name]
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
 const line=new T.MeshBasicMaterial({color:0x322037,side:T.BackSide})
 line.onBeforeCompile=shader=>{
   breathe(shader)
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
     const lit=b.userData.lit={value:1}
     v.material.onBeforeCompile=shader=>{
       breathe(shader)
       shader.uniforms.lit=lit
       shader.fragmentShader='uniform float lit;\n'+shader.fragmentShader
       shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\n totalEmissiveRadiance+=lit*diffuseColor.rgb*smoothstep(.48,.9,max(diffuseColor.g,diffuseColor.r))*'+(i?1.42+i*.29:0).toFixed(2)+';')
     }
     v.material.customProgramCacheKey=()=>'blade'+i
     v.castShadow=true
   }})
   return b
 }
 return actor
 function weapon(mount){
   let blade,sheath,tier=-1
   const dustPose=new T.Object3D()
   function equip(o,t){
       if(o.sword!==tier){
         if(blade){mount.remove(blade);blade.dust.geometry.dispose();blade.dust.dispose();blade.traverse(v=>{if(v.isMesh)v.material.dispose()})}
         if(sheath){mount.remove(sheath);sheath.geometry.dispose();sheath.material.dispose()}
         tier=o.sword;blade=actor.sword(tier)
         sheath=scabbard(tier,steps,line);mount.add(sheath)
         const geo=[new T.OctahedronGeometry(),new T.OctahedronGeometry(),new T.BoxGeometry(),new T.BoxGeometry(),new T.RingGeometry(.68,1,6)][tier]
         const dust=new T.InstancedMesh(geo,new T.MeshBasicMaterial({side:T.DoubleSide,color:new T.Color(blades[tier].color).multiplyScalar(3.7)}),4+tier*3)
         dust.frustumCulled=false;blade.add(dust);blade.dust=dust
         mount.add(blade)
       }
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
   return {equip,get sheath(){return sheath},get tier(){return tier},get blade(){return blade}}
 }
 function actor(name){
   if(people.includes(name))return cutout(name,lib[name],weapon)
   const root=new T.Group(),body=lib[name].clone(),joint={},mat=new T.MeshToonMaterial({vertexColors:true,gradientMap:steps})
   // Invisible actors remain available for the next trip to town. Their
   // joint matrices can wait until the hierarchy is visible again.
   root.updateMatrixWorld=function(force){
     if(this.visible)T.Group.prototype.updateMatrixWorld.call(this,force)
   }
   root.add(body)
   body.traverse(o=>{if(o.isMesh){o.material=mat;o.castShadow=true;o.receiveShadow=true;joint[o.name.slice(name.length)]=o}})
   for(const o of Object.values(joint)){
     const shell=new T.Mesh(o.geometry,line)
     shell.name='Outline';o.add(shell)
   }
   if(joint.Hood)joint.Hair.attach(joint.Hood)
   if(joint.Tool)joint.ArmR.attach(joint.Tool)
   const boss=sculpted.has(name),machine=['bat','drone','wolf'].includes(name)
   const shadow=new T.Mesh(new T.CircleGeometry(boss?1.68:.63,16),new T.MeshBasicMaterial({color:0x251831,opacity:.21,transparent:true,depthWrite:false}))
   shadow.rotation.x=-Math.PI/2;shadow.position.y=.044;root.add(shadow)
   const bat=name==='bat',hover=name==='drone'
   const spot=new T.Mesh(new T.OctahedronGeometry(boss?.42:.19),new T.MeshBasicMaterial({color:0xfff769}))
   spot.visible=false;root.add(spot)
   {
     mat.onBeforeCompile=shader=>{
       breathe(shader)
       shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',
        'outgoingLight+=vec3(.34,.76,1.)*.32*pow(max(0.,1.-abs(dot(normal,normalize(vViewPosition)))),3.);\n#include <opaque_fragment>')
       shader.uniforms.pulse={value:.36}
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
   if(name==='mist'||name==='decay'){
     mat.transparent=true
     const shade=mat.onBeforeCompile
     if(name==='mist'){
       mat.customProgramCacheKey=()=>'mist'
       mat.onBeforeCompile=shader=>{
         shade(shader)
         shader.vertexShader='varying float altitude;\n'+shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n altitude=(modelMatrix*vec4(transformed,1.)).y;')
         shader.fragmentShader='varying float altitude;\n'+shader.fragmentShader.replace('#include <opaque_fragment>','diffuseColor.a*=smoothstep(-.36,1.85,altitude);\n#include <opaque_fragment>')
       }
     }
   }
   const animate=creature(name,boss,body,joint,shadow)
   function pose(o,t){
     if(armor){
       armor.visible=!o.stripped&&o.hp>0
       armor.position.y=2.4+(o.lift||0);armor.rotation.y=.32*t;armor.material.opacity=.42+.12*Math.sin(t*3)
     }
     if(name==='mist'||name==='decay'){
       const hidden=o.clone||o.mist>0&&!o.weak&&!o.reveal&&o.hp>0
       for(const part of Object.values(joint))part.children[0].visible=!hidden&&part!==joint.Veil
       mat.opacity=hidden?.63:1
       body.position.x=hidden?.39*Math.sin(t*5):0
       shadow.material.opacity=hidden?.04:.21
     }
     const wind=o.wind?1-o.wind/o.windLength:0
     root.position.set(o.x,height(o.x,o.z),o.z);root.rotation.y=(o.walk&&!boss?o.travel:o.angle)||0
     if(o.flash>0)mat.emissive.setRGB(.66,.42,.3).multiplyScalar(boss?.34:1.2)
     else if(o.wind)mat.emissive.setHex(0xff0922).multiplyScalar((boss?1.75:.95)*(.3+wind*.9))
     else mat.emissive.setHex(boss?0x10091a:0)
     if(mat.userData.pulse)mat.userData.pulse.value=machine?1.35+1.25*sin2(t*4):boss?.83:.09
     if(machine)mat.userData.diode.scale.setScalar(.9+.39*Math.sin(t*12))
     if(o.memory&&!boss)mat.color.set(0x8ed5ff)
     spot.visible=!!o.weak;spot.rotation.y=t*4
     if(o.weak){spot.position.set(0,boss?2.41:bat||hover?1.56:.87,boss?1.37:.69);spot.scale.setScalar(1+.21*Math.sin(9*t))}
     animate(o,t,root.rotation.y)
   }
   return {root,pose,joint,body}
 }
}
const sin2=t=>Math.sin(t*2.55)
function movement(g){
 const k=g.input.keys
 const x=Number(k.has('KeyD')||k.has('ArrowRight'))-Number(k.has('KeyA')||k.has('ArrowLeft'))+g.input.x
 const y=Number(k.has('KeyW')||k.has('ArrowUp'))-Number(k.has('KeyS')||k.has('ArrowDown'))+g.input.y
 const len=Math.hypot(x,y)
 return {len,a:g.yaw-Math.atan2(x,y)}
}
export function moveAngle(g){
 const {len,a}=movement(g)
 return len>.08?a:null
}
export function stepPlayer(g,dt){
 const p=g.p,k=g.input.keys,rolling=Math.min(p.roll,dt),swing=p.slash
 friction(g,p,dt)
 if(p.bump?.left>0){
   const hit=p.bump,end=Math.max(0,hit.left-dt)
   const back=.25*(hit.left**2-end**2)/.105**2
   travel(g,p,back*hit.x,back*hit.z,'kick')
   hit.left=end
 }
 dissolve(g)
 p.contactPhase=null
 for(const f of ['roll','immune','slash','chain','eye','flash','cast','buffer','recovery'])p[f]=Math.max(0,p[f]-dt)
 if(swing&&!p.slash)p.recovery=.102
 p.cd=p.cd.map(c=>Math.max(0,c-dt))
 p.mp=g.boss?.seal===4?0:Math.min(maxMP(p),p.mp+Math.max(0,dt-p.cut)*1.8)
 p.cut=Math.max(0,p.cut-dt);p.forgot=Math.max(0,p.forgot-dt)
 const {hp,mp,eye,crit,immune,chain,combo}=p
 p.history.push({time:g.time,hp,mp,eye,crit,immune,chain,combo})
 while(p.history.length>1&&p.history[1].time<=g.time-3)p.history.shift()
 if(g.act)return advance(g,dt)
 const {len,a:direction}=movement(g)
 if(len>.08&&!rolling&&!p.slash&&!p.cast)p.angle=direction
 const speed=rolling?11:len>.08?(p.slash?3.72:5.6)*Math.min(len,1):0
 p.pace=Math.min(1,speed/5.6)
 p.walk=speed>0
 if(speed){
   const a=rolling?p.angle:direction
   const distance=speed*(rolling||dt)
   const {x:oldX,z:oldZ}=p
   if(!rolling||!p.bump)travel(g,p,Math.sin(a)*distance,Math.cos(a)*distance,rolling?'roll':'walk')
   if(rolling&&Math.hypot(p.x-oldX,p.z-oldZ)>.001){
     for(const remaining of [.39,.265,.14,.045]){
       if(p.roll<=remaining&&p.roll+rolling>remaining)g.fx?.rollDust?.(p)
     }
   }
   if(p.books.includes(4)){
     const walked=Math.min(distance,Math.hypot(p.x-oldX,p.z-oldZ))
     p.charge=Math.min(1,p.charge+walked/(5.6*6))
     if(p.charge>1-1e-9)p.charge=1
   }
 }
 if(p.duel){
   const r=Math.hypot(p.x,p.z+66)
   if(r>12.6)g.world.move(p,-p.x*(1-12.6/r),-(p.z+66)*(1-12.6/r))
 }
 if(g.stroke&&p.slash<=.15)g.resolveSwing()
 if(rolling&&!p.roll&&g.boss?.seen&&g.time-(g.manual??-9)>1.7)
   p.angle=Math.atan2(g.boss.x-p.x,g.boss.z-p.z)
 if(k.has('KeyJ')||p.buffer){
   if(!speed&&g.boss?.seen){
     const b=g.boss,d=Math.hypot(b.x-p.x,b.z-p.z)
     if(d>3.55)travel(g,p,4.7*dt*(b.x-p.x)/d,4.7*dt*(b.z-p.z)/d)
   }
   g.attack()
 }
}
