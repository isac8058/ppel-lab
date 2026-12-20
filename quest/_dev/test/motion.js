import * as T from 'three'
import {halfArc,point,reach,strideLength} from '../src/motion.js'
import {stature} from '../src/cutout.js'
import {height} from '../src/world.js'
import {effects} from '../src/combat.js'
const {sin,cos,PI}=Math,rad=180/PI
const vec=()=>new T.Vector3()
function caption(ctx,x,y,w,t,n){
 ctx.fillStyle=n%2?'#113547':'#193f50';ctx.fillRect(x,y,w,48)
 ctx.textAlign='center';ctx.fillStyle='#8affeb';ctx.font='bold 18px Consolas'
 ctx.fillText(String(n+1).padStart(2,'0'),x+w/2-12-t.length*10,y+30)
 ctx.fillStyle='#fff1c5';ctx.font='bold 18px Malgun Gothic'
 ctx.fillText(t,x+w/2+16,y+30)
}
function light(scene){
 const sun=new T.DirectionalLight(0xffe4c8,1.67)
 sun.position.set(2,5,4)
 scene.add(sun,new T.HemisphereLight(0xfffaf7,0xb7d8ff,1.85))
}
export function strip(g,tag){
 const name=tag==='fellow'?'fellow0':tag==='sage'||tag==='smith'?tag:'hero'
 const angle=tag==='back'||tag==='roll'?PI:tag==='front'?0:PI*.5
 const slot=innerWidth/8,h=innerHeight,span=3.22,width=span*innerWidth/h
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-width/2,width/2,span/2,-span/2,.01,100)
 cam.position.set(0,1.54,35);cam.lookAt(0,0,0)
 light(scene)
 const canvas=document.createElement('canvas');canvas.width=innerWidth;canvas.height=h
 const c=canvas.getContext('2d')
 for(let i=0;i<8;i++){
   const q=g.actor(name)
   const speed=tag==='fellow'?7.6:5.6,cycle=strideLength(speed,stature[name]||2.08)
   for(let k=0;k<=64+8*i;k++){
     const d=cycle*k/64
     q.pose({x:d*sin(angle),z:65+d*cos(angle),angle,sword:0,roll:tag==='roll'?.45*(1-i/8):0},d/speed)
   }
   q.root.position.set((i-3.5)*width/8-(name==='hero'&&tag==='side'?.19:0),-1.10,0);scene.add(q.root)
   const grad=c.createLinearGradient(0,0,0,h)
   grad.addColorStop(0,i%2?'#d2e9f0':'#bfdae9');grad.addColorStop(.77,'#fff6de');grad.addColorStop(1,'#afcdd9')
   c.fillStyle=grad;c.fillRect(i*slot,0,slot,h)
   c.fillStyle='#a8b8ac';c.fillRect(i*slot,h*.841,slot,1)
   caption(c,i*slot,h-44,slot,(i*12.5)+' %',i)
 }
 scene.background=new T.CanvasTexture(canvas);scene.background.colorSpace=T.SRGBColorSpace
 g.display.draw(1/60,scene,cam)
}
function tip(a,tier){
 return a.blade.localToWorld(point(tier))
}
export function combos(g,tag){
 const top=tag==='top',w=innerWidth,h=innerHeight
 document.getElementById('lineup')?.remove()
 const canvas=document.createElement('canvas');canvas.width=w*3;canvas.height=h
 canvas.id='lineup';canvas.style='position:absolute;top:0;left:0;z-index:100000'
 const c=canvas.getContext('2d')
 const player={...g.p,x:0,z:37,angle:PI,sword:1,stage:3}
 for(let i=0;i<3;i++){
   const combo=i+1,a=halfArc(combo),R=reach(combo,false),x=i*w
   const scene=top?new T.Scene():g.scene
   const actor=g.actor('hero'),fx=effects(scene)
   scene.add(actor.root)
   const cam=top?new T.OrthographicCamera(-4.6,4.6,4.6*h/w,-4.6*h/w,.01,90):g.cam
   if(top){
     light(scene)
     scene.background=new T.Color(0x0c2540)
     cam.position.set(0,12,35.85);cam.up.set(0,0,-1);cam.lookAt(0,0,35.85)
     const grid=new T.GridHelper(40,40,0x305068,0x213d56);grid.position.z=37;grid.position.y=-1
     scene.add(grid)
     const sector=new T.Mesh(new T.CircleGeometry(R,88,PI/2-a,2*a),
       new T.MeshBasicMaterial({color:0x106577,transparent:true,opacity:.54,depthWrite:false}))
     sector.rotation.x=-PI/2;sector.position.set(0,-.85,37);scene.add(sector)
   }else{
     g.hero.root.visible=false
     g.world.camera(cam,player,PI,.41,false,false,.016)
     g.world.lightScene(player,cam,1.5,false,0,0)
   }
   const p={...player,combo},stroke={cursor:top?1:[.86,.82,.87][i]}
   const path=[]
   for(let j=0;j<=64;j++){
     p.slash=.15-.125*j/64
     actor.pose(p,1+j/512);actor.root.billboard(cam);actor.root.updateMatrixWorld()
     path.push(tip(actor,p.sword))
   }
   fx.arc(p,stroke);fx.step(.09)
   if(top){
     const line=(points,color)=>{
       const geo=new T.BufferGeometry().setFromPoints(points)
       scene.add(new T.Line(geo,new T.LineBasicMaterial({color})))
     }
     line([new T.Vector3(0,-.6,37),new T.Vector3(0,-.6,37-R)],0x82d5cc)
     const arc=path.map((_,j)=>new T.Vector3(R*sin(a*(j/32-1)),-.7,37-R*cos(a*(j/32-1))))
     line([new T.Vector3(0,-.7,37),...arc,new T.Vector3(0,-.7,37)],0x81fff0)
     const color=new T.Color(0xffbd46).multiplyScalar(2.2)
     line(path.map(v=>v.setY(3)),color)
     for(let k=0;k<path.length;k+=4){
       const mark=new T.Mesh(new T.SphereGeometry(k===0?.081:.043,10,8),new T.MeshBasicMaterial({color}))
       mark.position.copy(path[k]);scene.add(mark)
     }
     const arrow=new T.Mesh(new T.ConeGeometry(.115,.33,8),new T.MeshBasicMaterial({color}))
     arrow.position.copy(path[64]);arrow.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),path[64].clone().sub(path[62]).normalize())
     scene.add(arrow)
   }
   if(!top)actor.pose({...p,slash:.15-.125*stroke.cursor},1.16)
   g.display.draw(1/60,top?scene:g.universe,cam)
   c.drawImage(document.getElementById('view'),x,0,w,h)
   caption(c,x,h-48,w,['오른쪽 위에서 왼쪽 아래로','왼쪽에서 오른쪽으로','앞을 크게 돌아 베기'][i],i)
   c.fillStyle='#113547';c.fillRect(x,0,2,h)
   scene.remove(actor.root);fx.step(1)
 }
 document.body.append(canvas)
}

// Reconstruct a UV landmark on the deformed triangles, including any
// interpolation over a grid cell. No access to the animation's contact flag.
export function sample(mesh,idx,x,y){
 const {attributes:{position,uv},index}=mesh.geometry
 const triangle=new T.Triangle(),v=vec().set(x,y,0),b=vec()
 for(let i=idx[0];i<idx[0]+idx[1];i+=3){
   const ids=[0,1,2].map(j=>index.getX(i+j))
   const points=ids.map(j=>vec().set(uv.getX(j),uv.getY(j),0))
   triangle.set(...points)
   if(!triangle.getBarycoord(v,b)||Math.min(b.x,b.y,b.z)<-1e-5)continue
   return ()=>{
     const q=vec()
     ids.forEach((id,k)=>q.addScaledVector(vec().fromBufferAttribute(position,id),b.getComponent(k)))
     return q.applyMatrix4(mesh.matrixWorld)
   }
 }
 throw Error('Unmapped sole')
}
async function steps(g,name,speed){
 const a=g.actor(name),cam=new T.PerspectiveCamera()
 const {size,views}=await (await fetch('./assets/art/cast/'+name+'.json')).json()
 const data=views[1],dt=1/120,stance=[],records=[],last=[],markers=[]
 let angle=0
 const yaw=PI,ux=sin(yaw),uz=cos(yaw)
 cam.rotation.set(-.16,yaw-PI/2,0,'YXZ')
 for(let i=0;i<840;i++){
   const t=i*dt,x=ux*speed*t,z=37+uz*speed*t
   a.pose({x,z,angle:yaw,sword:0},t);a.root.billboard(cam);a.root.updateMatrixWorld()
   if(i<60)continue
   for(let j=0;j<2;j++){
     if(!markers[j]){
       const [X,Y,,,cx,cy,U,V]=data.parts['leg'+j]
       const n=a.parts.legs[1]/2
       const pts=data.soles[j].map(([x,y])=>sample(a.paper,[j*n,n],(U+cx+x-X)/size[0],1-(V+cy+y-Y)/size[1]))
       pts.sort((a,b)=>a().y-b().y)
       // Select the UV markers on a flat landing. A fixed half second
       // can now catch the boot in the air with its toe pointing down.
       if(pts[0]().y-height(pts[0]().x,pts[0]().z)>.022)continue
       const base=pts.filter(q=>q().y<=pts[0]().y+.063)
       base.sort((a,b)=>(a().x-b().x)*ux+(a().z-b().z)*uz)
       markers[j]=[pts[0],base[0],base.at(-1)]
     }
     const [sole,heel,toe]=markers[j].map(f=>f())
     const d=toe.sub(heel)
     if(d.length()<.03)throw Error(name+' short sole baseline')
     angle=Math.max(angle,Math.abs(Math.atan2(d.x*uz-d.z*ux,d.x*ux+d.z*uz))*rad)
     if(sole.y-height(sole.x,sole.z)<.022){
       if(last[j])stance[j]+=100*Math.hypot(last[j].x-sole.x,last[j].z-sole.z)
       last[j]=sole
     }else{
       if(last[j]&&Number.isFinite(stance[j]))records.push(stance[j])
       stance[j]=0;last[j]=null
     }
   }
 }
 if(!records.length)throw Error('contact '+name+' '+records.length)
 return {name,count:records.length,mean:records.reduce((a,b)=>a+b)/records.length,max:Math.max(...records),angle}
}

// Intersect the actual blade triangles against the torso and both legs.
// Use bounds in blade coordinates, then test finite edges in both directions.
const ray=new T.Ray(),v=vec()
function pierces(p,q){
 for(let j=0;j<3;j++){
   ray.origin.copy(p[j]);ray.direction.subVectors(p[(j+1)%3],p[j])
   const length=ray.direction.lengthSq()
   ray.direction.normalize()
   if(length&&ray.intersectTriangle(...q,false,v)&&v.distanceToSquared(ray.origin)<=length)return true
 }
 return false
}
function triangles(mesh){
 const {index,attributes:{position}}=mesh.geometry,list=[]
 for(let i=0;i<(index?.count||position.count);i+=3){
   const pts=[0,1,2].map(j=>vec().fromBufferAttribute(position,index?index.getX(i+j):i+j))
   list.push({pts,box:new T.Box3().setFromPoints(pts)})
 }
 return list
}
export function collisionCheck(a,blade){
 const faces=triangles(blade),bounds=new T.Box3().setFromBufferAttribute(blade.geometry.attributes.position)
 const mesh=a.paper,{index,attributes:{position}}=mesh.geometry
 const pts=Array.from({length:position.count},vec),box=new T.Box3(),m=new T.Matrix4()
 return ()=>{
   m.copy(blade.matrixWorld).invert().multiply(mesh.matrixWorld)
   pts.forEach((p,j)=>p.fromBufferAttribute(position,j).applyMatrix4(m))
   for(const part of ['torso','legs']){
     const [first,n]=a.parts[part]
     for(let j=first;j<first+n;j+=3){
       const q=[pts[index.array[j]],pts[index.array[j+1]],pts[index.array[j+2]]]
       if(!box.setFromPoints(q).intersectsBox(bounds))continue
       for(const f of faces)if(f.box.intersectsBox(box)&&(pierces(q,f.pts)||pierces(f.pts,q)))return part
     }
   }
 }
}
export async function measure(g,detail=false){
 const stats=[]
 for(const name of ['hero','sage','smith','helper',...Array.from({length:7},(_,i)=>'fellow'+i)])
   stats.push(await steps(g,name,name.startsWith('fellow')?7.6:5.6))
 const cam=new T.PerspectiveCamera(),angles=[0,0,0],faults={},examples=[]
 let frames=0,hits=0
 for(let sword=0;sword<5;sword++){
   const a=g.actor('hero'),p={x:0,z:37,angle:0,sword}
   a.pose(p,0)
   const blade=a.blade.getObjectByName('sword'+sword),check=collisionCheck(a,blade)
   const attr=blade.geometry.attributes.position
   const edge=Array.from({length:attr.count},(_,i)=>vec().fromBufferAttribute(attr,i))
   const far=Math.max(...edge.map(v=>v.y))
   const end=new T.Box3().setFromPoints(edge.filter(v=>v.y>far-.00001)).getCenter(vec())
   for(let view=0;view<56;view++){
     cam.rotation.set(-[.41,.41,.41,.05,.65,1.15,1.32][Math.floor(view/8)],view*PI/4,0,'YXZ')
     for(let j=0;j<32;j++){
       a.pose({...p,previewStep:j*PI/16},j/120)
       a.root.billboard(cam);a.root.updateMatrixWorld()
       const part=check()
       if(part){if(examples.length<15)examples.push([sword,view,j]);hits++;faults['run '+sword+' '+part]=(faults['run '+sword+' '+part]||0)+1}
       frames++
     }
     for(const combo of [1,2,3]){
       const path=[]
       for(let i=-16;i<=36;i++){
         const t=i/160,slash=Math.max(0,.15-t),recovery=slash?0:Math.max(0,.252-t)
         a.pose({...p,combo,slash,recovery,previousCombo:view>=16?(combo+1)%3+1:0,previewStep:view>=8?.21*i:undefined},t+combo)
         a.root.billboard(cam);a.root.updateMatrixWorld()
         const q=end.clone().applyMatrix4(blade.matrixWorld).sub(a.root.position)
         if(i>=0&&i<=20)path.push(Math.atan2(q.x,q.z)*rad)
         const part=check()
         frames++
         if(part){
           hits++
           const tag=detail?[part,combo,view%8,Math.floor(view/8)].join('/'): [sword,part,combo].join('/')
           if(detail){const bucket=faults[tag]??=[];if(!bucket.includes(i))bucket.push(i)}else faults[tag]=(faults[tag]||0)+1
           if(examples.length<15)examples.push([part,view,combo,i])
         }
       }
       const mid=(Math.max(...path)+Math.min(...path))/2
       angles[combo-1]=Math.max(angles[combo-1],Math.abs(mid),Math.abs(path[10]))
     }
   }
 }
 return {stats,angles,frames,hits,faults,examples}
}
