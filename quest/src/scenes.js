import {label,flash} from './lettering.js'
import * as T from 'three'
import {config} from './config.js'
import {interact} from './quests.js'
import {comic,rush} from './ink.js'
import {laboratory,workshop} from './studio.js'

const {cos,sin,PI}=Math
const ease=(v,a=0,b=1)=>T.MathUtils.smoothstep(v,a,b)
function context(canvas){
 const ratio=Math.min(1.75,devicePixelRatio),w=innerWidth,h=innerHeight
 if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){
   canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio)
 }
 const c=canvas.getContext('2d')
 c.setTransform(ratio,0,0,ratio,0,0);c.clearRect(0,0,w,h);c.save()
 return c
}
// Preserve the aspect ratio and keep the subject inside portrait screens.
function backdrop(c,img,focusX,focusY,zoom,opacity=1,panorama=false){
 if(!img?.complete||!img.naturalWidth||opacity<=0)return
 const w=innerWidth,h=innerHeight
 const wide=panorama&&w>1.4*h
 const k=Math.max(w/img.naturalWidth,h*(wide?.855:1)/img.naturalHeight)*zoom
 const W=img.naturalWidth*k,H=img.naturalHeight*k
 c.save();c.globalAlpha=opacity
 c.drawImage(img,(w-W)*focusX,Math.min(0,h-H)*focusY,W,H)
 if(H<h){
   const fade=c.createLinearGradient(0,H-h*.152,0,H-1)
   fade.addColorStop(0,'#07152500');fade.addColorStop(1,'#071525')
   c.fillStyle=fade;c.fillRect(0,H-h*.152,w,h)
 }
 c.restore()
}
function square(g,kind,u,dt,c){
 const {cam,p}=g,w=innerWidth,h=innerHeight,t=u*5
 const opening=kind==='intro',sky=kind==='contact'
 g.ceremony=!opening
 g.hero.pose(opening?{...p,surprise:true}:p,t);g.life(p,t,1,false)
 for(const a of g.team)a.actor.root.visible=false
 if(!opening){
   g.hero.root.position.set(-.72,0,71.5);g.hero.root.rotation.y=PI
   g.sage.pose({x:.86,z:69.97,angle:-.55,cast:1},t)
   g.team.forEach((a,i)=>{
     a.actor.root.visible=true
     const x=(i-3)*1.34
     a.actor.pose({x,z:66.47+.024*x*x,angle:-x*.16,cast:ease(u,.55,.7)},t)
   })
 }
 const small=w<h
 if(opening){
   const d=1-ease(u,.54,1)
   cam.position.set(5*d,4.5+d*18,82.45+d*5)
   cam.lookAt(g.scene.localToWorld(new T.Vector3(0,1.3,73-d*9)))
 }else if(sky){
   cam.position.set(0,4+u*9,79)
   cam.lookAt(g.scene.localToWorld(new T.Vector3(0,4+u*21,56)))
 }else{
   const d=1-ease(u,.1,.9)
   cam.position.set(.5,3.73+d*13,78+d*8+(small?8:0))
   cam.lookAt(g.scene.localToWorld(new T.Vector3(0,1.28,69)))
 }
 g.world.lightScene(p,cam,t,false,1);g.display.draw(dt)
 if(opening)return
 if(sky){
   const image=g.director.art('newworld_sky')
   backdrop(c,image,small?.698:.5,.41,1.09-.09*ease(u,0,.93),ease(u,.06,.52),true)
   const y=h*(.53+.23*u),s=ease(u,0,.55)
   const grad=c.createLinearGradient(0,0,0,h)
   grad.addColorStop(0,'#0d2865b9');grad.addColorStop(.8,'#06204332');grad.addColorStop(1,'#102038b3')
   c.fillStyle=grad;c.fillRect(0,0,w,h)
   c.save();c.translate(w*.5,y);c.scale(s,s)
   c.shadowColor='#ffdb65';c.shadowBlur=14
   for(let j=0;j<26;j++){
     const d=((j+u*6)%26)/26,base=d*d*h*.39
     c.fillStyle='rgba(255,229,141,'+(.28+d*.52)+')'
     c.fillRect(-w*d*.39,base,w*d*.78,1+base*.079)
   }
   c.restore()
   for(let i=0;i<126;i++){
     const x=(sin(i*97)*.5+.5)*w,y=(cos(i*81)*.5+.5)*h
     const size=1.36+sin(i+u*15)
     c.fillStyle='#fff1a2';c.fillRect(x-size,y,size*2,1.2);c.fillRect(x,y-size,1.2,size*2)
   }
   const el=document.querySelector('.cinema .email')
   if(el)el.style.transform='translateY('+(-h*.67*(1-ease(u,.035,.78)))+'px)'
 }else{
   const endX=w*.5,endY=h*.49
   c.save()
   for(let i=0;i<5;i++){
     const start=(i+.5)*w/5,color=['#ffab47','#8ceaff','#8affae','#ffcb51','#ff94cb'][i]
     c.shadowColor=color;c.shadowBlur=17;c.strokeStyle=color
     for(let j=0;j<4;j++){
       c.beginPath();c.lineWidth=j===0?7:1.7
       for(let k=0;k<=90;k++){
         const v=k/90
         if(v>ease(u,.01,.46))break
         c.lineTo(start+(endX-start)*v+Math.sin(v*6+j+u*6)*j*6,v*endY-h*.21*(1-v)+j*3)
       }
       c.globalAlpha=1-ease(u,.47,.73);c.stroke()
     }
   }
   c.restore()
   flash(c,.53*Math.max(0,1-Math.abs(u-.478)*14))
   if(u>.54){
     const v=ease(u,.54,.91),size=Math.min(w*.27,h*.23)
     c.translate(w*(.545-.048*v),h*(.52+.117*v));c.rotate(.2-.29*v);c.scale(.56+.47*v,.56+.47*v)
     c.shadowColor='#ffdb5b';c.shadowBlur=19;c.fillStyle='#fff0c0'
     c.fillRect(-size/2,-size*.31,size,size*.62)
     c.strokeStyle='#a87c43';c.lineWidth=2;c.strokeRect(-size*.46,-size*.27,size*.92,size*.54)
     c.fillStyle='#203d51';c.textAlign='center';c.font='bold '+size*.18+'px Georgia';c.fillText('PPEL',0,size*.02)
     c.beginPath();c.arc(0,size*.147,size*.063,0,PI*2);c.fillStyle='#a72934';c.fill()
   }
 }
}
export function director(g){
 let current,burstAge=0,spell,charged
 const vfx=document.createElement('canvas');vfx.id='vfx';vfx.hidden=true
 document.getElementById('view').after(vfx)
 // Only request art on the way into a scene. Nothing waits on a download.
 const images=new Map()
 function art(key){
   const path=config.art[key]
   if(!path)return null
   if(!images.has(path)){
     const img=new Image()
     img.decoding='async'
     img.src=path
     images.set(path,img)
   }
   return images.get(path)
 }
 function run(kind,length,done,index=0,html=''){
   if(current)return
   g.ui.panel(kind+' cinema','<canvas id="stage"></canvas>'+html+'<div class="skip">'+g.s.skip+'</div>')
   const canvas=document.getElementById('stage')
   current={kind,length,done,index,canvas,t:0,paint:kind==='intro'?laboratory(g):kind==='forge'?workshop(g,index):null}
   if(kind==='forge'||kind==='intro')g.sound.play('rise')
   if(kind==='skill')g.sound.play('rise',.55,1.56)
   vfx.hidden=true
   step(0)
 }
 function end(){
   const {done,kind}=current
   ;(g.sceneLog??=[]).push({kind,t:Math.min(current.t,current.length),full:current.t>=current.length})
   current=null;g.ceremony=false
   if(kind==='skill'){
     g.mode='play';g.sound.panel('play')
     document.getElementById('veil').hidden=true;document.getElementById('hud').hidden=false
   }
   done()
 }
 function clear(){
   burstAge=0;vfx.hidden=true;g.trail=0
   for(const {root,mat} of [...ghosts,...echoes]){g.scene.remove(root);root.geometry.dispose();mat.dispose()}
   ghosts.length=echoes.length=0
 }
 function skip(){
   if(current){
     if(current.kind==='contact')step(current.length)
     else end()
     return true
   }
   if(g.restoring&&g.mode==='play'){interact(g);return true}
   return false
 }
 function step(dt){
   const f=current,{kind,length,canvas,index}=f
   g.cutSeconds+=Math.min(dt,length-f.t);f.t+=dt
   const c=context(canvas),u=Math.min(1,f.t/length)
   if(kind==='skill')comic(c,g,index,u,art('manga_hero'))
   else if(kind==='forge')f.paint(u,dt,c)
   else if(kind==='intro'){
     const tall=innerWidth<innerHeight
     if(u<.585){
       f.paint(u,dt)
       const move=ease(u,0,.385)
       backdrop(c,art('intro_lab'),.52+move*.107,.56,1+.12*move,1-ease(u,.26,.383))
     }else{
       square(g,kind,u,dt,c)
       const approach=ease(u,.585,.937)
       backdrop(c,art('newworld_sky'),tall?.715-.045*approach:.49,.64,1+(tall?.25:.095)*approach,1-ease(u,.731,.89),true)
     }
     const size=Math.min(innerWidth*.041,innerHeight*.036)
     const veil=c.createLinearGradient(0,innerHeight*.747,0,innerHeight)
     veil.addColorStop(0,'#06152900');veil.addColorStop(.56,'#051327d9');veil.addColorStop(1,'#061529ed')
     c.fillStyle=veil;c.fillRect(0,innerHeight*.747,innerWidth,innerHeight*.253)
     const line=g.s.opening[u<.585?0:1]
     const words=line.split(' '),mid=Math.round(words.length/2)
     if(innerWidth<innerHeight){
       label(c,words.slice(0,mid).join(' '),.844,size)
       label(c,words.slice(mid).join(' '),.886,size)
     }else label(c,line,.89,size)
     flash(c,Math.max(0,1-Math.abs(u-.585)*15))
   }else square(g,kind,u,dt,c)
   c.restore()
   if(u>=1)end()
 }
 const ghosts=[],echoes=[]
 function afterimage(){
   for(let j=0;j<3;j++){
     const paper=g.hero.paper
     const mat=new T.MeshBasicMaterial({map:paper.material.map,color:0x46bfff,side:T.DoubleSide,transparent:true,opacity:.45,depthWrite:false,blending:T.AdditiveBlending})
     const root=new T.Mesh(paper.geometry.clone(),mat)
     root.quaternion.copy(g.cam.quaternion)
     root.position.copy(g.hero.root.position)
     root.frustumCulled=false
     g.scene.add(root);ghosts.push({root,mat,j})
   }
 }
 // One picture of the hero stays behind and fades.
 function echo(color,time=.5){
   const paper=g.hero.paper
   const mat=new T.MeshBasicMaterial({map:paper.material.map,color,side:T.DoubleSide,transparent:true,opacity:.8,depthWrite:false,blending:T.AdditiveBlending})
   const root=new T.Mesh(paper.geometry.clone(),mat)
   paper.updateWorldMatrix(true,false)
   root.applyMatrix4(g.scene.matrixWorld.clone().invert().multiply(paper.matrixWorld))
   root.frustumCulled=false
   g.scene.add(root);echoes.push({root,mat,time,total:time})
 }
 function effects(dt){
   for(let i=echoes.length-1;i>=0;i--){
     const e=echoes[i];e.time-=dt;e.mat.opacity=.8*Math.max(0,e.time/e.total)
     if(e.time<=0){g.scene.remove(e.root);e.root.geometry.dispose();e.mat.dispose();echoes.splice(i,1)}
   }
   if(g.trail>0){
     g.trail=Math.max(0,g.trail-dt)
     for(const {root,mat,j} of ghosts){
       if(.4-g.trail<j*.091)root.position.copy(g.hero.root.position)
       root.quaternion.copy(g.cam.quaternion)
       mat.opacity=g.trail*.95
       if(!g.trail){g.scene.remove(root);root.geometry.dispose();mat.dispose()}
     }
     if(!g.trail)ghosts.length=0
   }
   vfx.hidden=!burstAge
   if(vfx.hidden)return
   const c=context(vfx)
   rush(c,spell,burstAge,charged)
   burstAge+=dt/(charged?1.78:1.45)
   if(burstAge>=1)burstAge=0
   c.restore()
 }
 return {art,afterimage,echo,run,skip,step,effects,clear,get active(){return !!current},get progress(){return current?current.t/current.length:0},
  burst(i,strong){burstAge=.001;spell=i;charged=strong;g.fx.cast(i,Number(strong)||0,g.p)}}
}
