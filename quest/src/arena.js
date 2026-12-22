import * as T from 'three'
import {regions} from './data/regions.js'
import {height} from './world.js'
import {air,noise} from './atmosphere.js'

// Local coordinates relative to the centre of the original collision ring.
export function circuitCourt(){
 const group=new T.Group(),root=new T.Group()
 group.add(root);root.position.z=-66
 const pi=Math.PI,colors=regions.map(r=>r.color),cube=new T.BoxGeometry(),batches=new Map()
 const temp=new T.Object3D(),shade=new T.Color()
 const lit=new T.MeshStandardMaterial({roughness:.68,metalness:.24,flatShading:true})
 const ink=new T.MeshBasicMaterial()
 const graphite=0x1b2945,basalt=0x10182b,rust=0xa25537,brass=0xb38856,edge=0x4c6079
 function box(x,y,z,w,h,d,color,ry=0,rz=0,power=0,rx=0){
   temp.position.set(x,y,z);temp.scale.set(w,h,d);temp.rotation.set(rx,ry,rz,'YXZ');temp.updateMatrix()
   const mat=power?ink:lit
   if(!batches.has(mat))batches.set(mat,[])
   batches.get(mat).push([temp.matrix.clone(),shade.setHex(color).clone().multiplyScalar(power||1)])
 }
 function mesh(geo,mat,x,y,z,parent=root){
   const m=new T.Mesh(geo,mat);m.position.set(x,y,z);parent.add(m);return m
 }
 const flat=(hex,power=1)=>new T.MeshBasicMaterial({color:new T.Color(hex).multiplyScalar(power)})
 const sun=new T.DirectionalLight(0xffe0bc,2.15)
 sun.position.set(7,13,-59);sun.target.position.set(0,0,-66)
 group.add(sun,sun.target,new T.HemisphereLight(0xc6e1ff,0x877498,1.54))
 // Night over the gate. Five ribbons carry the colours of the five lands and
 // each one wakes when its seal breaks. A ring of cloud turns above the door.
 const ribbons={value:colors.map(c=>new T.Color(c))},awake={value:[0,0,0,0,0]},opening={value:0}
 const sky=mesh(new T.SphereGeometry(265,40,24),new T.ShaderMaterial({
   side:T.BackSide,depthWrite:false,defines:{OCTAVES:4},uniforms:{clock:air.clock,ribbons,awake,opening},
   vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`varying vec3 v;uniform float clock,opening,awake[5];uniform vec3 ribbons[5];${noise}
    void main(){
      vec3 d=normalize(v);float h=d.y,x=atan(d.x,-d.z);
      vec3 c=mix(vec3(.034,.03,.118),vec3(.004,.006,.03),smoothstep(-.02,.55,h));
      c+=vec3(.12,.05,.2)*exp(-max(0.,h)*7.)*(.55+.45*cos(x));
      if(h>0.){
       vec2 g=vec2(x*34.,h*62.),cell=floor(g);float r=hash(cell);
       vec2 o=fract(g)-.5-.32*(vec2(hash(cell+3.1),hash(cell+7.7))-.5);
       c+=vec3(.75,.86,1.)*step(.7,r)*smoothstep(.13*r,0.,length(o))*(.55+.45*sin(clock*(1.4+r*3.)+r*60.))*1.9*smoothstep(0.,.14,h);
       for(int i=0;i<5;i++){
        float f=float(i),w=fbm(vec2(x*1.7+f*5.3+clock*.035,clock*.05+f));
        float band=exp(-sq((h-.13-f*.075-.2*(w-.45))*(15.-f)))*(.4+.6*vnoise(vec2(x*30.+w*9.,clock*.5+f*3.)));
        c+=ribbons[i]*band*(.1+.62*awake[i]);
       }
       vec2 q=vec2(x,h-.42);float l=length(q*vec2(1.,1.25)),a=atan(q.y,q.x);
       float swirl=fbm(vec2(a*1.6+l*7.-clock*.12,l*9.-clock*.1));
       c+=mix(vec3(.16,.13,.42),vec3(.62,.9,1.),opening)*exp(-sq((l-.31-.05*swirl)*13.))*(.35+swirl)*(.55+2.*opening);
      }
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`
 }),0,0,0)
 let seed=882
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 const dust=new T.BufferGeometry()
 const dots=[]
 for(let i=0;i<960;i++){
   const a=random()*pi*2,r=23+random()*18
   dots.push(Math.sin(a)*r,random()*22,Math.cos(a)*r)
 }
 dust.setAttribute('position',new T.Float32BufferAttribute(dots,3))
 root.add(new T.Points(dust,new T.PointsMaterial({color:0x9ecbff,size:.085,transparent:true,opacity:.76})))
 // Use the existing height field, including slopes outside the fighting circle.
 const floor=new T.PlaneGeometry(220,220,200,200)
 floor.rotateX(-pi/2)
 const vertices=floor.attributes.position
 for(let j=0;j<vertices.count;j++)vertices.setY(j,height(vertices.getX(j),vertices.getZ(j)))
 floor.computeVertexNormals()
 // Polished basalt with fine printed cells. A signal ring leaves the centre.
 const court=new T.MeshStandardMaterial({color:0x142242,roughness:.5,metalness:.42})
 const signal={value:new T.Color(0x4f8cff)}
 court.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,{clock:air.clock,sunView:air.sunView,sunHaze:air.sunHaze,signal})
   shader.vertexShader='varying vec3 spot;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n spot=position;')
   shader.fragmentShader='uniform float clock;uniform vec3 signal;varying vec3 spot;\n#define OCTAVES 2\n'+noise+'\n'+shader.fragmentShader
     .replace('#include <color_fragment>',`#include <color_fragment>
      vec2 cell=spot.xz*.5;vec2 near=abs(fract(cell)-.5);
      float seam=1.-smoothstep(.0,.03,.5-max(near.x,near.y)),tone=hash(floor(cell));
      diffuseColor.rgb*=.72+.42*tone;diffuseColor.rgb*=1.-.5*seam;`)
     .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      float reach=length(spot.xz-vec2(0.,-66.)),lap=mod(clock*4.2,26.);
      float ring=exp(-sq((reach-lap)*.62))*(1.-lap/26.);
      totalEmissiveRadiance+=signal*(ring*(.05+.62*seam*step(.35,tone))+.05*exp(-reach*.17));`)
 }
 court.customProgramCacheKey=()=>'court'
 mesh(floor,court,0,0,0,group)
 function ring(r,w,c,y,offset=0,arc=2*pi,power=.8){
   const m=mesh(new T.RingGeometry(r-w,r,128,1,offset,arc),flat(c,power),0,y,0)
   m.rotation.x=-pi/2
 }
 for(const r of [2.6,3,7.9,8.3,13.7,14,15.2])ring(r,.046,0x51637d,.013)
 for(let i=0;i<5;i++){
   const c=colors[i]
   for(let j=0;j<2;j++){
     const angle=(i+j*5)*pi/5
     ring(8.15,.086,c,.021,angle+.051,pi/5-.11,.82)
     const trace=(x,z,w,d,p)=>box(Math.sin(angle)*z+Math.cos(angle)*x,.021,Math.cos(angle)*z-Math.sin(angle)*x,w,.012,d,c,angle,0,p)
     for(const s of [-1,1]){
       const x=s*(.54+.23*j)
       trace(x,5.3,.044,4.6,.64)
       trace(x,10,.044,3.2,.66)
       trace(x*1.94,11.6,Math.abs(x)*1.96,.047,.86)
       trace(x*2.88,13.1,.053,3.08,.75)
       for(const z of [3.06,7.58,8.46,11.61])trace(x,z,.16,.16,1.5)
       for(let k=0;k<6;k++)trace(s*(1.2+.32*k),14.56,.107,.46,.79)
     }
   }
 }
 // Broken circuit pylons outside the reachable area.
 for(let i=0;i<42;i++){
   const a=i*2*pi/42
   if(Math.cos(a)<-.86)continue
   const r=27.4+random()*2.8,x=r*Math.sin(a),z=r*Math.cos(a),c=colors[i%5]
   const h=3+random()*11,w=1+random()*.92,y=height(x,z-66)
   box(x,y+h*.43,z,w,h*1.18,w,basalt,a)
   for(let j=0;j<4;j++)box(x,y+h*j*.25,z,w+.14,.19,w+.14,j===3?rust:graphite,a)
   for(const s of [-1,1]){
     const dx=s*w*.3
     const x1=x+dx*Math.cos(a)-w*.516*Math.sin(a),z1=z-dx*Math.sin(a)-w*.516*Math.cos(a)
     box(x1,y+h*.47,z1,.055,h*.93,.055,c,a,0,.7)
     box(x1,y+h*.86,z1,.22,.27,.16,c,a,0,1.5)
     box(x1,y+h+.46,z1,.12,.98,.16,rust,a,.22*s)
   }
   box(x,y+h+1.04,z,w*.81,.45,w*.86,edge,a,.21)
 }
 for(let i=0;i<78;i++){
   const a=random()*2*pi,r=33+random()*14
   box(Math.sin(a)*r,2,Math.cos(a)*r,1+random()*3,7+random()*17,2,graphite,a,.28*random())
 }
 // A copper door set inside two stepped octagonal rings.
 function commit(parent){
   for(const [mat,instances] of batches){
     const m=new T.InstancedMesh(cube,mat,instances.length)
     instances.forEach(([matrix,c],i)=>{m.setMatrixAt(i,matrix);m.setColorAt(i,c)})
     parent.add(m)
   }
   batches.clear()
 }
 commit(root)
 const door=new T.Group()
 root.add(door)
 const doorZ=-15.85,cy=4.86
 const facet=(r,w,d,c,z)=>{for(let j=0;j<16;j++){
   const a=pi*(j+.5)/8
   box(Math.cos(a)*r,cy+Math.sin(a)*r,doorZ+z,w,2*r*Math.tan(pi/16)+.04,d,c,0,a)
 }}
 facet(7.2,1.52,1.28,basalt,0)
 facet(7.75,.19,.16,brass,.71);facet(6.74,.4,.5,rust,.68)
 facet(6.41,.095,.08,0x6ba0bd,.94)
 for(const side of [-1,1]){
   for(let j=0;j<4;j++){
     box(side*(8.1+j*.59),4.1-j*.55,doorZ,.56,8.2-j*1.1,2.4,graphite)
     box(side*(8.1+j*.59),8.2-j*1.1,doorZ,.54,.22,2.48,brass)
   }
 }
 const leaves=[],lamps=[]
 for(const side of [-1,1]){
   const part=new T.Group();door.add(part);leaves.push(part)
   const mat=new T.MeshStandardMaterial({color:0x101629,roughness:.55,metalness:.45})
   mesh(new T.CircleGeometry(6.5,40,side===1?-pi/2:pi/2,pi),mat,0,cy,doorZ+.32,part)
   const trim=flat(0x865438)
   for(let j=0;j<5;j++){
     const x=.08+j*1.31,h=Math.sqrt(6.38**2-x*x)
     mesh(new T.BoxGeometry(j?.054:.14,h*2,.14),trim,x*side,cy,doorZ+.47,part)
   }
 }
 const light=mesh(new T.CircleGeometry(6.5,48),flat(0xafffff,4),0,cy,doorZ+.18,door)
 light.material.transparent=true
 const lampAngles=[.17,.83,pi/2,pi-.83,pi-.17]
 lampAngles.forEach((a,i)=>{
   const x=7.2*Math.cos(a),y=cy+7.2*Math.sin(a)
   box(x,y,doorZ+1,1.63,1.63,.41,brass,0,pi/4)
   box(x,y,doorZ+1.24,1.37,1.37,.2,basalt,0,pi/4)
   const gem=mesh(new T.OctahedronGeometry(.74),flat(0x202d43),x,y,doorZ+1.42,door)
   const rim=mesh(new T.TorusGeometry(.84,.045,6,4),flat(0x364766),x,y,doorZ+1.52,door)
   lamps.push({gem,rim})
 })
 commit(door)
 const turn=new T.Quaternion()
 function update(g){
   door.visible=g.cam.position.z>-79
   const b=g.boss,seal=b.seal,fog=g.world.fog
   sky.position.copy(g.cam.position);sky.position.z+=66
   fog.color.setHex(seal===2?0x327f67:seal===4?0x080916:0x1a2150)
   fog.density=seal===2?.049:seal===4?.034:.019
   sun.intensity=seal===4?.7:2.18
   air.clock.value=g.time;air.shade.value=0
   air.sunView.value.set(0,.24,-1).normalize().applyQuaternion(turn.copy(g.cam.quaternion).invert())
   air.sunHaze.value.setHex(0x10082c);air.rim.value.setHex(0x26337c)
   signal.value.setHex(seal>=0?colors[seal]:0x9fd0ff)
   for(let i=0;i<5;i++){
     const on=b.order.indexOf(i)<b.stageIndex||b.shattered===i?1:0
     awake.value[i]+=(on-awake.value[i])*.03
   }
   opening.value=g.finishing?1-g.slow/1.2:0
   lamps.forEach(({gem,rim},i)=>{
     const active=b.order.indexOf(i)<b.stageIndex||b.shattered===i
     gem.material.color.setHex(active?colors[i]:0x222e48).multiplyScalar(active?4.6+.5*Math.sin(4*g.time):1)
     rim.material.color.setHex(active?colors[i]:0x47566e).multiplyScalar(active?2.8:1)
   })
   const t=g.finishing?T.MathUtils.smoothstep(1-g.slow/1.2,.06,.92):0
   leaves[0].position.x=-6.65*t;leaves[1].position.x=6.65*t
   light.visible=t>0;light.material.opacity=t*.79
 }
 return {group,update,lamps}
}
