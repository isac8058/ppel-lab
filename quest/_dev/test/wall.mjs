import {buildWorld} from '../src/world.js'
import * as T from 'three'
let ok=true
for(const index of [0,-1,1,2,3,4]){
 const w=buildWorld(false,index)
 const o={x:0,z:66,stage:3,zone:index,books:[index],defeated:[]}
 w.sync?.(o)
 if(index===0){
 for(let j=0;j<1400;j++) w.move(o,0,-.1)
 const safe=o.z>=-49.5
 console.log('Energy straight walk from shrine, five enemies alive, z',o.z.toFixed(2),'arena excluded',safe?'PASS':'FAIL')
 ok&&=safe
 const rock=new T.Matrix4(),q=new T.Vector3(),scale=new T.Vector3()
 let near=Infinity
 w.scene.traverse(m=>{
 if(!m.isInstancedMesh||m.geometry.type!=='DodecahedronGeometry')return
 for(let i=0;i<m.count;i++){
 m.getMatrixAt(i,rock);rock.decompose(q,new T.Quaternion(),scale)
 if(Math.abs(q.z)>47||scale.y<1.9||scale.x<2.99||scale.z<3.99)continue
 const pos=m.geometry.attributes.position
 for(let j=0;j<pos.count;j++)near=Math.min(near,Math.abs(q.fromBufferAttribute(pos,j).applyMatrix4(rock).x))
 }
 })
 console.log('Roadside rock nearest projected x',near.toFixed(2))
 }
 if(index<0){o.x=5;o.z=54;for(let j=0;j<35;j++)w.move(o,0,-.1)}
 else {o.z=0;w.move(o,0,-90)}
 const safe=index<0?o.z>52:o.z>=-49.5
 console.log(index<0?'Village fence':'Locked arena '+index,'z',o.z.toFixed(2),safe?'PASS':'FAIL')
 ok&&=safe
}
if(!ok)process.exitCode=1
