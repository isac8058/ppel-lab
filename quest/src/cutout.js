import * as T from 'three'
import {walker,swordFrame,progress} from './motion.js'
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

// Sample the shins and boots separately. The diagonal leg in a side drawing
// is first straightened about its ankle. Only the upper leg bends with the knee.
const columns=8,rows=12,verts=(columns+1)*(rows+1)
function legGrid(data,j,unit){
 const [x,y,w,h,cx,cy,u,v]=data.parts['leg'+j]
 const angle=-(data.angle?.[j]||0),c=cos(angle),s=sin(angle)
 const rotate=([a,b])=>[(c*a-s*b)*unit,(s*a+c*b)*unit]
 const heel=data.soles[j].map(rotate)
 const length=Math.max(...heel.map(q=>q[1]))
 const base=heel.filter(q=>q[1]>length*.78).map(q=>q[0])
 const center=(Math.min(...base)+Math.max(...base))/2
 const grid=[]
 for(let b=0;b<=rows;b++)for(let a=0;a<=columns;a++){
   const X=w*a/columns,Y=h*b/rows
   const [r,d]=rotate([x+X-cx,y+Y-cy])
   const t=limit((length-d-.18)/(length-.18))
   // Fold the transparent top corners of each diagonal trouser leg back to
   // the hip. They must not protrude past the belt in the side view.
   const across=r-center*(1-t),extent=.245-.088*t
   const lateral=Math.sign(across)*Math.min(extent,Math.abs(across))
   grid.push({x:lateral,y:Math.min(length+.084,length-d),t,u:u+X,v:v+Y})
 }
 return {grid,length,hip:-cy*unit,sole:heel.find(q=>q[1]===length)[0]-center}
}

export function cutout(name,{map,size,views},weapon){
 const hero=name==='hero',H=stature[name]||2.08,step=walker(H)
 const root=new T.Group(),body=new T.Group(),rig=new T.Group()
 const shadow=new T.Mesh(new T.CircleGeometry(.62,28),new T.MeshBasicMaterial({color:0x251831,opacity:.24,transparent:true,depthWrite:false}))
 shadow.rotation.x=-PI/2;shadow.position.y=.044
 root.add(body,shadow);body.add(rig)
 const geo=new T.BufferGeometry(),mat=new T.MeshBasicMaterial({map,fog:false,alphaTest:.36,side:T.DoubleSide})
 const N=2*verts+4*12
 const pos=new T.BufferAttribute(new Float32Array(3*N),3).setUsage(T.DynamicDrawUsage)
 const uv=new T.BufferAttribute(new Float32Array(2*N),2).setUsage(T.DynamicDrawUsage)
 geo.setAttribute('position',pos);geo.setAttribute('uv',uv)
 const indices=[]
 for(let j=0;j<2;j++)for(let b=0;b<rows;b++)for(let a=0;a<columns;a++){
   const i=j*verts+b*(columns+1)+a,k=i+columns+1
   indices.push(i,i+1,k+1,i,k+1,k)
 }
 const legCount=indices.length
 for(let i=2*verts;i<N;i+=4)indices.push(i,i+1,i+2,i,i+2,i+3)
 geo.setIndex(indices)
 const paper=new T.Mesh(geo,mat)
 paper.name=name;paper.frustumCulled=false;rig.add(paper)
 const sword=hero?weapon(body):null
 const right=new T.Vector3(),head=new T.Object3D(),inverse=new T.Quaternion(),v3=new T.Vector3()
 const legs=views.map(data=>[0,1].map(j=>legGrid(data,j,H/data.height)))
 const parts={legs:[0,legCount]}
 rig.add(head)
 let state,time,blinkOffset,count,mirror,scale,view=-1,expression=0,gait,depth,compress,baseShift
 function pose(o,t){
   state=o;time=t
   blinkOffset??=Math.abs(o.x)*.17
   gait=step(o,t,root.scale.x)
   root.position.set(o.x,height(o.x,o.z),o.z)
   root.rotation.y=gait.heading
   if(hero)sword.equip(o,t)
 }
 function layer(p,dx=0,dy=0,angle=0,sx=1,sy=1){
   const [x,y,w,h,cx,cy,u,v]=p,c=cos(angle),s=sin(angle)
   for(let i=0;i<4;i++){
     const a=i===1||i===2?w:0,b=i>=2?h:0
     const X=(x+a-cx)*sx,Y=(y+b-cy)*sy
     const up=-(cy+dy+s*X+c*Y)*scale
     pos.setXYZ(count+i,mirror*(cx+dx+c*X-s*Y)*scale,up*compress-baseShift,up*depth+count*.002-verts*.004)
     uv.setXY(count+i,(u+a)/size[0],1-(v+b)/size[1])
   }
   count+=4
 }
 root.billboard=cam=>{
   if(!state)return
   body.quaternion.copy(root.quaternion).invert().multiply(cam.quaternion)
   inverse.copy(body.quaternion).invert()
   right.set(1,0,0).applyQuaternion(cam.quaternion)
   const angle=root.rotation.y+Math.atan2(right.z,right.x),lateral=sin(angle),front=cos(angle)
   const side=Math.abs(lateral)>(view===1?.64:.73)
   view=side?1:front>0?0:2
   mirror=side&&lateral<0?-1:1
   const data=views[view],P=data.parts,o=state,t=time,h=data.height
   count=2*verts;scale=H/h
   const {run,stride,pulse,weight}=gait
   const breath=sin(t*2.85+blinkOffset)
   const roll=o.roll?limit(1-o.roll/.45):0,tuck=sin(PI*roll)
   const pain=!!(o.flash||o.dead)
   const cast=o.cast?limit(o.cast*5):0,shout=cast&&o.shout
   const swing=o.swing?sin(PI*o.swing/.5):0
   const slash=o.contactPhase??(o.slash?progress(o.slash):0),combo=o.combo||1
   const strike=sin(PI*slash),prep=o.slash?limit((.25-o.slash)*10)*(1-slash):0
   const hand=view===2?1:0,dir=side||hand?1:-1
   const blink=(t+(o.blinkOffset??blinkOffset))%3.87<.126
   expression=o.expression??(pain?3:cast||strike||swing?2:o.surprise?4:blink?5:o.smile?1:0)
   const lean=side?.105*run+.021*weight:0
   const twist=dir*((combo===2?-.064:combo===1?.085:.13)*strike-.047*prep+.06*swing-(pain?.14:0))
   const hipX=side?h*(.017*weight+.036*strike):0
   const hipY=(-pulse+.05*prep+.034*strike-.05*cast+.11*tuck+.045*Number(pain)+.025*swing)/scale
   const bend=lean+twist,wide=1+.033*prep,long=1+.018*breath-.042*tuck
   const socketX=p=>hipX+p[4]*(cos(bend)*wide-1)-(p[5]-P.body[5])*sin(bend)*long
   const socketY=p=>hipY+p[4]*sin(bend)*wide+(p[5]-P.body[5])*(cos(bend)*long-1)
   const shoulderX=socketX(P.arm0),shoulderY=socketY(P.arm0)
   const up=v3.set(0,1,0).applyQuaternion(inverse)
   const pitchY=up.y
   depth=up.z;compress=Math.max(.76,pitchY)
   baseShift=Math.max(0,compress-pitchY-.06)*.74
   const frame=hero?swordFrame(o,gait,t):null
   if(hero){
     const blade=sword.blade
     blade.position.copy(frame.grip).applyQuaternion(inverse)
     blade.quaternion.copy(inverse).multiply(frame.rotation)
     blade.visible=!o.unarmed&&!roll
   }

   // Both the soles and their direction live on the ground in world space.
   // The texture is divided into strips so the knee can pass the planted foot.
   for(let j=0;j<2;j++){
     const index=side?(mirror===1?j:1-j):view===2?1-j:j
     const {grid,length,hip,sole}=legs[view][j],foot=gait.feet[index]
     const lane=(index?1:-1)*H*.073
     const fwd=foot.z*(1-tuck)
     const yaw=root.rotation.y,k=root.scale.x
     const X=lane+(side?0:view===2?-sole:sole),Z=fwd+(side?sole:0)
     const ground=(height(o.x+k*(X*cos(yaw)+Z*sin(yaw)),o.z+k*(Z*cos(yaw)-X*sin(yaw)))-height(o.x,o.z))/k
     const ankle=.014+foot.lift+ground+tuck*.23
     for(let i=0;i<grid.length;i++){
       const v=grid[i],a=v.t
       const y=ankle+v.y+a*(hip-hipY*scale-length-ankle)
       const z=fwd*(1-a)+a*hipX*scale+4*a*(1-a)*(.52*foot.lift+.10*tuck)
       const x=lane*(1-.14*a)
       v3.set(x+(side?0:view===2?-v.x:v.x),y,z+(side?v.x:0)).applyQuaternion(inverse)
       const n=j*verts+i
       // The thigh disappears under the lower hem as the knee rises.
       const seam=limit((a-.5)*2)
       const inset=Math.max(0,v3.z-y*depth+.02)*seam
       pos.setXYZ(n,v3.x,v3.y+Math.min(.06,Math.max(0,compress-pitchY))*y,v3.z-inset)
       uv.setXY(n,v.u/size[0],1-v.v/size[1])
     }
   }
   function arm(j){
     const sign=j?1:-1,part=P['arm'+j]
     const dx=socketX(part),dy=socketY(part)
     if(hero&&j===hand&&!roll){
       // Transform the drawing around the shoulder. The painted glove and the
       // centre of the 3D hilt share a single endpoint, including at high pitch.
       const target=sword.blade.position
       const [hx,hy]=data.hands[j],X=hx-part[4],Y=hy-part[5]
       const tx=target.x*mirror/scale-part[4]-dx,ty=-(target.y+baseShift)/scale/compress-part[5]-dy
       const a=Math.atan2(ty,tx)-Math.atan2(Y,X)
       const stretch=Math.hypot(tx,ty)/Math.hypot(X,Y)
       const [x,y,w,h,cx,cy,u,v]=part,len=Math.hypot(X,Y)
       const sx=mirror*(cx+dx)*scale,sy=-(cy+dy)*scale*compress
       for(let i=0;i<4;i++){
         const l=i===1||i===2?w:0,b=i>=2?h:0
         const A=x+l-cx,B=y+b-cy,f=(A*X+B*Y)/(len*len)
         const U=A+(stretch-1)*X*f,V=B+(stretch-1)*Y*f
         const dz=sy/compress*depth+.023
         pos.setXYZ(count+i,sx+mirror*scale*(cos(a)*U-sin(a)*V),sy-baseShift-scale*compress*(sin(a)*U+cos(a)*V),dz+(target.z-dz)*f)
         uv.setXY(count+i,(u+l)/size[0],1-(v+b)/size[1])
       }
       count+=4
       return
     }
     // The staff and hammer are inked into the wielding hand.
     const staff=name==='sage'&&j===(view===0?0:1)
     const hammer=name==='smith'&&j===(view===2?1:0)
     let a=side?(j?.16:-.45)+sign*stride*.57:sign*.015*breath
     let shorten=side?1:1-.105*Math.abs(stride)+.052*sign*stride
     if(staff){a=.039*stride;shorten=1}
     else if(hammer){a=(side?-.05:0)+.11*stride+(view===2?-1:1)*.39*swing;shorten=1}
     else if(cast)a=side?-(j?.65:1.48)*cast:-sign*cast*(shout?1.46:1.03)
     else if(swing)a+=sign*(j?.3:-.85)*swing
     else a-=sign*(.33*strike+.12*prep)
     if(pain)a-=sign*.45
     if(roll)a=a*(1-tuck)-sign*.67*tuck
     layer(part,dx,dy-(staff?.077*weight/scale:0),a+bend*.38,1,shorten)
     if(!side&&!staff&&!hammer){
       // Show the free arm passing forward and back in the frontal views too.
       for(let i=count-2;i<count;i++)pos.setZ(i,pos.getZ(i)-.18*sign*stride)
     }
   }
   if(hero&&view===0)layer(views[2].parts.cape,shoulderX,shoulderY,.045*stride,1.07,1.05+.043*breath)
   if(P.cape&&side)layer(P.cape,shoulderX,shoulderY,.055*breath+.51*run+.12*stride+.39*strike,1.1+.13*run,1)
   if(side&&name!=='sage')arm(1)
   parts.torso=[legCount+(count-2*verts)/4*6,6]
   layer(P.body,hipX,hipY,bend,wide,long)
   if(!side||name==='sage')arm(1)
   arm(0)
   if(P.cape&&!side)layer(P.cape,shoulderX,shoulderY,.034*breath+.043*stride+.08*strike,1+.09*run,1-.21*run+.035*breath)
   const face=P['h'+expression]||P.h0
   const enlarge=name==='sage'?1.09:1.12
   const tilt=.017*sin(2.62*t)+.42*twist+.05*prep-.087*cast
   const nx=socketX(face),ny=socketY(face)+8
   layer(face,nx,ny,tilt,enlarge,enlarge)
   if(side&&(expression===5||expression===3)&&P.blink)layer(P.blink,nx,ny,tilt,enlarge,enlarge)
   head.position.set(mirror*nx*scale,(-face[1]-face[3]*.56-ny)*scale,0)
   // Rotate around the local transverse axis, not around the screen normal.
   const spin=roll*PI*2
   rig.quaternion.setFromAxisAngle(v3.set(1,0,0).applyQuaternion(inverse),spin)
   const sy=1-.29*tuck
   rig.scale.set(1-.14*tuck,sy,1)
   const radius=H*.5*sy
   rig.position.set(0,radius*(1-cos(spin))+.13*tuck+(o.lift||0),-radius*sin(spin)).applyQuaternion(inverse)
   // At a quarter turn the head would be an edge-on card. Keep the
   // centres on their 3D orbit and open each drawing about its own centre.
   if(roll&&!side){
     const axis=v3.set(0,compress*sy,depth).applyQuaternion(rig.quaternion)
     const delta=Math.sign(axis.y||1)*Math.max(0,.61-Math.abs(axis.y))
     if(delta){
       const lift=new T.Vector3(0,delta/compress,0).applyQuaternion(rig.quaternion.clone().invert()).divide(rig.scale)
       for(let start=0;start<count;){
         const n=start<2*verts?verts:4
         let mean=0
         for(let j=start;j<start+n;j++)mean+=pos.getY(j)/n
         for(let j=start;j<start+n;j++){
           v3.fromBufferAttribute(pos,j).addScaledVector(lift,pos.getY(j)-mean)
           pos.setXYZ(j,v3.x,v3.y,v3.z)
         }
         start+=n
       }
     }
   }
   shadow.scale.setScalar(1-.22*tuck)
   mat.color.setRGB(1,o.flash?.5:1,o.flash?.47:1)
   geo.setDrawRange(0,legCount+(count-2*verts)/4*6)
   pos.needsUpdate=uv.needsUpdate=true
 }
 return {root,body,pose,paper,head,parts,get blade(){return sword?.blade},get gait(){return gait},
   get tier(){return sword?.tier},get view(){return view},get expression(){return expression}}
}
