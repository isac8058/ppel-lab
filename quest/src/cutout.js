import * as T from 'three'
import {height} from './world.js'

export const people=['hero','sage','smith','helper',...Array.from({length:7},(_,i)=>'fellow'+i)]
export const stature={hero:2.15,sage:2.52,smith:2.21,helper:1.95}
export async function loadCutout(name){
 const path='./assets/art/cast/'+name
 const [map,data]=await Promise.all([new T.TextureLoader().loadAsync(path+'.webp'),
   fetch(path+'.json').then(r=>{if(!r.ok)throw Error(path);return r.json()})])
 map.colorSpace=T.SRGBColorSpace
 return {map,...data}
}
const {sin,cos,PI}=Math
const limit=v=>Math.min(1,Math.max(0,v))

// One draw for all layers. The small depth interval keeps each outline
// intact when two people pass each other on a road.
export function cutout(name,{map,size,views},weapon){
 const hero=name==='hero',H=stature[name]||2.08
 const root=new T.Group(),body=new T.Group(),rig=new T.Group()
 const shadow=new T.Mesh(new T.CircleGeometry(.62,28),new T.MeshBasicMaterial({color:0x251831,opacity:.24,transparent:true,depthWrite:false}))
 shadow.rotation.x=-PI/2;shadow.position.y=.044
 root.add(body,shadow);body.add(rig)
 const geo=new T.BufferGeometry(),mat=new T.MeshBasicMaterial({map,fog:false,alphaTest:.36,side:T.DoubleSide})
 const pos=new T.BufferAttribute(new Float32Array(12*12),3).setUsage(T.DynamicDrawUsage)
 const uv=new T.BufferAttribute(new Float32Array(8*12),2).setUsage(T.DynamicDrawUsage)
 geo.setAttribute('position',pos);geo.setAttribute('uv',uv)
 geo.setIndex(Array.from({length:12},(_,i)=>[0,1,2,0,2,3].map(x=>x+4*i)).flat())
 const paper=new T.Mesh(geo,mat)
 paper.name=name;paper.frustumCulled=false;rig.add(paper)
 const sword=hero?weapon(rig):null
 const right=new T.Vector3(),head=new T.Object3D()
 rig.add(head)
 let state={sword:0},time=0,blinkOffset,count,mirror,scale,view=-1,expression=0
 function pose(o,t){
   state=o;time=t
   blinkOffset??=Math.abs(o.x)*.17
   root.position.set(o.x,height(o.x,o.z),o.z)
   root.rotation.y=o.angle||0
   if(hero)sword.equip(o,t)
 }
 function layer(p,dx=0,dy=0,angle=0,sx=1,sy=1){
   const [x,y,w,h,cx,cy,u,v]=p,c=cos(angle),s=sin(angle)
   for(let i=0;i<4;i++){
     const a=i===1||i===2?w:0,b=i>=2?h:0
     const X=(x+a-cx)*sx,Y=(y+b-cy)*sy
     pos.setXYZ(4*count+i,mirror*(cx+dx+c*X-s*Y)*scale,-(cy+dy+s*X+c*Y)*scale,count*.002)
     uv.setXY(4*count+i,(u+a)/size[0],1-(v+b)/size[1])
   }
   count++
 }
 // Render cameras and residents share local axes on all five roads.
 root.billboard=cam=>{
   body.quaternion.copy(root.quaternion).invert().multiply(cam.quaternion)
   right.set(1,0,0).applyQuaternion(cam.quaternion)
   const angle=root.rotation.y+Math.atan2(right.z,right.x),lateral=sin(angle),front=cos(angle)
   const side=Math.abs(lateral)>(view===1?.64:.73)
   view=side?1:front>0?0:2
   mirror=side&&lateral<0?-1:1
   const data=views[view],P=data.parts,o=state,t=time,h=data.height
   count=0;scale=H/h
   const walk=o.walk||0,stride=sin(walk),run=walk?(o.pace??1):0
   const lift=walk?Math.abs(stride):0,breath=sin(t*2.85+(o.x||0)*.56)
   const roll=o.roll?limit(1-o.roll/.45):0,tuck=sin(PI*roll)
   const guard=!!(o.guard||o.parry),pain=!!(o.flash||o.dead)
   const cast=o.cast?limit(o.cast*5):0,shout=cast&&o.shout
   const swing=o.swing?sin(PI*o.swing/.5):0
   const slash=o.slash&&!o.winding?limit(1-o.slash/.15):0
   const prep=o.winding?limit((.25-o.slash)*10):Math.max(0,1-slash*3)*Number(!!o.slash)
   const strike=sin(PI*slash),combo=o.combo||1,hand=view===2?1:0
   const dir=side?1:hand?1:-1
   const blink=(t+(o.blinkOffset??blinkOffset))%3.87<.126
   expression=o.expression??(pain?3:cast||o.parry||strike||swing?2:o.surprise?4:blink?5:o.smile?1:0)
   const lean=side?.106*run:0
   const twist=dir*((combo===2?-.12:.17)*strike-.095*prep+.093*swing+(guard?.09:0)-(pain?.19:0))
   const sway=h*(.009*breath+.016*stride*run+lean+twist)
   const bounce=h*(.008*breath-.046*lift*run+.044*prep+.074*Number(guard)+.047*strike-.035*cast+.076*tuck+.041*Number(pain)+.045*swing)
   // Transform the shoulder and neck sockets with the rib cage. In a
   // lunge the forearm rotates around the moved socket, not the rest pose.
   const hipX=sway*.19,hipY=bounce*.41,bend=1.43*(lean+twist)+.025*stride
   const wide=1+.08*prep,long=1-bounce/h*1.65
   const socketX=p=>hipX+p[4]*(cos(bend)*wide-1)-(p[5]-P.body[5])*sin(bend)*long
   const socketY=p=>hipY+p[4]*sin(bend)*wide+(p[5]-P.body[5])*(cos(bend)*long-1)
   const shoulderX=socketX(P.arm0),shoulderY=socketY(P.arm0)
   let bladeAngle=side?1.18:dir*.85
   function arm(j){
     const sign=j?1:-1
     let a=side?(j?.15:-.47)-sign*stride*run*.63:.025*sign*breath+.19*run*stride
     if(name==='smith'&&side)a=j?.14:-.05
     if(name==='sage')a=side?(j?0:-.31):.013*sign*breath
     if(side&&j&&['fellow0','fellow2','fellow4'].includes(name))a=-.12+.21*stride*run
     if(hero&&j===hand){
       if(side)a=-.64+stride*run*.52
       if(o.slash){
         const wind=[0,1.18,-.85,1.88][combo],hit=[0,-1.51,1.05,-1.08][combo]
         a=-dir*(wind*prep+hit*strike)
         if(side)a=.65*prep-[0,1.36,1.91,2.02][combo]*strike
         bladeAngle=dir*(.85+[0,-1.47,1.45,-.84][combo]*prep+[0,1.07,-2.34,1.18][combo]*strike)
         if(side)bladeAngle=1.15+1.26*prep+[0,.86,-.92,-.53][combo]*strike
       }
       if(guard){a=side?-1.64:dir*.97;bladeAngle=side?.22:-dir*.84}
       if(cast){a=side?-.51:-dir*cast*(shout?2.37:1.35);bladeAngle=dir*(shout?.27:.67)}
     }else if(guard)a=sign*.79
     else if(cast)a=-sign*cast*(shout?2.17:1.74)
     else if(swing)a+=sign*(j?.41:-1.46)*swing
     else a-=sign*(.46*strike+.16*prep)
     if(pain)a-=sign*.82
     if(name==='sage'&&j===(view===0?0:1))a*=.08
     if(roll)a=a*(1-tuck)+sign*.95*tuck
     const part=hero&&view===2?views[0].parts['arm'+j]:P['arm'+j]
     const dx=socketX(part),dy=socketY(part)
     a+=bend*.45
     layer(part,dx,dy,a,1,1+.067*strike)
     if(hero&&j===hand){
       const blade=sword.blade,[hx,hy]=data.hands[j]
       const X=hx-part[4],Y=(hy-part[5])*(1+.067*strike)
       const x=part[4]+dx+cos(a)*X-sin(a)*Y,y=part[5]+dy+sin(a)*X+cos(a)*Y
       blade.position.set(mirror*x*scale,-y*scale,.057)
       blade.rotation.set(.43+(view===2?.26:0)+strike*.23,0,-mirror*bladeAngle,'ZXY')
       blade.visible=!o.unarmed&&tuck<.23
     }
   }
   let floor=-Infinity
   for(let j=0;j<2;j++){
     const p=P['leg'+j],sg=j?1:-1
     const phase=sg*stride,step=Math.max(0,phase)*run
     const a=side?-(data.angle?.[j]||0)+phase*.78*run:sg*(-.066*run-.16*strike-.13*Number(guard))+.085*stride*run
     const kick=a+sg*.66*tuck
     const reach=-p[5],extension=side?1/Math.max(.82,cos(a+(data.angle?.[j]||0))):1
     const stretch=(1+hipY/reach-.33*step-.41*tuck)*extension
     layer(p,hipX,hipY,kick,1,stretch)
     for(const [x,y] of data.soles[j])floor=Math.max(floor,p[5]+hipY+sin(kick)*x+cos(kick)*stretch*y)
   }
   if(hero&&view===0)layer(views[2].parts.cape,shoulderX,shoulderY,.067*stride,1.07,1.05+.08*breath)
   if(P.cape&&side)layer(P.cape,shoulderX,shoulderY,.055*breath+.51*run+.12*stride+.39*strike,1.1+.13*run,1)
   if(side&&name!=='sage')arm(1)
   layer(P.body,hipX,hipY,bend,wide,long)
   if(!side||name==='sage')arm(1)
   arm(0)
   if(P.cape&&!side)layer(P.cape,shoulderX,shoulderY,.048*breath+.093*stride+.11*strike,1+.12*run,1-.23*run+.035*breath)
   const face=P['h'+expression]||P.h0
   const enlarge=name==='sage'?1.09:1.12
   const tilt=.029*sin(2.62*t)+.045*stride+.59*twist+.09*prep-.11*cast
   const nx=socketX(face)+.12*sway,ny=socketY(face)+8+.13*bounce
   layer(face,nx,ny,tilt,enlarge,enlarge)
   if(side&&(expression===5||expression===3)&&P.blink)layer(P.blink,nx,ny,tilt,enlarge,enlarge)
   head.position.set(mirror*nx*scale,(-face[1]-face[3]*.56-ny)*scale,0)
   rig.rotation.z=-mirror*roll*PI*2
   const sy=1-.31*tuck
   rig.scale.set(1-.12*tuck,sy,1)
   rig.position.set(H*.5*sy*sin(rig.rotation.z),H*.5*sy*(1-cos(rig.rotation.z))+.16*tuck+(o.lift||0)+(1-tuck)*(floor*scale+.018),0)
   shadow.scale.setScalar(1-.22*tuck)
   mat.color.setRGB(1,o.flash?.5:1,o.flash?.47:1)
   geo.setDrawRange(0,count*6)
   pos.needsUpdate=uv.needsUpdate=true
 }
 return {root,body,pose,paper,head,get tier(){return sword?.tier},get view(){return view},get expression(){return expression}}
}
