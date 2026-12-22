import * as T from 'three'
import {dist} from './data/regions.js'

export const rank=p=>p.special<1?0:p.held>=16?3:p.held>=8?2:1
export const minions=g=>g.foes.filter(e=>e.minion&&e.hp>0)
export const radius=level=>level===3?15:12
export const beats=level=>level?6+2*level:4
export const colors=[0,0xffdf61,0xff7826,0x76fff6]

// Bonuses fill the meter only. The two waits after the chime use time alone.
export function charge(g,seconds){
 const p=g.p
 if(p.special>=1)return
 p.special=Math.min(1,p.special+seconds/20)
 if(p.special>=1-1e-9){
   p.special=1;p.held=0
   g.sound.play('chime',.54,1.48)
 }
}
export function chargeTime(g,dt){
 const {p}=g
 if(p.dead||g.finishing||g.restoring||g.release||!p.books.length)return
 if(p.special>=1){
   p.held=Math.min(16,p.held+dt)
   if(Math.abs(8-p.held)<1e-7)p.held=8
   if(16-p.held<1e-7)p.held=16
 }else if((g.foes.some(e=>e.hp>0&&(e.boss?e.seen:dist(p,e)<=10))||g.horde?.near(10)))charge(g,dt)
}

export function scatter(g,e,level=0){
 g.fx.topple?.(e,e.hitAngle??Math.atan2(e.x-g.p.x,e.z-g.p.z))
 e.hp=0;e.fall=1;e.wind=0;e.actor.root.visible=false
 g.fx.ring(e,level?1.5+level*.43:1.21,colors[level]||0xffd791,.51)
 g.fx.spark(e,colors[level]||0xffcd81,level>=2)
 g.fx.gather?.(e,g.p,colors[level]||0xffd68a,7)
}
export function endWave(g){
 for(const e of minions(g))scatter(g,e)
 g.release=null
}
export function finishRelease(g){
 const r=g.release
 if(!r)return
 g.release=null
 const fallen=r.targets.filter(e=>e.hp)
 for(const e of fallen)scatter(g,e,r.level)
 const swept=g.horde?.release(r.level)||0,all=fallen.length+swept
 if(all){
   g.sound.play('boss',.61,1.12,fallen[0]||g.p,true)
   if(all>=2)g.ui.together(all)
 }
 if(r.record){r.record.cleared=fallen.length;r.record.swept=swept}
}

// A translucent halo behind the hero and small rising sparks share one draw.
export function aura(g,p){
 const level=rank(p)
 if(!level){if(g.halo)g.halo.visible=false;return}
 if(!g.halo){
   const canvas=document.createElement('canvas')
   canvas.width=canvas.height=128
   const c=canvas.getContext('2d'),light=c.createRadialGradient(64,64,0,64,64,64)
   light.addColorStop(0,'#fff0');light.addColorStop(.5,'#fffb');light.addColorStop(1,'#fff0')
   c.fillStyle=light;c.fillRect(0,0,128,128)
   const m=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({
     map:new T.CanvasTexture(canvas),depthWrite:false,transparent:true,blending:T.AdditiveBlending
   }),24)
   m.frustumCulled=false;m.userData.pose=new T.Object3D()
   g.scene.add(m);g.halo=m
 }
 const m=g.halo,q=m.userData.pose,t=g.time
 m.visible=true;m.count=6+level*6
 m.position.copy(g.hero.root.position)
 const color=m.material.color
 color.setHex(colors[level])
 m.material.opacity=(.45+level*.09)*(1-(g.cam.userData.heroFade||0))
 const tint=m.userData.tint??=new T.Color()
 for(let i=0;i<m.count;i++){
   const u=(t*.72+i*.618)%1,a=t*1.7+i*2.4
   const size=(1+.27*level)*Math.sin(u*Math.PI)
   q.quaternion.copy(g.cam.quaternion)
   if(i===0){
     q.position.set(0,p.roll?.6:1,0)
     q.scale.set(2.02+.12*Math.sin(t*5),p.roll?1.9:3.06,1)
   }else{
     q.position.set(.73*Math.cos(a),.06+u*(p.roll?1.18:2.28),.64*Math.sin(a))
     q.scale.set(.082*size,.22*size,1)
   }
   q.updateMatrix();m.setMatrixAt(i,q.matrix)
   if(level===3)tint.setHSL((i*.15+t*.6)%1,.95,.62)
   else tint.setHex(0xffffff)
   m.setColorAt(i,tint.multiplyScalar(i?2.3:.42))
 }
 if(level===3)color.setHex(0xffffff)
 m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true
}
