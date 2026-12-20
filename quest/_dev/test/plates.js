import * as T from 'three'
import {links} from '../src/skeleton.js'
import {strideLength} from '../src/motion.js'
import {stature} from '../src/cutout.js'
import {effects} from '../src/combat.js'

const {PI,cos,sin}=Math
const V=(...args)=>new T.Vector3(...args)
export function overlay(ctx,actor,cam,w,h){
 const points={},edges=[]
 function add(key,q){
   const p=q.project(cam)
   points[key]=[(p.x+1)*w*.5,(1-p.y)*h*.5]
 }
 if(actor.projected){
   for(const [key,p] of Object.entries(actor.projected))add(key,actor.paper.localToWorld(p.clone()))
   edges.push(...links)
 }else{
   const main=actor.joint[''],box=new T.Box3().setFromBufferAttribute(main.geometry.attributes.position)
   const c=box.getCenter(V()),top=c.clone(),base=c.clone()
   top.y=box.max.y;base.y=box.min.y
   for(const [k,p] of Object.entries({center:c.clone(),top,base}))add(k,main.localToWorld(p))
   edges.push(['top','center'],['center','base'])
   for(const [key,m] of Object.entries(actor.joint)){
     if(!key)continue
     const p=new T.Box3().setFromBufferAttribute(m.geometry.attributes.position).getCenter(V())
     add(key,m.getWorldPosition(V()));add(key+'Tip',m.localToWorld(p.multiplyScalar(1.74)))
     edges.push(['center',key],[key,key+'Tip'])
   }
 }
 ctx.fillStyle='rgba(9,29,46,.42)';ctx.fillRect(0,0,w,h)
 ctx.lineCap='round'
 for(const [a,b] of edges){
   ctx.beginPath();ctx.moveTo(...points[a]);ctx.lineTo(...points[b])
   ctx.lineWidth=4.7;ctx.strokeStyle='#0a233f';ctx.stroke()
   ctx.lineWidth=2.35;ctx.strokeStyle=b.endsWith('R')?'#ffad54':b.endsWith('L')?'#49ffe0':'#fff8be';ctx.stroke()
 }
 for(const q of Object.values(points)){
   ctx.beginPath();ctx.arc(...q,3,0,2*PI)
   ctx.fillStyle='#fff';ctx.fill();ctx.lineWidth=1.3;ctx.strokeStyle='#112d4c';ctx.stroke()
 }
}

export function plate(g,tag){
 const [type,view]=tag.split('_'),game=type==='pc'||type==='phone'
 const enemy=type==='enemy'||type==='boss',boss=type==='boss'
 const kind=game?view:type
 const slash=kind.startsWith('slash'),roll=kind==='roll'
 const npc=['sage','smith','fellow'].includes(kind)
 const name=enemy?(boss?'tyrant':view):npc?(kind==='fellow'?'fellow0':kind):'hero'
 const w=game?type==='pc'?768:390:336,h=game?type==='pc'?432:844:324
 const canvas=document.createElement('canvas')
 canvas.width=w*12;canvas.height=2*h+36
 const ctx=canvas.getContext('2d')
 const raw=document.getElementById('view'),a=game?g.hero:g.actor(name)
 const scene=game?g.universe:new T.Scene()
 const combat=kind==='combo'||slash
 const span=boss?7.42:enemy?(name==='bat'||name==='drone'?4.19:name==='wolf'?3.83:3.31):slash?4.29:npc?3.19:roll?2.89:3.03
 const width=span*innerWidth/innerHeight
 const cam=game?g.cam:new T.OrthographicCamera(-width/2,width/2,span/2,-span/2,.01,100)
 const angle=game?PI:enemy?.71:view==='front'?0:view==='back'?PI:view==='left'?-PI/2:
    view==='side'||view==='right'||npc||kind==='startstop'||kind==='fall'?PI/2:kind==='shout'?0:kind==='idle'?-.39:.77
 if(!game){
   const sun=new T.DirectionalLight(0xffe7ce,1.62);sun.position.set(3,6,5)
   scene.add(a.root,sun,new T.HemisphereLight(0xfffaf7,0xb7d8ff,1.84))
   cam.rotation.set(roll?0:enemy?-.108:view==='back'&&slash?-.268:slash?-.112:-.045,0,0)
   cam.position.set(0,span*.399,0).addScaledVector(V(0,0,1).applyQuaternion(cam.quaternion),30)
 }else{
   g.display.reset()
   for(const o of g.foes)o.actor.root.visible=false
 }
 const fx=game?effects(g.scene):null
 const speed=kind==='walk'?2:5.6
 const period=strideLength(speed,stature[name]||2.08)/speed
 const interval=kind==='walk'||kind==='run'?period/12:kind==='combo'?.75/12:roll?.449/11:slash?.397/11:
   npc?.105:kind==='startstop'?.065:kind==='idle'?.36:kind==='hit'?.031:kind==='fall'?.045:enemy?(boss?.155:.151):.05
 let x=0,z=37,t=-.8,trail
 function step(target){
   const dt=target-t
   t=target
   const rate=kind==='walk'||kind==='run'?speed:kind==='startstop'&&t>=.02&&t<.48?5.6:
     npc?(t<.575?2:5.6):roll&&t>=0?11:enemy&&t<.58?boss?4.8:2.88:0
   x+=rate*dt*sin(angle);z+=rate*dt*cos(angle)
   const p={x,z,angle,sword:0,guard:combat||kind==='idle'&&t>1.84,blinkOffset:.3}
   if(t>=0){
     if(combat){
       const j=slash?+type.at(-1):1+Math.floor(t/.25),age=slash?t:t-(j-1)*.25
       p.slash=Math.max(0,.25-age);p.combo=j;p.recovery=p.slash?0:Math.max(0,.352-age)
       if(!slash&&j>1)p.previousCombo=j-1
       if(game&&p.slash<=.15){
         if(!trail||trail.combo!==j){trail={combo:j,cursor:0};fx.arc(p,trail)}
         trail.cursor=trail.visibleUntil=Math.min(1,(.15-p.slash)/.125)
       }
     }
     if(kind==='cast'||kind==='shout'){p.cast=Math.max(0,.52-t);p.shout=kind==='shout'}
     if(kind==='hit'){p.flash=Math.max(0,.1-t);p.hitAngle=angle+PI}
     if(kind==='fall'){p.dead=1.8-t;p.fall=Math.min(1,t*2.8)}
     if(roll)p.roll=.45-t
   }
   if(enemy){
     const wind=boss?.9:['bat','drone'].includes(name)?.58:.54
     const elapsed=t-.58-wind,q=Math.max(0,Math.min(1,elapsed/.415))
     Object.assign(p,{hp:1,walk:t<.58?(t+1)*(boss?7.104:11):0,travel:angle,wind:t>=.58?Math.max(0,-elapsed):0,windLength:wind,
       swing:boss&&elapsed>=0?Math.max(0,.5-elapsed):0,state:elapsed>=0&&q<1&&!boss?'leap':t>=.58&&elapsed<0?'ready':'idle',
       timer:.415-elapsed,lift:boss?0:sin(q*PI)*(['bat','drone'].includes(name)?-.45:.73)})
   }
   a.pose(p,t+2)
   if(!game)a.root.position.set(slash?0:kind==='fall'?-.46:kind==='run'&&view==='side'?.24:0,0,0)
   else{
     fx.step(dt);g.world.camera(cam,p,PI,.41,false,false,dt||.016)
     g.world.lightScene({...g.p,...p},cam,t+2,false,0,0)
   }
 }
 for(let i=0;i<12;i++){
   const target=i*interval
   while(t+1/120<target-.000001)step(t+1/120)
   step(target)
   if(!game){
     const bg=document.createElement('canvas');bg.width=540;bg.height=520
     const c=bg.getContext('2d'),grad=c.createLinearGradient(0,0,0,520)
     grad.addColorStop(0,i%2?'#c0dce7':'#cee5ed');grad.addColorStop(.804,'#fff5df');grad.addColorStop(1,'#bcd5db')
     c.fillStyle=grad;c.fillRect(0,0,540,520)
     c.fillStyle='#9aafa6';c.fillRect(0,520*(.5+.399*cos(cam.rotation.x)),540,2)
     scene.background=new T.CanvasTexture(bg);scene.background.colorSpace=T.SRGBColorSpace
   }
   g.display.draw(interval,scene,cam)
   const x=i*w
   ctx.save();ctx.translate(x,0)
   ctx.imageSmoothingQuality='high'
   ctx.drawImage(raw,0,0,w,h)
   ctx.translate(0,h)
   ctx.drawImage(raw,0,0,w,h)
   overlay(ctx,a,cam,w,h)
   ctx.fillStyle=i%2?'#0c2b40':'#13384d';ctx.fillRect(0,h,w,36)
   ctx.fillStyle='#5cf4dd';ctx.font='bold 17px Consolas';ctx.textAlign='left'
   ctx.fillText(String(i+1).padStart(2,'0'),16,h+24)
   ctx.fillStyle='#fff4d5';ctx.textAlign='right';ctx.fillText(Math.round(target*1000)+' ms',w-16,h+24)
   ctx.restore()
   if(!game)scene.background.dispose()
 }
 return canvas.toDataURL()
}
