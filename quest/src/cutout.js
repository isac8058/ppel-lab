import * as T from 'three'
import {ease,mix,limit} from './motion.js'
import {skeleton,cuff} from './skeleton.js'
import {rollingPose,rollEdges,tuckSkeleton} from './roll.js'
import {tuckMount} from './scabbard.js'
import {height} from './world.js'

export const people=['hero','sage','smith','helper',...Array.from({length:7},(_,i)=>'fellow'+i)]
export const stature={hero:2.15,sage:2.52,smith:2.21,helper:1.95}
export async function loadCutout(name){
 const path='./assets/art/cast/'+name
 const [map,data]=await Promise.all([new T.TextureLoader().loadAsync(path+'.webp'),
   fetch(path+'.json').then(r=>{if(!r.ok)throw Error(path);return r.json()})])
 map.colorSpace=T.SRGBColorSpace
 if(name==='hero')rollEdges(map.image,data.views,data.size)
 return {map,...data}
}
const {sin,cos,PI,abs}=Math
const columns=8,rows=12,verts=(columns+1)*(rows+1),cellCount=columns*rows*6
const V=(...v)=>new T.Vector3(...v)
function grid(part,fn){
 const [x,y,w,h,cx,cy,u,v]=part,out=[]
 for(let b=0;b<=rows;b++)for(let a=0;a<=columns;a++){
   const X=w*a/columns,Y=h*b/rows
   out.push({...fn(x+X-cx,y+Y-cy,a/columns,b/rows),u:u+X,v:v+Y})
 }
 return out
}
function prepare(name,d,H){
 const unit=H/d.height,P=d.parts
 const legs=[],arms=[]
 for(const i of [0,1]){
   const r=-(d.angle?.[i]||0),c=cos(r),s=sin(r)
   const sole=d.soles[i].map(([x,y])=>[c*x-s*y,s*x+c*y])
   const len=Math.max(...sole.map(p=>p[1]))
   const base=sole.filter(p=>p[1]>.78*len).map(p=>p[0])
   const mid=(Math.min(...base)+Math.max(...base))*.5
   legs.push(grid(P['leg'+i],(x,y)=>{
     const z=s*x+c*y,l=(c*x-s*y-mid*limit(z/(len*.72)))*unit
     const edge=Math.min(.24,.14+.1*limit(z/len))
     return {offset:Math.max(-edge,Math.min(edge,l)),f:z/len}
   }))
   const [dx,dy]=cuff(d,i),L=Math.hypot(dx,dy)||1
   arms.push(grid(P['arm'+i],(x,y)=>{
     const f=(x*dx+y*dy)/(L*L),offset=(x*dy-y*dx)/L*unit
     return {f,offset}
   }))
 }
 const cape=P.cape&&grid(P.cape,(x,y,a,b)=>({x:x*unit,y:-y*unit,a,b}))
 return {legs,arms,cape}
}
// Retain a visible cuff when one of the links points almost directly into
// the lens. Endpoints (in particular the glove and sole) stay fixed.
function foreshorten(mid,a,b,sign){
 const len=p=>Math.hypot(p.x-mid.x,p.y-mid.y)
 const l=len(a),r=len(b),minL=.45*mid.distanceTo(a),minR=.45*mid.distanceTo(b)
 if(l>=minL&&r>=minR)return
 const x=b.x-a.x,y=b.y-a.y,d=Math.hypot(x,y)
 if(d<.001){mid.x+=sign*Math.max(minL,minR);return}
 const q=((mid.x-a.x)*x+(mid.y-a.y)*y)/d
 const h=((mid.y-a.y)*x-(mid.x-a.x)*y)/d
 const spread=Math.sqrt(Math.max(0,minL**2-q*q,minR**2-(d-q)**2))
 const offset=sign*(spread-Math.abs(h))
 mid.x-=offset*y/d;mid.y+=offset*x/d
}

export function cutout(name,{map,size,views},weapon){
 const hero=name==='hero',sage=name==='sage',smith=name==='smith',H=stature[name]||2.08
 const solve=skeleton(name,views,H),sheets=views.map(d=>prepare(name,d,H))
 const root=new T.Group(),body=new T.Group(),rig=new T.Group()
 const shadow=new T.Mesh(new T.CircleGeometry(.62,28),new T.MeshBasicMaterial({color:0x251831,opacity:.24,transparent:true,depthWrite:false}))
 shadow.rotation.x=-PI/2;shadow.position.y=.044
 root.add(body,shadow);body.add(rig)
 const geo=new T.BufferGeometry(),mat=new T.MeshBasicMaterial({map,fog:false,alphaTest:.36,side:T.DoubleSide})
 const grids=hero?5:4,first=grids*verts,start=grids*cellCount,N=first+4*12
 const pos=new T.BufferAttribute(new Float32Array(3*N),3).setUsage(T.DynamicDrawUsage)
 const uv=new T.BufferAttribute(new Float32Array(2*N),2).setUsage(T.DynamicDrawUsage)
 geo.setAttribute('position',pos);geo.setAttribute('uv',uv)
 const indices=[]
 for(let j=0;j<grids;j++)for(let b=0;b<rows;b++)for(let a=0;a<columns;a++){
   const i=j*verts+b*(columns+1)+a,k=i+columns+1
   indices.push(i,i+1,k+1,i,k+1,k)
 }
 for(let i=first;i<N;i+=4)indices.push(i,i+1,i+2,i,i+2,i+3)
 geo.setIndex(indices)
 const paper=new T.Mesh(geo,mat)
 paper.name=name;paper.frustumCulled=false;rig.add(paper)
 const sword=hero?weapon(body):null
 const right=V(),head=new T.Object3D(),inverse=new T.Quaternion()
 const parts={legs:[0,cellCount*2],torso:[start,6]}
 rig.add(head)
 const rollPose=hero&&rollingPose(views,size,geo,start,first,head)
 let state,time,blinkOffset,count,view=-1,expression=0,frame,projected,change=-1,fold=1
 function pose(o,t){
   state=o;time=t
   blinkOffset??=Math.abs(o.x)*.17
   frame=solve(o,t,Math.max(.01,root.scale.x))
   if(hero&&o.roll>0){tuckSkeleton(o,frame);tuckMount(o,frame,root.scale.x)}
   root.position.set(o.x,height(o.x,o.z),o.z)
   root.rotation.y=frame.g.heading+(o.whirl||0)
   shadow.position.x=frame.J.pelvis.x;shadow.position.z=frame.J.pelvis.z
   if(hero)sword.equip(o,t)
 }
 // A shared strip at the elbow or knee prevents the two halves from
 // separating. Fade the miter towards the middle of a tightly folded joint.
 function limb(slot,grid,A,B,C,D,flip,wide,leg,footAcross,open=0,boot,glove){
   const nx=B.x-A.x,ny=B.y-A.y,mx=C.x-B.x,my=C.y-B.y
   const l1=Math.hypot(nx,ny),l2=Math.hypot(mx,my)
   const ax=-ny/Math.max(l1,.0001),ay=nx/Math.max(l1,.0001)
   const bx=-my/Math.max(l2,.0001),by=mx/Math.max(l2,.0001)
   const k=1/Math.max(.91,Math.hypot(ax+bx,ay+by))
   const jx=(ax+bx)*k,jy=(ay+by)*k
   const joint=leg?.418:.5,end=leg?.824:1
   
   for(let i=0;i<grid.length;i++){
     const {f,offset,u,v}=grid[i],n=i+slot*verts
     const spread=open*ease((f-.73)/.24)
     const d=offset*flip*wide*(1+.12*spread)
     let x,y,z
     if(leg&&f>.60){
       const t=limit((f-.60)/.20)
       const l=f<.735?(f-joint)/(end-joint):1
       const h=(f-end)/(1-end)
       x=mix(B.x,C.x,l)+mix(bx*d,footAcross.x*offset,t)
       y=mix(B.y,C.y,l)+mix(by*d,footAcross.y*offset,t)
       z=mix(B.z,C.z,l)+footAcross.z*offset*t
       if(f>=.735){
         // Deform the ankle cuff above the boot, keeping the sole rigid.
         const lock=ease((f-.735)/.095)
         x+=h*(D.x-C.x)+(1-h)*lock*(boot.x-C.x)
         y+=h*(D.y-C.y)+(1-h)*lock*(boot.y-C.y)
         z+=h*(D.z-C.z)+(1-h)*lock*(boot.z-C.z)
       }
     }else{
       const upper=f<=joint,t=upper?f/joint:(f-joint)/(end-joint)
       const p=upper?A:B,q=upper?B:C
       const j=upper?ease((t-.53)/.47):1-ease(t/.49)
       const a=upper?ax:bx,b=upper?ay:by
       x=mix(p.x,q.x,t)+d*mix(a,jx,j)
       y=mix(p.y,q.y,t)+.017*spread+d*mix(b,jy,j)
       z=mix(p.z,q.z,t)
       if(glove&&!upper){
         const k=Math.max(0,Math.min(t/.62,(1-t)/.38))
         x+=k*glove.x;y+=k*glove.y;z+=k*glove.z
       }
     }
     pos.setXYZ(n,x,y,z);uv.setXY(n,u/size[0],1-v/size[1])
   }
 }
 function patch(p,base,angle,w,h,zSlope=0,offX=0,offY=0){
   const [x,y,W,H,cx,cy,u,v]=p,c=cos(angle),s=sin(angle)
   for(let i=0;i<4;i++){
     const a=i===1||i===2?W:0,b=i>=2?H:0
     const X=(x+a-cx+offX)*w,Y=-(y+b-cy+offY)*h
     const dy=s*X+c*Y
     pos.setXYZ(count+i,base.x+c*X-s*Y,base.y+dy,base.z+dy*zSlope)
     uv.setXY(count+i,(u+a)/size[0],1-(v+b)/size[1])
   }
   count+=4
 }
 root.billboard=cam=>{
   if(!state)return
   const o=state,t=time,{J,g}=frame
   body.quaternion.copy(root.quaternion).invert().multiply(cam.quaternion)
   inverse.copy(body.quaternion).invert()
   right.set(1,0,0).applyQuaternion(cam.quaternion)
   const angle=root.rotation.y+Math.atan2(right.z,right.x),lateral=sin(angle),front=cos(angle)
   const side=abs(lateral)>(view===1?.64:.73)
   const next=side?1:front>0?0:2
   if(view!==next&&view>=0&&!g.still&&!g.reset)change=t
   view=next
   fold=t>=change&&t<change+.08?1-.2*sin(PI*(t-change)/.08)**2:1
   const mirror=side&&lateral<0?-1:1
   const data=views[view],P=data.parts,mesh=sheets[view],unit=H/data.height
   const up=V(0,1,0).applyQuaternion(inverse)
   const project=p=>p.clone().applyQuaternion(inverse)
   const pitchY=Math.max(.76,up.y)
   const flat=p=>{
     const q=project(p)
     q.y+=(pitchY-up.y)*p.y-Math.max(0,pitchY-up.y-.06)*.74
     return q
   }
   const Q=projected={}
   for(const key in J)Q[key]=flat(J[key])
   if(hero&&o.roll>0){
     sword.blade.visible=false
     if(sword.sheath)sword.sheath.visible=false
     rig.position.set(0,0,0)
     const tuck=rollPose(root,cam,o,frame,Q)
     shadow.scale.setScalar(1-.16*tuck);shadow.material.opacity=.24
     mat.color.setRGB(1,1,1)
     return
   }
   if(hero)rollPose()
   const pain=!!(o.flash||o.dead),blink=(t+(o.blinkOffset??blinkOffset))%3.87<.126
   expression=o.expression??(pain?3:o.cast||o.slash||o.swing?2:o.surprise?4:blink?5:o.smile?1:0)
   for(const tag of ['R','L']){
     const sign=(tag==='R'?-1:1)*(view===2?-1:1)
     foreshorten(Q['elbow'+tag],Q['shoulder'+tag],Q['wrist'+tag],side?-mirror:sign)
     foreshorten(Q['knee'+tag],Q['hip'+tag],Q['ankle'+tag],side?mirror:sign)
   }
   const width=fold/Math.sqrt(frame.vertical)
   const spine=Q.neck.clone().sub(Q.pelvis),angleBody=-Math.atan2(spine.x,spine.y)
   const widthBody=width*(1-(.10+.12*frame.attack)*abs(sin(frame.twist)))
   // As a falling chest passes through the camera axis, retain the
   // thickness of the rib cage underneath the two shoulder seams.
   const torsoHeight=Math.max(unit*.4,Math.hypot(spine.x,spine.y)/(P.body[5]-P.h0[5]))
   const tiltZ=up.z/pitchY
   count=first
   patch(P.body,Q.pelvis,angleBody,unit*mirror*widthBody,torsoHeight,tiltZ)
   if(hero){
     const blade=sword.blade
     blade.position.copy(frame.blade.grip).applyQuaternion(inverse)
     blade.quaternion.copy(inverse).multiply(frame.blade.rotation)
     blade.visible=!o.unarmed&&!o.dead
     if(sword.sheath){
       const {sheath,out}=frame.blade
       sword.sheath.position.copy(sheath.grip).applyQuaternion(inverse)
       sword.sheath.quaternion.copy(inverse).multiply(sheath.rotation)
       sword.sheath.visible=blade.visible
       sword.sheath.aperture(out)
       blade.userData.lit.value=ease(out)
       blade.dust.visible=out>.4
     }
     const cloth=mesh.cape||sheets[2].cape
     const base=Q.neck.clone().lerp(Q.chest,.45)
     const wind=frame.flap,ripple=frame.wave
     for(let j=0;j<cloth.length;j++){
       const p=cloth[j],i=4*verts+j
       const a=side?1-p.a:p.b,k=a*a
       const billow=.079*sin(a*5-t*14)*wind+.08*ripple+.063*g.weight*sin(4*PI*g.cycle-1.59)
       let x,y
       if(side){
         const r=-.08+.83*wind+.25*frame.attack
         x=mirror*(p.x*cos(r)+p.y*sin(r)-.13*wind*k)
         y=p.y*cos(r)-p.x*sin(r)+billow*k
       }else{
         x=p.x*(width+.078*wind)+.24*frame.sway*a-.22*lateral*wind*k
         y=p.y*(1-.142*wind)+k*(.6*billow+.20*frame.shout)+.27*p.x*frame.sway
       }
       pos.setXYZ(i,base.x+x,base.y+y*pitchY,base.z+y*up.z+(view===2?.071:-.136)*(1+a))
       uv.setXY(i,p.u/size[0],1-p.v/size[1])
     }
   }
   for(let j=0;j<2;j++){
     const index=side?(mirror>0?j:1-j):view===2?1-j:j
     const tag=index?'L':'R',f=g.feet[index],near=side&&!j
     const hip=Q['hip'+tag],knee=Q['knee'+tag],ankle=project(J['ankle'+tag]),sole=project(f.sole)
     const axis=side?project(V(0,sin(f.rake),cos(f.rake))):project(V(view===2?-1:1,0,0))
     if(f.out)axis.applyAxisAngle(up,-f.out)
     const half=abs(lateral)
     if(side)axis.multiplyScalar(Math.min(1.13,1/Math.max(.1,half)))
     else axis.multiplyScalar(Math.min(1.11,1/abs(front)))
     const boot=project(V(0,f.heel,-.018*H/2.15)).add(sole)
     limb(j,mesh.legs[j],hip,knee,ankle,sole,mirror,width,true,axis,0,boot)
     const prop=sage&&j===(view===0?0:1)||smith&&j===(view===2?1:0)
     const armIndex=side&&(sage||smith)?(prop?0:1):index
     const key=armIndex?'L':'R',A=Q['shoulder'+key].clone(),B=Q['elbow'+key].clone(),C=Q['wrist'+key].clone()
     A.lerp(Q.chest,.18*frame.attack+(sage?.12*g.weight:0))
     if(side){
       const layer=(near?1:-1)*.153
       A.z=Q.chest.z+layer;B.z=mix(B.z,A.z,.73)
       if(!(hero&&!armIndex))C.z=mix(C.z,A.z,.66)
     }else{
       const depth=(B.z+C.z)*.5-Q.chest.z+tiltZ*(Q.chest.y-(B.y+C.y)*.5)
       A.z+=depth<0?-.033:.037
     }
     if(prop){
       const p=P['arm'+j],offset=side&&sage?.26:0
       if(sage){
         const ground=project(V(J.wristR.x,.017+g.feet[0].lift*.49,J.wristR.z))
         const staffX=side?Math.max(A.x*mirror+.075,ground.x*mirror):A.x*mirror
         A.x=mirror*(staffX-offset*.61)
         A.y=ground.y+(p[1]+p[3]-p[5]-5)*unit*pitchY
       }
       patch(p,A,mirror*(smith?-.52*frame.smithing-.115*g.stride:.038*g.stride),unit*mirror,unit*pitchY,tiltZ)
       for(let i=(2+j)*verts;i<(3+j)*verts;i++){pos.setXYZ(i,A.x,A.y,A.z);uv.setXY(i,0,0)}
     }else{
       const glove=hero&&!armIndex&&frame.blade.cuff?
         flat(frame.blade.cuff).sub(C.clone().lerp(B,.38)):null
       limb(2+j,mesh.arms[side&&hero?0:j],A,B,C,null,mirror,width,false,null,armIndex?frame.handOpen:0,null,glove)
     }
   }
   // Billboards rotate towards the camera. Keep their rear contour
   // in front of the actual pack, especially in a three-quarter view.
   if(hero&&!o.unarmed&&frame.blade.out<.42){
     const {sheath}=frame.blade
     const n=project(V(0,0,1).applyQuaternion(sheath.rotation))
     const start=project(sheath.grip).dot(n)-sheath.thickness-.012
     const amount=1-ease(frame.blade.out/.42)
     const along=V(0,0,Math.sign(n.z)/Math.max(.32,abs(n.z)))
     const shift=along.addScaledVector(n,1-along.dot(n))
     // Near a front or back view, correct depth alone so the painted
     // knee keeps the same silhouette on steep ground.
     const smooth=shift.clone().lerp(n,.65*(1-ease((abs(n.z)-.45)/.4)))
     const point=V()
     const bind=(i,k=1)=>{
       point.fromBufferAttribute(pos,i)
       const d=n.dot(point)-start
       if(d<=0)return
       point.addScaledVector(i<first?smooth:shift,-d*amount*k)
       pos.setXYZ(i,point.x,point.y,point.z)
     }
     for(let i=first;i<first+4;i++)bind(i)
     for(let j=0;j<2;j++)for(let i=0;i<verts;i++){
       const f=mesh.legs[j][i].f
       if(f<.71)bind(i+j*verts,1-ease((f-.47)/.24))
     }
   }
   if(hero&&frame.handOpen>.01){
     // Uncurl the glove using five narrow samples of the same painted
     // leather, layered behind the palm. No extra material or draw call.
     const open=frame.handOpen
     const palm=Q.wristL.clone()
     palm.y+=.024*open;palm.z-=.014
     const thumb=side?-mirror:view===2?1:-1
     const glove=[-42,-78,84,84,0,0,196,1326]
     for(let i=0;i<5;i++){
       const r=thumb*[.94,.33,.085,-.16,-.44][i]
       const h=[.116,.164,.18,.159,.13][i]
       patch(glove,palm,r,.053*open/84,h*open/84)
     }
   }
   const face=P['h'+expression]||P.h0
   const sizeHead=(sage?1.09:1.12)*unit
   const nod=-frame.headPitch*lateral-.72*frame.lagSide*front+frame.hair*.59
   const top=Q.neck.clone()
   top.z+=.104
   const hy=sizeHead*(1+.067*frame.shout+frame.hair*.25)*pitchY
   patch(face,top,nod,sizeHead*mirror*width,hy,tiltZ)
   if(side&&(expression===5||expression===3)&&P.blink){
     top.z+=.006;patch(P.blink,top,nod,sizeHead*mirror*width,hy,tiltZ)
   }
   head.position.copy(Q.head)
   rig.position.copy(up).multiplyScalar(o.lift||0)
   shadow.scale.setScalar(1-.29*limit(frame.air/.21))
   shadow.material.opacity=.24-.125*limit(frame.air/.21)
   mat.color.setRGB(1,o.flash?.5:1,o.flash?.47:1)
   geo.setDrawRange(0,start+(count-first)/4*6)
   pos.needsUpdate=uv.needsUpdate=true
 }
 return {root,body,pose,paper,head,parts,get blade(){return sword?.blade},get sheath(){return sword?.sheath},get gait(){return frame?.g},
   get frame(){return frame},get projected(){return projected},
   get tier(){return sword?.tier},get view(){return view},get expression(){return expression}}
}
