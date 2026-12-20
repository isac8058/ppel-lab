import {readFileSync} from 'node:fs'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
globalThis.location=new URL(import.meta.url)
const {cutout}=await import('../src/cutout.js')
const {collisionCheck}=await import('./motion.js')
const {buildWorld}=await import('../src/world.js')
buildWorld(false,4)
const sheet=JSON.parse(readFileSync('assets/art/cast/hero.json'))
const cam=new T.PerspectiveCamera(),PI=Math.PI
let frames=0,hits=0
for(let sword=0;sword<5;sword++){
 const bytes=readFileSync('assets/models/sword'+sword+'.glb')
 const {scene}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')
 const blade=scene.getObjectByName('sword'+sword)
 const a=cutout('hero',{map:null,...sheet},body=>{body.add(scene);return {blade:scene,equip(){}}})
 const p={x:0,z:37,angle:0,sword}
 a.pose(p,0)
 const check=collisionCheck(a,blade)
 for(let view=0;view<56;view++){
   cam.rotation.set(-[.41,.41,.41,.05,.65,1.15,1.32][Math.floor(view/8)],view*PI/4,0,'YXZ')
   for(let j=0;j<32;j++){
     a.pose({...p,previewStep:j*PI/16},j/120)
     a.root.billboard(cam);a.root.updateMatrixWorld()
     const part=check()
     if(part){hits++;if(hits<10)console.log(sword,view,j,part)}
     frames++
   }
 }
}
console.log(frames,hits)
if(hits)process.exitCode=1
