import {Vector3} from 'three'
import {creature} from '../src/creature.js'
import {shapes} from '../src/bodies.js'
import {readFileSync} from 'node:fs'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
for(const name of ['king','golem','mist','wraith','tyrant','decay','slime','drone','wolf','bat','mushroom']){
 const boss=shapes[name].length>1||['tyrant','mist'].includes(name)
 const model=boss?(await import('../src/bosses/'+name+'.js')).default():
   (await new GLTFLoader().parseAsync(new Uint8Array(readFileSync('./assets/models/'+name+'.glb')).buffer,'')).scene
 const joint={}
 model.traverse(m=>{if(m.isMesh)joint[m.name.slice(name.length)]=m})
 const step=creature(name,boss,model,joint,{scale:new Vector3(),material:{}})
 const scale=name==='wraith'?1.4:name==='golem'?1.2:1
 step({angle:0,state:name==='wraith'?'landed':'idle'},0,0)
 model.updateMatrixWorld(true)
 const points=[]
 const ranges={}
 for(const [key,m] of Object.entries(joint)){
   if(!m.visible||/^(Seal|Node|Halo|Orbit|Signal)/.test(key))continue
   const pos=m.geometry.attributes.position
   const pts=[]
   for(let j=0;j<pos.count;j++){
     const p=new Vector3().fromBufferAttribute(pos,j).applyMatrix4(m.matrixWorld).multiplyScalar(scale)
     if(p.y>=0&&p.y<=2.15)pts.push(p)
   }
   if(pts.length){
     points.push(...pts)
     ranges[key]=['x','z'].flatMap(k=>[Math.min(...pts.map(p=>p[k])),Math.max(...pts.map(p=>p[k]))]).map(x=>+x.toFixed(2))
   }
 }
 const diff=Array.from({length:72},(_,j)=>{
   const a=j*Math.PI/36,x=Math.sin(a),z=Math.cos(a)
   const edge=Math.max(...points.map(o=>x*o.x+z*o.z))
   return Math.max(...shapes[name].map(([i,k,r])=>x*i+z*k+r))-edge
 })
 console.log(name,ranges,'offset',Math.min(...diff).toFixed(3),Math.max(...diff).toFixed(3))
}
