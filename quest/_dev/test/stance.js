import * as T from 'three'
import {overlay} from './plates.js'
import {strideLength} from '../src/motion.js'
import {effects} from '../src/combat.js'
const {PI,cos,sin}=Math
const V=(...args)=>new T.Vector3(...args)

export function plate(g,tag){
 const [label,view]=tag.split('_'),game=label==='pc'||label==='phone',phone=label==='phone'
 const kind=game?view:label,stance=kind==='stance',slash=kind.startsWith('slash'),combo=kind==='fight'
 const run=kind==='run'||kind==='fightmove',guard=kind==='fightmove'||slash||combo
 const w=game?phone?390:768:380,h=game?phone?844:432:366
 const zoom=game?(phone?426:288):0
 const canvas=document.createElement('canvas')
 canvas.width=w*12;canvas.height=2*h+zoom+36
 const ctx=canvas.getContext('2d')
 const raw=document.getElementById('view'),a=game?g.hero:g.actor('hero')
 const scene=game?g.universe:new T.Scene()
 const span=slash?4.47:run&&guard||stance?3.56:3.38
 const width=span*innerWidth/innerHeight
 const cam=game?g.cam:new T.OrthographicCamera(-width/2,width/2,span/2,-span/2,.01,100)
 let angle=game?PI:view==='front'?0:view==='back'?PI:view==='side'||slash?PI/2:kind==='cast'?1.01:kind==='hit'?1.23:-.59
 const foe=combo&&g.foes[0],fx=combo&&effects(g.scene)
 if(!game){
   const sun=new T.DirectionalLight(0xffe7ce,1.62);sun.position.set(3,6,5)
   scene.add(a.root,sun,new T.HemisphereLight(0xfffaf7,0xb7d8ff,1.84))
 }else{
   g.display.reset()
   for(const e of g.foes)e.actor.root.visible=e===foe
 }
 const speed=kind==='walk'?2:run?5.6:0
 const interval=speed?strideLength(speed,2.15)/speed/12:combo?.075:slash?.038:kind==='idle'?.33:kind==='hit'?.032:.046
 let x=0,z=game?37:-66,t=-.8,trail
 function step(target){
   const dt=target-t
   t=target
   x+=speed*dt*sin(angle);z+=speed*dt*cos(angle)
   const p={x,z,angle,sword:0,guard,blinkOffset:.3}
   const u=t-(combo?.074:0)
   if(t>=0){
     if((combo||slash)&&u>=0){
       const j=slash?+kind.at(-1):Math.min(3,1+Math.floor(u/.25)),age=slash?u:u-(j-1)*.25
       p.slash=Math.max(0,.25-age);p.combo=j;p.recovery=p.slash?0:Math.max(0,.352-age)
       if(combo&&j>1)p.previousCombo=j-1
       if(combo&&p.slash<=.15){
         if(!trail||trail.combo!==j){trail={combo:j,angle, cursor:0};fx.arc(p,trail)}
         trail.cursor=trail.visibleUntil=Math.min(1,(.15-p.slash)/.125)
       }
     }
     if(kind==='cast')p.cast=Math.max(0,.52-t)
     if(kind==='hit'){p.flash=t<.026?0:Math.max(0,.126-t);p.hitAngle=angle+PI}
   }
   a.pose(p,t+2)
   if(game){
     if(foe){
       const elapsed=u-.163
       const contact=elapsed<0?0:Math.max(0,1-(elapsed%.25)/.131)
       foe.actor.pose({...foe,x:-1.11,z:z-2.47-.09*(p.combo||0),angle:0,walk:0,flash:contact>.63?.069:0,
        squash:.18*contact,hitAngle:PI},t+2)
       fx.step(dt)
     }
     g.world.camera(cam,p,PI,.41,false,false,dt||.016)
     g.world.lightScene({...g.p,...p},cam,t+2,false,0,0)
   }
 }
 for(let i=0;i<12;i++){
   const target=i*interval
   if(stance){
     angle=[PI*.5,PI,0,PI,PI*.5,0][i>>1]
     a.pose({x:0,z:-66,angle,guard:!!(i%2),sword:0},10+i)
   }else{
     while(t+1/120<target-.000001)step(t+1/120)
     step(target)
   }
   if(!game){
     cam.rotation.set(stance?i<6?0:-.41:view==='back'?-.41:slash?-.112:-.045,0,0)
     const shift=slash?-.056:run&&view==='side'?guard?-.44:.41:view==='back'&&run?-.33:stance&&angle===PI*.5?-.39:kind==='cast'||kind==='hit'?-.18:0
     a.root.position.set(shift,0,0)
     cam.position.set(0,span*.389,0).addScaledVector(V(0,0,1).applyQuaternion(cam.quaternion),30)
     const bg=document.createElement('canvas');bg.width=540;bg.height=520
     const c=bg.getContext('2d'),grad=c.createLinearGradient(0,0,0,520)
     grad.addColorStop(0,i%2?'#bfdee8':'#d2e6ea');grad.addColorStop(.809,'#fff5df');grad.addColorStop(1,'#bcd5db')
     c.fillStyle=grad;c.fillRect(0,0,540,520)
     c.fillStyle='#9aafa6';c.fillRect(0,520*(.5+.389*cos(cam.rotation.x)),540,2)
     scene.background=new T.CanvasTexture(bg);scene.background.colorSpace=T.SRGBColorSpace
   }
   g.display.draw(interval,scene,cam)
   ctx.save();ctx.translate(i*w,0);ctx.beginPath();ctx.rect(0,0,w,canvas.height);ctx.clip()
   ctx.imageSmoothingQuality='high'
   ctx.drawImage(raw,0,0,w,h)
   ctx.translate(0,h)
   if(game){
     const mid=a.paper.localToWorld(a.projected.chest.clone()).project(cam)
     const sx=Math.min(.5,Math.max(0,.25+.5*mid.x))
     const sy=Math.min(1-zoom/(2*h),Math.max(0,(1-mid.y)*.5-zoom/(4*h)))
     ctx.drawImage(raw,raw.width*sx,raw.height*sy,raw.width*.5,raw.height*zoom/(2*h),0,0,w,zoom)
     ctx.fillStyle='#5cf4dd';ctx.fillRect(0,0,w,2);ctx.translate(0,zoom)
   }
   ctx.drawImage(raw,0,0,w,h)
   overlay(ctx,a,cam,w,h)
   ctx.fillStyle=i%2?'#0c2b40':'#13384d';ctx.fillRect(0,h,w,36)
   ctx.fillStyle='#5cf4dd';ctx.font='bold 17px Consolas';ctx.textAlign='left'
   ctx.fillText(String(i+1).padStart(2,'0'),16,h+24)
   ctx.fillStyle='#fff4d5';ctx.textAlign='right'
   if(stance)ctx.font='bold 16px Malgun Gothic'
   ctx.fillText(stance?['옆','뒤','앞','뒤','옆','앞'][i>>1]+'　'+(i%2?'전투':'평소')+'　'+(i<6?'0':'0.41')+' rad':Math.round(target*1000)+' ms',w-16,h+24)
   ctx.restore()
   if(!game)scene.background.dispose()
 }
 if(fx)fx.step(1)
 return canvas.toDataURL()
}
