import * as T from 'three'
import {height} from '../src/world.js'
const {PI,sin,cos}=Math

export function strip(g,tag){
 const angle={right:PI/2,left:-PI/2,back:PI,front:0}[tag]
 const h=innerHeight,w=innerWidth,unit=112
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-w/2/unit,w/2/unit,h/2/unit,-h/2/unit,.01,100)
 camera.position.set(0,1.045,-38)
 scene.add(new T.HemisphereLight(0xfffaf7,0xc5dfff,2.5))
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h
 const ctx=canvas.getContext('2d')
 for(let i=0;i<8;i++){
   const x=i*w/8,t=.448*i/7
   const a=g.actor('hero')
   a.pose({x:0,z:53,angle,sword:0},0)
   a.pose({x:11*t*sin(angle),z:53+11*t*cos(angle),angle,sword:0,roll:.45-t},t)
   a.root.position.set((i-3.5)*w/8/unit,0,-66)
   scene.add(a.root)
   const grad=ctx.createLinearGradient(0,0,0,h)
   grad.addColorStop(0,i%2?'#d8eaf4':'#c9e1ef')
   grad.addColorStop(.843,'#fff7e2');grad.addColorStop(1,'#c1d8de')
   ctx.fillStyle=grad;ctx.fillRect(x,0,w/8,h)
   ctx.fillStyle='#94b2ad';ctx.fillRect(x,285,w/8,1)
   ctx.fillStyle=i%2?'#10364a':'#1a465a';ctx.fillRect(x,h-39,w/8,39)
   ctx.textAlign='center';ctx.font='bold 17px Consolas';ctx.fillStyle='#f4e7c9'
   ctx.fillText(Math.round(t*1000)+' ms',x+w/16,h-14)
 }
 scene.background=new T.CanvasTexture(canvas);scene.background.colorSpace=T.SRGBColorSpace
 g.display.draw(1/60,scene,camera)
}

// Independent of the pose solver. Read the WebP at native resolution and
// project its exposed alpha pixels through each displayed quad in world space.
function boundaryReader(image){
 const canvas=document.createElement('canvas'),cache=new Map()
 const W=canvas.width=image.width,H=canvas.height=image.height
 const ctx=canvas.getContext('2d')
 ctx.drawImage(image,0,0)
 const rgba=ctx.getImageData(0,0,W,H).data
 const solid=(x,y)=>rgba[(y*W+x)*4+3]>=92
 return (uv,j)=>{
   const u=uv.getX(j)*W,v=(1-uv.getY(j))*H
   const du=uv.getX(j+1)*W-u,dv=(1-uv.getY(j+3))*H-v
   const id=[u,v,du,dv].join()
   if(!cache.has(id)){
     const result=[]
     for(let y=Math.floor(v+dv);y<v;y++){
       for(let x=Math.floor(Math.min(u,u+du));x<Math.max(u,u+du);x++){
         if(!solid(x,y))continue
         if(solid(x+1,y)&&solid(x-1,y)&&solid(x,y+1)&&solid(x,y-1))continue
         const a=(x+.5-u)/du,b=(y+.5-v)/dv
         if(a>=0&&a<=1&&b>=0&&b<=1)result.push(a,b)
       }
     }
     if(!result.length)throw Error('Empty layer')
     cache.set(id,new Float32Array(result))
   }
   return cache.get(id)
 }
}

export function measure(g){
 const a=g.actor('hero'),paper=a.paper,geo=paper.geometry
 const {position,uv}=geo.attributes,read=boundaryReader(paper.material.map.image)
 const camera=new T.PerspectiveCamera(),v=()=>new T.Vector3()
 const origin=v(),x=v(),y=v(),norm=v(),toward=v()
 const stats={samples:0,quads:0,normalDegrees:0,gapCm:0,left:0,right:0,reflections:0,over:0}
 const vertex=(p,i)=>p.fromBufferAttribute(position,i).applyMatrix4(paper.matrixWorld)
 const roads=g.p.zone<0?[65,36]:[-66,33]
 for(const start of roads)for(const pitch of [-.11,.18,.41,.82,1.22])for(let i=0;i<16;i++){
   const yaw=i*PI/8,angle=yaw+.34
   let last,hand,travel=0
   for(let frame=0;frame<=54;frame++){
     const t=Math.min(.45-1e-8,frame/120),wobble=.021*sin(frame*.71)
     camera.rotation.set(-pitch,.34+wobble,.014*cos(frame),'YXZ')
     toward.set(0,0,1).applyQuaternion(camera.quaternion)
     const o={x:11*t*sin(angle),z:start+11*t*cos(angle),angle,sword:0,roll:.45-t}
     a.pose(o,t);a.root.billboard(camera);a.root.updateMatrixWorld()
     if(a.blade.visible)throw Error('Exposed sword')
     const {start:first,count}=geo.drawRange
     let gap=Infinity
     for(let k=first;k<first+count;k+=6){
       const j=geo.index.getX(k)
       vertex(origin,j)
       vertex(x,j+1).sub(origin);vertex(y,j+3).sub(origin)
       norm.crossVectors(x,y)
       if(norm.length()<.001)throw Error('Collapsed drawing')
       const angle=norm.angleTo(toward)*180/PI
       stats.normalDegrees=Math.max(stats.normalDegrees,angle)
       stats.quads++
       const points=read(uv,j)
       for(let n=0;n<points.length;n+=2){
         const f=points[n],b=points[n+1]
         const px=origin.x+x.x*f+y.x*b,pz=origin.z+x.z*f+y.z*b
         gap=Math.min(gap,origin.y+x.y*f+y.y*b-height(px,pz))
       }
       const sign=Math.sign(uv.getX(j+1)-uv.getX(j))
       if(hand&&sign!==hand)stats.reflections++
       hand=sign
       // The cape is the first side layer. Track the return to its original orientation.
       if(k===first&&(i===4||i===12)){
         const theta=Math.atan2(position.getY(j+1)-position.getY(j),position.getX(j+1)-position.getX(j))
         if(last!==undefined)travel+=Math.atan2(sin(theta-last),cos(theta-last))
         last=theta
       }
     }
     stats.samples++
     stats.gapCm=Math.max(stats.gapCm,100*Math.abs(gap))
     if(Math.abs(gap)>=.03)stats.over++
   }
   if(i===4||i===12){
     const turn=travel/(2*PI)
     if(Math.abs(turn-(i===4?-1:1))>.001)throw Error('Wrong spin '+turn)
     stats[i===4?'right':'left']++
   }
   a.pose({x:0,z:start,angle,sword:0,roll:0},.45);a.root.billboard(camera)
   if(!a.blade.visible||geo.drawRange.start!==0)throw Error('Did not recover')
 }
 return stats
}
