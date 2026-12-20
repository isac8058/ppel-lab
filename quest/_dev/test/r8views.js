import * as T from 'three'
import {regions} from '../src/data/regions.js'
export async function draw(g,old){
 const r=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true})
 r.setSize(600,600)
 const scene=new T.Scene(),sun=new T.DirectionalLight(0xffe7d6,2.32)
 sun.position.set(3,6,4);scene.add(sun,new T.HemisphereLight(0xfaf8ff,0x947dc0,1.6))
 const cam=new T.OrthographicCamera(-6,6,6,-6,.1,80)
 const out={}
 for(let i=0;i<(old?5:6);i++){
   if(i===5)await g.actor.forFinal()
   else await g.actor.forLand(i,g.books)
   const k=regions[i]?.boss||'decay',a=g.actor(k)
   a.pose({z:0,x:0,angle:0,hp:100,boss:true,state:'idle',seal:0,order:[0,1,2,3,4],index:0,stageIndex:0},.64)
   a.body.scale.multiplyScalar(i===3?1.4:i===1?1.2:1)
   scene.add(a.body)
   const frames=out[k]=[]
   for(const [x,y,z] of [[0,0,1],[1,0,0],[0,0,-1],[.16,.41,1]]){
     const h=3.42
     cam.position.set(x*20,h+y*20,z*20);cam.lookAt(0,h,0)
     r.render(scene,cam);frames.push(r.domElement.toDataURL().split(',')[1])
     if(old)break
   }
   scene.remove(a.body)
 }
 r.dispose()
 return out
}
