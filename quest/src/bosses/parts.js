import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// One vertex painted mesh for each rigid joint. Local +Z faces the hero.
export function sculpt(name,paint){
 const root=new T.Group(),v=(x,y,z)=>new T.Vector3(x,y,z)
 let parts,origin
 function joint(id,x,y,z,fn){
   parts=[];origin=v(x,y,z)
   fn()
   const m=new T.Mesh(mergeGeometries(parts))
   m.name=name+id;m.position.copy(origin);root.add(m)
 }
 function put(shape,c,x,y,z,rz=0,rx=0,ry=0,aim){
   const a=shape.index?shape.toNonIndexed():shape
   a.deleteAttribute('uv')
   if(aim)a.applyQuaternion(new T.Quaternion().setFromUnitVectors(v(0,1,0),aim))
   else a.rotateX(rx).rotateZ(rz).rotateY(ry)
   a.translate(x-origin.x,y-origin.y,z-origin.z);a.computeVertexNormals()
   const col=new T.Color(c),buf=new Float32Array(a.attributes.position.count*3)
   for(let i=0;i<buf.length;i+=3)col.toArray(buf,i)
   a.setAttribute('color',new T.BufferAttribute(buf,3));parts.push(a)
 }
 const box=(c,x,y,z,w,h,d,...r)=>put(new T.BoxGeometry(w,h,d),c,x,y,z,...r)
 const gem=(c,x,y,z,w,h,d,...r)=>put(new T.OctahedronGeometry().scale(w,h,d),c,x,y,z,...r)
 const oval=(c,x,y,z,w,h,d,...r)=>put(new T.SphereGeometry(1,12,7).scale(w,h,d),c,x,y,z,...r)
 const cone=(c,x,y,z,top,base,h,n=8,...r)=>put(new T.CylinderGeometry(top,base,h,n),c,x,y,z,...r)
 const ring=(c,x,y,z,r,w,rx=0,ry=0,rz=0,arc=Math.PI*2)=>put(new T.TorusGeometry(r,w,6,36,arc),c,x,y,z,rz,rx,ry)
 function bar(c,a,b,r,t=r,n=6){
   const d=v(...b).sub(v(...a)),p=v(...a).addScaledVector(d,.5)
   put(new T.CylinderGeometry(t,r,d.length(),n),c,p.x,p.y,p.z,0,0,0,d.normalize())
 }
 const both=f=>{for(const s of [-1,1])f(s,s>0?'L':'R')}
 paint({box,gem,oval,ring,cone,bar,joint,both,ink:0x191629,gold:0xffc06c,light:0xfff1bc})
 return root
}
