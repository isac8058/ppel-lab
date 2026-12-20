import * as T from 'three'
import {effects} from '../src/combat.js'
import {blades} from '../src/items.js'

export function gallery(g,kind){
 const scene=new T.Scene(),wide=innerWidth/innerHeight
 const [names,spacing,tilt,center,span]={
   hero:[['hero','hero','hero'],2.04,.095,1.15,6.35],
   faces:[Array(5).fill('hero'),1.47,.01,1.64,7.45],
   blades:[['hero','hero','hero'],3.23,.08,1.1,9.97],
   back:[g.team.map(h=>h.data.model),1.77,.07,1.13,12.6],
   team:[g.team.map(h=>h.data.model),1.77,.07,1.13,12.6],
   mentors:[['sage','smith'],2.14,.112,1.1,4.43],
   guide:[['helper','helper','helper'],1.94,.065,1.19,5.94],
   motion:[Array(6).fill('hero'),2.7,.14,1.15,16.45],
   mobile:[['hero'],1,.06,1.11,2.12],
   weapons:[Array(5).fill('hero'),7.54,.79,1,38.4]
 }[kind]
 const weapons=kind==='weapons'
 const cam=new T.OrthographicCamera(-span/2,span/2,span/2/wide,-span/2/wide,.01,100)
 cam.position.set(0,center+22*Math.sin(tilt),22*Math.cos(tilt))
 cam.lookAt(0,center,0)
 const sun=new T.DirectionalLight(0xfff0de,1.68);sun.position.set(-4,7,4)
 scene.add(sun,new T.HemisphereLight(0xfffaf3,0xe7d6f9,1.49))
 const c=document.createElement('canvas');c.width=1024;c.height=512
 const ctx=c.getContext('2d'),gradient=ctx.createLinearGradient(0,0,0,512)
 gradient.addColorStop(0,weapons?'#081532':'#accde5')
 gradient.addColorStop(.56,weapons?'#17365a':'#e0f9f9')
 gradient.addColorStop(1,weapons?'#061426':'#a4cbdd')
 ctx.fillStyle=gradient;ctx.fillRect(0,0,1024,512)
 ctx.strokeStyle=weapons?'#97ceff19':'#ffffff59';ctx.lineWidth=1
 for(let j=-10;j<50;j++){
   ctx.beginPath();ctx.moveTo(j*34,0);ctx.lineTo(j*34+512/wide,512);ctx.stroke()
 }
 scene.background=new T.CanvasTexture(c);scene.background.colorSpace=T.SRGBColorSpace
 const fx=effects(scene)
 names.forEach((name,i)=>{
   const actor=g.actor(name),x=(i-(names.length-1)/2)*spacing
   scene.add(actor.root)
   const o={x,z:0,angle:kind==='hero'||kind==='guide'?[0,.77,Math.PI][i]:kind==='mobile'?.29:kind==='back'?Math.PI:kind==='blades'?[.25,-.31,-.83][i]:0,
     sword:weapons?i:kind==='blades'?[2,3,4][i]:0,expression:kind==='faces'?i:kind==='mobile'?1:0,combo:1,slash:weapons?.084:0}
   if(kind==='motion')Object.assign(o,[{walk:1.4},{slash:.08,combo:3},{roll:.23},{guard:.25},{flash:.07},{cast:.5}][i],{expression:undefined})
   actor.pose(o,1.21);actor.root.position.y=0
   if(name==='hero'&&!weapons&&kind!=='motion'&&kind!=='blades')actor.joint.ArmR.children.at(-1).visible=false
   if(weapons){fx.arc(o,blades[i].color);scene.children.at(-1).position.y=1.18}
 })
 fx.step(.132)
 document.getElementById('hud').hidden=true
 document.getElementById('veil').hidden=true
 document.getElementById('vfx').hidden=true
 document.getElementById('notice').className=''
 g.mode='review'
 g.display.draw(.016,scene,cam)
}
