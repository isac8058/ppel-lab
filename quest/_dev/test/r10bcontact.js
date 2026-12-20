import * as T from 'three'
import * as gear from '../src/scabbard.js'
const {abs,max,min,hypot,sqrt}=Math,V=(...p)=>new T.Vector3(...p)
const vec=V(),tmp=V()
const keep=(r,k,v)=>r[k]=min(r[k]??Infinity,v)
const peak=(r,k,v)=>r[k]=max(r[k]??-Infinity,v)
// Historical render modules have no cross sections. They only supply stills and gait.
const sections=gear.section?[0,1,2,3,4].map(gear.section):null
let skin
export function calibrate(views){skin=views}
export function torso(frame,sheath,tier,out){
 const {J,twist,vertical}=frame,{pelvis,neck}=J
 const v=neck.clone().sub(pelvis),len=hypot(v.y,v.z)
 const up=V(0,v.y/len,v.z/len),back=V(0,up.z,-up.y)
 const inv=sheath.rotation.clone().invert()
 const sweep=sections[tier]
 const unit=2.15/911*(1-.10*abs(Math.sin(twist)))/sqrt(vertical)
 for(const [h,left] of skin[1].body){
   if(h<0||h>268)continue
   const p=pelvis.clone().addScaledVector(v,h/268).addScaledVector(back,-left*unit)
   p.sub(sheath.grip).applyQuaternion(inv)
   if(p.y<sweep[0][0]||p.y>sweep.at(-1)[0])continue
   const j=sweep.findIndex(q=>q[0]>=p.y)
   if(j<=0)continue
   const [a,l,w,d]=sweep[j-1],[b,L,W,D]=sweep[j],k=(p.y-a)/(b-a)
   if(abs(p.x-l-k*(L-l))<=w+k*(W-w)){
     const gap=-p.z-d-k*(D-d)
     keep(out,'torso',gap);peak(out,'gap',gap)
     if(gap===out.torso)out.tight=h
     if(gap===out.gap)out.far=h
   }
 }
}
// Horizontal sections from the two views include the outer hair tips.
// The top nod is applied about the painted neck pivot.
export function head(out,frame,anchor,points){
 const {J,headPitch,lagSide,hair,vertical}=frame
 const c=Math.cos(headPitch-hair*.59),s=Math.sin(headPitch-hair*.59)
 const base=J.neck,u=2.15*1.12/911,v=u*(1+.25*hair),width=u/sqrt(vertical)
 for(const p of points){
   vec.copy(p).applyQuaternion(anchor.rotation).sub(tmp.copy(base).sub(anchor.grip))
   const z=vec.z*c-vec.y*s,y=vec.y*c+vec.z*s
   if(y<-.20||y>1.04)continue
   const row=skin[1].h0[max(0,min(skin[1].h0.length-1,Math.round(322.5-y/v)))]
   const front=skin[0].h0[max(0,min(skin[0].h0.length-1,Math.round(322.5-y/v)))]
   const rz=width*(row[2]-row[1])*.5,mid=width*(row[2]+row[1])*.5
   const rx=width*(front[2]-front[1])*.5
   const x=vec.x+lagSide*.72*y-(front[2]+front[1])*width*.5
   const n=hypot(x/rx,(z-mid)/rz)
   const dist=(n-1)*min(rx,rz)
   const h=max(dist,-.01-y,y-.854)
   if(h<(out.head??100)){out.head=h;out.hpt=p.toArray().map(x=>+x.toFixed(3))}
 }
}

const samples=new WeakMap()
function vertices(mesh,n){
 if(samples.has(mesh.geometry))return samples.get(mesh.geometry)
 const p=mesh.geometry.attributes.position
 const pts=Array.from({length:n||p.count},(_,i)=>V().fromBufferAttribute(p,i))
 samples.set(mesh.geometry,pts)
 return pts
}
export function contactGaps(a,tier){
 const f=a.frame,{blade:b}=f
 const blade=a.blade.getObjectByName('sword'+tier)
 const shell={},edge={}
 torso(f,b.sheath,tier,shell)
 head(shell,f,b.sheath,vertices(a.sheath,a.sheath.geometry.userData.housing))
 head(edge,f,b,vertices(blade))
 return {back:shell.torso,head:min(shell.head,edge.head),shell:min(shell.torso,shell.head),edge:edge.head,gap:shell.gap}
}
