import * as T from 'three'
import {power} from './player.js'
import {blades} from './items.js'
import {flash,label} from './lettering.js'
const {sin,cos,PI}=Math,ease=T.MathUtils.smoothstep
function studio(col){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(38,innerWidth/innerHeight,.05,80)
 scene.background=new T.Color(col)
 const sun=new T.DirectionalLight(0xffe2b5,2.4)
 sun.position.set(2,5,4)
 scene.add(sun,new T.HemisphereLight(0xfff6ed,0x7084a5,1.84))
 function mesh(geo,col,x,y,z,emission=0){
   const mat=new T.MeshStandardMaterial({color:col,roughness:.52,metalness:.17,emissive:col,emissiveIntensity:emission})
   const m=new T.Mesh(geo,mat);scene.add(m);m.position.set(x,y,z);return m
 }
 const box=(x,y,z,w,h,d,col,e)=>mesh(new T.BoxGeometry(w,h,d),col,x,y,z,e)
 return {scene,camera,mesh,box}
}
export function laboratory(g){
 const {scene,camera,mesh,box}=studio(0x30353f)
 const steel=0x465063,edge=0xc1cbd2,cyan=0x44faff
 box(0,-.3,0,31,.6,13,0x808892);box(0,5,-6,30,12,.3,0x545a6a)
 for(let i=-4;i<=4;i++)box(i*3,4,-5.6,2.95,7.8,.53,0x788391)
 for(let i=-2;i<=2;i++)box(i*4,7,-4,3.88,.15,.35,edge,1)
 box(-4.84,1.56,-2.88,5.85,3.08,2.5,edge)
 box(-5.36,1.58,-1.58,4.04,2.44,.18,steel)
 box(-5.36,1.58,-1.471,3.71,2.13,.061,0x122333)
 const trace=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial({color:0x98edff}),62)
 const point=new T.Object3D()
 for(let i=0;i<trace.count;i++){
   point.position.set(-7.12+i*.058,1.58+.43*sin(i*.35),-1.43)
   point.scale.set(.061,.034+.15*Math.abs(cos(i*.35)),.018)
   point.updateMatrix();trace.setMatrixAt(i,point.matrix)
 }
 scene.add(trace)
 for(let i=0;i<4;i++)mesh(new T.CylinderGeometry(.21,.21,.29,12),steel,-2.64,.58+i*.66,-1.58).rotation.x=PI/2
 for(let i=0;i<3;i++){
   const x=3.64+i*1.28,h=2+i*.5
   mesh(new T.CylinderGeometry(.54,.63,h,18),0xa6b4c3,x,h/2,-1-i*.55)
   mesh(new T.CylinderGeometry(.29,.29,.56,18),steel,x,h,-1-i*.55)
   for(let j=1;j<7;j++)box(x,.18+j*.22,-.41-i*.55,j%2?.18:.39,.035,.08,steel)
 }
 for(let j=0;j<2;j++){
   box(-5+j*8.87,.125,2+j,2.72,.19,.23,steel).rotation.y=.32
   box(-3.46+j*8.87,.125,1.49+j,.72,.07,.096,edge).rotation.y=.32
 }
 const circuit=box(0,.114,.88,5.42,.2,5,0x213941)
 const wires=[]
 for(const s of [-1,1])for(let i=0;i<11;i++){
   const x=s*(.32+i*.193),z=3.03-i*.179
   wires.push(box(x,.242,(z-1)/2,.046,.024,z+1,cyan))
   wires.push(box(x*.75,.241,z,Math.abs(x*.5),.025,.055,cyan))
   wires.push(mesh(new T.CylinderGeometry(.073,.073,.055,10),0xffcf72,x*.5,.25,z))
 }
 for(const s of [-1,1])for(let j=0;j<8;j++)box(s*2.46,.35,-1.13+j*.561,.257,.23,.281,steel)
 const rings=[]
 for(let j=0;j<4;j++)rings.push(mesh(new T.TorusGeometry(1.56+.12*j,j%2?.027:.072,7,80),j===2?0xffbd56:cyan,0,2.17,-.22,3.3))
 const door=mesh(new T.CircleGeometry(1.56,80),0x3676ae,0,2.17,-.24,1.1)
 const glow=new T.PointLight(cyan,0,10);glow.position.set(0,1.91,.06);scene.add(glow)
 const actor=g.actor('hero');scene.add(actor.root)
 return (u,dt)=>{
   const k=ease(u,.12,.36),walk=ease(u,.29,.6)
   wires.forEach((m,i)=>m.material.emissiveIntensity=ease(u,.004+i*.0018,.084+i*.0018)*1.85)
   circuit.material.emissiveIntensity=k*.7;glow.intensity=k*4.2
   rings.forEach((m,j)=>{m.scale.setScalar(.001+k*(1+.03*sin(27*u+j)));m.rotation.y=j>1?sin(u*19)*.45:0})
   door.scale.setScalar(k);door.material.emissiveIntensity=.37+walk*.63
   actor.pose({x:0,z:3.89-4.3*walk,angle:PI,sword:0,walk:u*59},u*5)
   actor.root.position.y=.27+.4*walk;actor.root.visible=u>.235&&walk<.97
   actor.root.scale.setScalar(.91*ease(u,.235,.315))
   camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
   camera.position.set(3.54*(1-k),5.95-2.18*k,8.37+(camera.aspect<1?5:0)-walk*4.25)
   camera.lookAt(0,.58+1.46*k,.53)
   g.display.draw(dt,scene,camera)
 }
}
export function workshop(g,tier){
 const {scene,camera,mesh,box}=studio(0x081326)
 const blade=g.actor.sword(tier),old=g.actor.sword(Math.max(0,tier-1))
 const smith=g.actor('smith')
 scene.add(blade,old,smith.root)
 box(0,-.2,0,30,.35,16,0x172038)
 for(let i=-6;i<=6;i++){
   const x=i*1.37
   box(x,1,-3,1.32,2,.9,0x1d2a47);box(x,2,-3,1.42,.1,1.13,0xa37442)
   box(x,2.47,-3,.21,1,.21,0xffb155,.47)
 }
 box(0,.45,.46,.62,.92,.71,0x283652);box(0,.889,.46,1.94,.31,.81,0x516784)
 const light=new T.PointLight(0xff9642,8,5);light.position.set(.34,1.52,.58);scene.add(light)
 const aura=mesh(new T.TorusGeometry(1.29,.011,6,64),blades[tier].color,0,2,-.21,2.1)
 for(let j=0;j<40;j++){
   const a=j*PI/20
   const node=box(.37+1.28*cos(a),2.13+1.28*sin(a),.94,j%5?.032:.071,j%5?.074:.16,.023,0xf5c96b,1.2)
   node.rotation.z=a-PI/2
 }
 const sparks=new T.InstancedMesh(new T.OctahedronGeometry(),new T.MeshBasicMaterial({color:new T.Color(0xff9933).multiplyScalar(5)}),g.bonusOre?138:92)
 if(g.bonusOre){
   const glint=new T.Color(blades[tier].color).multiplyScalar(1.65)
   for(let j=92;j<sparks.count;j++)sparks.setColorAt(j,glint)
 }
 sparks.frustumCulled=false;scene.add(sparks)
 const temp=new T.Object3D()
 let knocks=0
 return (u,dt,c)=>{
   const lift=ease(u,.38,.69),turn=ease(u,.4,.89),strike=Math.min(3,u*8.1)
   if(Math.floor(strike)>knocks){knocks++;g.sound.play('forge')}
   const phase=strike%1
   smith.pose({x:.44-1.52*lift,z:-.44,angle:0},u)
   smith.joint.ArmR.rotation.x=-.64-1.66*Math.sin(phase*PI)
   old.position.set(-.41,1.14,.52);old.rotation.z=-PI/2
   old.visible=u<.443;old.scale.setScalar(1-ease(u,.36,.452))
   old.traverse(m=>{if(m.isMesh)m.material.emissive.setScalar(ease(u,.28,.44)*6)})
   blade.visible=u>.398
   blade.scale.setScalar(.32+lift*.68)
   blade.position.set(.03,1.14+.12*lift,.52+.76*lift)
   blade.rotation.set(0,turn*PI*2,-1.57+1.24*lift)
   aura.scale.setScalar(lift*(1+.045*sin(u*23)));aura.position.set(.37,2.13,.94)
   light.intensity=.26+.35*lift+.78*(1-phase)
   for(let j=0;j<sparks.count;j++){
     const a=j*2.4,t=u<.38?phase:(u*1.45+j*.678)%1,r=t*(.4+1.57*Math.abs(sin(j*13)))
     temp.position.set(.06+cos(a)*r,1.19+sin(a)*r+lift*(.4+1.4*t),.51+sin(j)*r)
     temp.rotation.set(0,0,a-PI/2);temp.scale.set(.015,.078*(1-t),.019);temp.updateMatrix();sparks.setMatrixAt(j,temp.matrix)
   }
   sparks.instanceMatrix.needsUpdate=true;camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
   camera.position.set(1.12-.76*lift,2.41+.21*lift,7.62-.75*lift+(camera.aspect<1?1.23:0))
   camera.lookAt(.07+lift*.28,1.1+lift*1.16,.5+lift*.65)
   g.display.draw(dt,scene,camera)
   const w=innerWidth,h=innerHeight,size=Math.min(w*.071,h*.056)
   const col='#'+blades[tier].color.toString(16).padStart(6,'0')
   const shade=c.createLinearGradient(0,h*.59,0,h)
   shade.addColorStop(0,'#08102200');shade.addColorStop(1,'#081022')
   c.fillStyle=shade;c.fillRect(0,h*.59,w,h*.41)
   label(c,'✦    '+g.s.upgrade+'    ✦',.079,size*.56)
   const before=u<.415,prev=Math.max(0,tier-1),n=power(g.p)
   label(c,g.s.swords[before?prev:tier],.79,size*1.23,before?'#ffdd96':'white')
   label(c,g.s.power+'   '+(n-blades[tier].attack+blades[prev].attack)+'   →   '+n,.879,size*.78,tier?col:'#ffdfad')
   flash(c,Math.max(0,1-Math.abs(u-.417)*20))
 }
}
