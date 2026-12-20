import {solids,dither} from './solids.js'
import {perimeter,rectangle} from './boundaries.js'
import * as T from 'three'
import {village,regions,clamp,at,dist,altar,arena,restored,destination} from './data/regions.js'
const {sin,cos,PI,hypot}=Math, C=c=>new T.Color(c)
const fade=(n,a,b)=>T.MathUtils.smoothstep(n,a,b)
let active=-1,surface
export function height(x,z){
 if(!surface||Math.abs(x)>=110||Math.abs(z)>=110)return terrain(x,z)
 const a=(x+110)/1.1,b=(z+110)/1.1,i=Math.floor(a),j=Math.floor(b)
 const u=a-i,v=b-j,k=i+201*j
 return u+v<=1?surface[k]*(1-u-v)+surface[k+1]*u+surface[k+201]*v:
   surface[k+202]*(u+v-1)+surface[k+201]*(1-u)+surface[k+1]*(1-v)
}
function terrain(x,z){
 if(active>=0){
   const k=fade(hypot(x,z+66),17,24)*(1-fade(z,55,61))
   if(active===2)return -1.6*fade(Math.abs(x),3.9,6.4)*k
   return k*(active===4?2.13:.65)*sin(z*.093)*cos(x*.079)+fade(Math.abs(x),7,21)*5*fade(hypot(x,z+66),17,24)
 }
 const plains=fade(hypot(x*.8,z-65),19,37)*(1-fade(z,83,95))
 const low=1.55*sin(x*.094)*cos(z*.081)+.68*cos(z*.18+x*.092)
 return low*plains*fade(hypot(x,z+78),23,35)*fade(hypot(x-45,z+19),6,12)
  +9*fade(z,80,94)+fade(Math.max(Math.abs(x),-z),88,110)*(9+4*sin(x+z*.27))
}
export function buildWorld(mobile,zone=-1){
 active=zone;surface=null
 const scene=new T.Group(),town=zone<0
 const area={path:[[0,83],[0,48]],fork:[[1,68],[10,66]]}
 let seed=8058
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 const pick=a=>a[Math.floor(rand()*a.length)]
 const fog=new T.FogExp2(0xffedc7,.012)

 const sun=new T.DirectionalLight(0xffdfae,2.25)
 const hemi=new T.HemisphereLight(0xfff6f0,0xc9a5b8,1.82)
 sun.castShadow=true
 const r=mobile?13:24
 Object.assign(sun.shadow.camera,{left:-r,right:r,top:r,bottom:-r,near:1,far:115})
 sun.shadow.camera.updateProjectionMatrix()
 sun.shadow.mapSize.setScalar(mobile?1024:2048)
 sun.shadow.normalBias=.035;sun.shadow.bias=-.00032;sun.shadow.radius=2.1
 scene.add(sun,sun.target,hemi)
 const sky=new T.Mesh(new T.SphereGeometry(380,32,18),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,uniforms:{night:{value:0},skyHue:{value:C([0xf4885c,0x4e4eb1,0x44b9ba,0x4761df,0xf398c5][zone]||0x5baaf2)}},
  vertexShader:'varying vec3 d;void main(){ d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader:`varying vec3 d;uniform float night;uniform vec3 skyHue;
   void main(){vec3 v=normalize(d);float h=smoothstep(-.06,.46,v.y);
   vec3 c=mix(vec3(1.,.76,.43),vec3(.107,.56,.95),pow(h,.66));
   c=mix(c,vec3(.025,.17,.5),smoothstep(.38,1.,v.y));
   float s=length(v-normalize(vec3(.56,.23,-1.)));
   c+=vec3(1.,.7,.25)*(.08/(s+.027)+1.-smoothstep(.053,.055,s));
   c=mix(c,mix(vec3(.35,.14,.39),vec3(.026,.008,.067),h),night);
   c=mix(c,skyHue,.28+.22*h);
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
   }`
 }))
 sky.renderOrder=-2;scene.add(sky)
 const blocks=[],batches=new Map(),tmp=new T.Object3D()
 const collision=solids(height,blocks)
 const primitives={box:new T.BoxGeometry(),rock:new T.DodecahedronGeometry(1),gem:new T.OctahedronGeometry(),pine:new T.ConeGeometry(1,1,8),pole:new T.CylinderGeometry(1,1,1,10),taper:new T.CylinderGeometry(.72,1,1,9),turf:new T.ConeGeometry(1,1,3)}
 const matte=new T.MeshLambertMaterial({flatShading:true})
 const glow=new T.MeshBasicMaterial(),energy=glow.clone()
 const life={value:town?1:0}
 function weather(mat){
   if(town)return mat
   mat.onBeforeCompile=shader=>{
     shader.uniforms.life=life
     shader.fragmentShader='uniform float life;\n'+shader.fragmentShader.replace('#include <color_fragment>',
      '#include <color_fragment>\n float gray=dot(diffuseColor.rgb,vec3(.299,.587,.114)); diffuseColor.rgb=mix(gray*vec3(.55,.63,.77),diffuseColor.rgb,.48+.52*life);')
   }
   return mat
 }
 weather(matte)
 for(const m of [matte,glow,energy])dither(m)
 const far=new T.MeshBasicMaterial({fog:false})
 let crown=false
 const add=(type,x,y,z,w,h,d,color,a=0,b=0,c=0,style='')=>{
   tmp.position.set(x,y,z);tmp.rotation.set(a,b,c);tmp.scale.set(w,h,d);tmp.updateMatrix()
   const k=type+style
   if(!batches.has(k))batches.set(k,{type,style,list:[]})
   const m=tmp.matrix.clone()
   // Keep thin decoration, water, grass, and the sky out of the solid set.
   const solid=style!=='cloud'&&style!=='small'&&Math.min(w,d)>.045&&
     (h>.24||y>height(x,z)+.35)&&!(zone===2&&w>80)
   const shape=solid?collision.add(primitives[type],m,
     (type==='rock'&&!crown&&w>.5)||(type==='pine'&&y<9&&!crown&&w>6)||
     (type==='taper'&&!town&&w>1)||(type==='gem'&&zone===1&&h>1&&w>.7)) : null
   batches.get(k).list.push([m,C(color),shape])
 }
 const box=(...a)=>add('box',...a),pole=(x,y,z,w,h,col,style='')=>add('pole',x,y,z,w,h,w,col,0,0,0,style)
 function block(x,z,r,h=9){blocks.push({x,z,r,h})}
 function road(x,z){
   if(!town)return Math.abs(x)
   let d=Infinity
   for(const line of [area.path,area.fork,[[-15,65],[8,65]],[[0,72],[8,61]]]){
     for(let j=1;j<line.length;j++){
       const [a,b]=line[j-1],dx=line[j][0]-a,dz=line[j][1]-b
       const t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz),0,1)
       d=Math.min(d,hypot(x-a-dx*t,z-b-dz*t))
     }
   }
   return d
 }
 // Flat painted terrain with connected paths and a mineral ring in the marsh.
 const ground=new T.PlaneGeometry(220,220,200,200).rotateX(-PI/2)
 const pos=ground.attributes.position
 for(let i=0;i<pos.count;i++)pos.setY(i,height(pos.getX(i),pos.getZ(i)))
 const samples=surface=Float32Array.from({length:pos.count},(_,i)=>pos.getY(i))
 const land=ground.toNonIndexed(),p=land.attributes.position,colors=[]
 for(let i=0;i<p.count;i+=3){
   const x=(p.getX(i)+p.getX(i+1)+p.getX(i+2))/3,z=(p.getZ(i)+p.getZ(i+1)+p.getZ(i+2))/3
   const d=road(x,z),v=hypot(x+1,z-68),s=hypot(x,z+78)
   const col=C(0x91bc49).lerp(C(0xebbb48),fade(z,40,95)*.68).lerp(C(0x368963),.68*fade(47-z,0,32))
   col.lerp(C(0xe5ba76),1-fade(d+rand()*.52,1.75,3.04))
   if(v<8.4)col.set(0xecc48a)
   col.lerp(C(0x4c365e),1-fade(s,21,33))
   if(s<17.5)col.set(Math.abs(s-15)<.52||Math.abs(s-8)<.23?0xbc6953:0x705172)
   if(!town){
     col.set([0x9ebc4a,0x465197,0x5fa866,0x5e75a1,0x8bc567][zone])
     col.lerp(C([0xedbf72,0x9f88d5,0xd1d498,0x799abc,0xf1beb3][zone]),1-fade(d+rand()*.6,1.94,3.14))
     const radius=hypot(x,z+66)
     if(radius<15.7)col.set([0xd5965d,0x5650ac,0x63afa1,0x4472b2,0xc97c98][zone])
   }
   col.multiplyScalar(.89+rand()*.155+.055*sin(x*.74+z*.27))
   for(let j=0;j<3;j++)colors.push(col.r,col.g,col.b)
 }
 land.setAttribute('color',new T.Float32BufferAttribute(colors,3));land.computeVertexNormals()
 const floor=new T.Mesh(land,new T.MeshLambertMaterial({vertexColors:true,flatShading:true}))
 weather(floor.material);floor.receiveShadow=true;scene.add(floor)
 const timber=0x713b32,cream=0xffdf9b,blue=0x18669a,gold=0xffb432,red=0xc23b24
 function flag(x,y,z,size=1){
   pole(x,y+size,z,.045*size,2.51*size,timber)
   add('gem',x,y+2.35*size,z,.135*size,.225*size,.135*size,gold)
   for(let j=0;j<7;j++)box(x+(.155+j*.25)*size,y+(1.78+.12*sin(j))*size,z+.09*cos(j),.27*size,(.85-.073*j)*size,.061*size,0xf43a2b,0,0,.083*cos(j))
 }
 function tower(x,z,y,k){
   pole(x,y+5*k,z,2.73*k,10*k,cream)
   for(const h of [1,5,9.4,10.02,13.52])pole(x,y+h*k,z,(h<9?2.95:3.58)*k,.32*k,timber)
   pole(x,y+11.73*k,z,3.24*k,3.39*k,0xffe8b0)
   for(let j=0;j<10;j++){
     const a=(j+.5)*PI/5,dx=sin(a)*k,dz=cos(a)*k
     for(const h of [3.6,7.5,11.78]){
       const rad=h>10?3.12:2.62
       box(x+rad*dx,y+h*k,z+rad*dz,.96*k,1.96*k,.19*k,timber,0,a)
       box(x+(rad+.07)*dx,y+h*k,z+(rad+.07)*dz,.65*k,1.6*k,.18*k,h>10?0x49e9ef:blue,0,a,0,'lit')
       box(x+(rad+.17)*dx,y+h*k,z+(rad+.17)*dz,.084*k,1.57*k,.051*k,gold,0,a)
     }
     box(x+sin(a+.314)*3.2*k,y+11.77*k,z+cos(a+.314)*3.2*k,.24*k,3.45*k,.24*k,timber,0,a)
   }
   for(let j=0;j<3;j++){
     const w=(4.5-j*1.09)*k
     add('pine',x,y+(16.4+1.85*j)*k,z,w,(5.91-.42*j)*k,w,[0x1b6890,0x167fa3,0x235487][j])
     pole(x,y+(13.47+2.06*j)*k,z,w*.985,.155*k,gold)
   }
   add('gem',x,y+22.42*k,z,.49*k,1.06*k,.49*k,gold)
   flag(x,y+22.59*k,z,1.43*k)
   block(x,z,2.9*k)
 }
 if(town){
 tower(...village.tower,0,1);tower(10.8,59,0,.6);tower(4,57,0,.53)
 function house(x,z,roof,forge=false){
   const y=height(x,z)
   rectangle(blocks,x,z+.1,7.26,6.32)
   const wall=forge?0x99574a:cream
   box(x,y+1.84,z,7,4.12,5.9,wall)
   for(const s of [-1,1]){
     for(const t of [-1,1])box(x+3.46*s,y+1.94,z+t*2.95,.29,4.17,.29,timber)
     box(x+2*s,y+5.11,z,5.35,.41,7.34,roof,0,0,-s*.667)
     box(x+2*s,y+5.07,z+3.64,5.45,.37,.23,timber,0,0,-s*.667)
     for(let i=0;i<4;i++)box(x+s*(.61+i*.99),y+6.35-i*.78,z,1.52,.29,7.38,roof,0,0,-s*.667)
     box(x+2.3*s,y+2.21,z+3,1.32,1.66,.2,timber)
     box(x+2.3*s,y+2.21,z+3.1,1,1.37,.11,0xffba46,0,0,0,'lit')
     box(x+2.3*s,y+2.21,z+3.19,.12,1.41,.09,timber)
     box(x+2.3*s,y+2.21,z+3.19,1.1,.11,.09,timber)
     box(x+2.3*s,y+1.27,z+3.22,1.6,.27,.54,timber)
     for(let j=-2;j<=2;j++)add('rock',x+2.3*s+j*.31,y+1.52,z+3.27,.24,.21,.24,j%2?0xe54d26:0x76ad37)
   }
   for(let j=0;j<9;j++)box(x,y+3.967+j*.302,z,6.89-j*.767,.33,5.93,cream)
   for(const j of [.3,3.87])box(x,y+j,z,7.28,.32,6.08,timber)
   box(x,y+1.47,z+3.05,1.64,2.98,.22,timber)
   box(x,y+1.364,z+3.23,1.25,2.715,.18,forge?0x401e29:blue)
   box(x,y+4.992,z+3.03,.97,.97,.17,blue,0,0,PI/4)
   box(x+2.12,y+5.7,z-.6,1,3.84,1,0xad6653)
   box(x+2.12,y+7.52,z-.6,1.28,.36,1.25,timber)
   if(forge){
     for(let j=0;j<7;j++)box(x-3+j,y+3.44,z+4.12,1, .16,2.64,j%2?0xffd67f:red,.24)
     for(const s of [-1,1])pole(x+3.17*s,y+1.58,z+5.16,.12,3.16,timber)
     box(x,y+1.03,z+3.52,1.26,1.36,.74,0xff6c21,0,0,0,'lit')
     pole(x-1.46,y+.46,z+6,.515,.93,timber)
     box(x-1.46,y+1.12,z+6,1.55,.46,.83,0x374259)
   }
 }
 house(-10,58,0x344464,true);house(-17,70,red);house(16,70,0xdb5126);house(17,48,blue);house(-11,44,0xbd4235)
 const [fx,fz]=village.fountain
 block(fx,fz,2.36,2.9)
 for(const [y,w,h,c] of [[.15,2.48,.3,0xa68475],[.45,2.25,.56,0xffdb97],[.74,2.06,.1,0x41ccda],[1.51,.46,1.6,cream],[2.16,1.16,.31,cream],[2.35,1.07,.12,0x55e9fa]])pole(fx,y,fz,w,h,c)
 add('gem',fx,3.21,fz,.56,.97,.56,0x3afaff,0,0,0,'lit')
 for(let j=0;j<8;j++)add('taper',fx+cos(j*PI/4),1.475,fz+sin(j*PI/4),.137,1.56,.137,0x60f3ff,0,0,0,'lit')
 for(const s of [-1,1]){
   for(let j=0;j<8;j++){
     const x=(3+j*2)*s
     pole(x,.73,52,.13,1.54,timber)
     for(let h of [.54,1.22])box(x+s,h,52,2.1,.188,.186,0xa35a35)
   }
   flag(s*3,2.69,52,1.38);pole(s*3,1.69,52,.21,3.38,timber)
 }
 for(let j=0;j<145;j++){
   let x=(rand()-.5)*28,z=48+rand()*31
   if(road(x,z)<2.4||hypot(x,z-68)<7)box(x,.015,z,.25+rand()*.77,.04,.26+rand()*.45,pick([0xffdf98,0xd9955e,0xf2b675]),0,rand()*.6)
 }
 }
 function pillar(x,z,scale=1){
   const k=scale,y=height(x,z);block(x,z,1.12*k)
   for(let j=0;j<3;j++)pole(x,y+(.23+j*.38)*k,z,(1.16-.192*j)*k,.464*k,0x626483)
   box(x,y+2.29*k,z,1.034*k,2.71*k,1.034*k,0x2e4565)
   for(const h of [1.46,3.56])box(x,y+h*k,z,1.32*k,.216*k,1.32*k,gold)
   for(const s of [-1,1]){
     box(x+.524*k*s,y+2.51*k,z,.036*k,1.97*k,.132*k,0x74ffff,0,0,0,'energy')
     box(x,y+2.51*k,z+.524*k*s,.132*k,1.97*k,.036*k,0x74ffff,0,0,0,'energy')
   }
   add('gem',x,y+4.91*k,z,.63*k,1.058*k,.63*k,0x55faff,0,.6,0,'energy')
 }
 const signals=[]
 const [ax,az]=altar,[bx,bz]=arena
 const book=new T.Group()
 const neon=zone===1?0x96baff:zone===2?0x82ffcb:zone===3?0xffcd68:zone===4?0xffbbeb:0x70fffb
 function trace(x,y,z,w,h,d,col=neon,a=0,b=0,c=0){box(x,y,z,w,h,d,col,a,b,c,'energy')}
 if(!town){
   for(const s of [-1,1])pillar(s*5,61,1.6)
   box(0,6.18,61,11,.42,.81,0x2f4969)
   trace(0,6.19,61.43,10,.071,.046)
   for(let j=0;j<4;j++)pole(ax,.18+j*.34,az,1.06-j*.174,.353,j%2?gold:0x3b486b)
   block(ax,az,1.04,1.5)
   for(const s of [-1,1]){
     for(const layer of [0,1]){
       const page=new T.Mesh(new T.BoxGeometry(.61,.114,.76),new T.MeshBasicMaterial({color:layer?0xffefb3:0xad623b}))
       page.position.set(s*.301,layer*.105,0);page.rotation.z=s*.33;book.add(page)
     }
   }
   scene.add(book)
   const ring=(radius,width,col,style='energy')=>{
     const m=new T.Mesh(new T.RingGeometry(radius-width,radius,80),style==='energy'?energy:new T.MeshBasicMaterial({color:col}))
     m.rotation.x=-PI/2;m.position.set(0,.04,bz);scene.add(m)
   }
   for(const r of [5.6,12.1,12.54,15.3])ring(r,.112)
   for(let j=1;j<24;j++){
     const a=j*PI/12,x=sin(a)*17.6,z=bz+cos(a)*17.6
     if(j===1||j===23)continue
     const h=(j%2?2.4:4.5)+rand()*2
     if(j%3===0&&zone!==1&&zone!==3){tree(x,z,7+rand()*4,false);continue}
     if(zone===1){crystal(x,z,h);continue}
     if(zone===3){spire(x,z,h);continue}
     if(!zone){pillar(x,z,h*.19);continue}
     add('taper',x,h*.48,z,1.17,h,1.18,zone===4?0x724256:0x274b48,.06,a,.11)
     add('gem',x,h,z,.48,1.34,.5,neon,0,0,0,'energy')
   }
   for(let j=0;j<36;j++){
     const a=j*PI/18,r=12.4,x=r*sin(a),z=bz+r*cos(a)
     trace(x,.052,z,j%3?.18:.36,.034,j%3?.88:2.1,neon,0,a)
     if(j%3===0)trace(9*sin(a),.051,bz+9*cos(a),.071,.03,6,neon,0,a)
   }
 }
 function crystal(x,z,h){
   const y=height(x,z)
   for(let i=0;i<3;i++){
     const k=i?h*.49:h,dx=x+(i===1?-1:i===2?1:0),a=i===1?.24:i===2?-.24:0
     add('gem',dx,y+k*.34,z,.94,k*.71,.87,[0x4a70ff,0xa071ef,0x4ddaff][i],0,i,a)
     add('gem',dx,y+k*.34,z,.23,k*.76,.97,neon,0,0,a,'lit')
   }
   rectangle(blocks,x,z,3.7,1.69,h)
 }
 function spire(x,z,h){
   const y=height(x,z)
   for(let j=0;j<4;j++){
     const w=2.78-j*.39,dy=y+(j+.5)*h/4
     box(x,dy,z,w,h/4-.091,w,0x31406a)
     for(const s of [-1,1]){
       for(let k=0;k<2;k++){
         const v=w*.503*s
         trace(x+v,dy,z+k*.27,.045,h*.25,.059,neon)
         trace(x+k*.27,dy,z+v,.059,h*.25,.045,neon)
       }
       trace(x+s*.31,dy+.15,z+w*.505,.62,.075,.054)
       trace(x+.62*s,dy+.15,z+w*.51,.17,.17,.052)
     }
   }
   rectangle(blocks,x,z,2.78,2.78,h);signals.push([x,y+h+.92,z])
 }
 if(!town){
   for(const s of [-1,1]){
     for(let j=0;j<16;j++){
       const z=55-j*7,y=height(s*3.25,z)
       if(zone===0&&j%3===1)pillar(5.4*s,z,1.1)
       if(zone===1){
         for(let k=0;k<4;k++)crystal((7+6*k)*s,z,3+rand()*4.3)
         for(let k=0;k<3;k++)add('pine',s*(6+k*7),12+rand()*6,z,3,8+rand()*9,3,0x281e42,PI)
       }
       if(zone===3&&j%2===0)spire(6*s,z,4+rand()*4)
       for(let k=0;k<3;k++){
         const v=z-k*2.33,u=s*3.33
         trace(u,height(u,v)+.066,v,.087,.075,2.48,neon,Math.atan((height(u,v-1)-height(u,v+1))/2))
       }
       trace(s*3.35,y+.092,z,.34,.102,.34,neon,0,PI/4)
     }
     for(let j=0;j<115;j++){
       const x=s*(zone===2?13+rand()*19:6+rand()*31),z=73-rand()*168
       if(Math.abs(x)<10.5||hypot(x,z-bz)<22||blocks.some(b=>dist(b,{x,z})<b.r+1.5))continue
       if(zone===1||zone===3||j%5===0)add('rock',x,height(x,z),z,3,2+rand()*10,4,zone===1?0x2a2140:0x4d556a,.15,rand(),rand()*.58)
       else tree(x,z,5+rand()*8,false)
     }
   }
   if(zone===1)box(0,19,0,92,4,221,0x261b39)
   if(zone===2){
     box(0,-.65,0,119,.36,203,0x2e9ba8)
     for(let j=0;j<300;j++){
       const x=(j%2?1:-1)*(5.8+rand()*22),z=66-rand()*112
       box(x,-.458,z,rand()*3.5,.025,.083,0xafdfe5,0,0,0,'lit')
       if(j%6===0)tree(x,z,4+rand()*6,false)
     }
   }
   for(let i=0;i<36;i++){
     const a=i*2.4
     if(Math.abs(sin(a)*60)<18&&cos(a)>0)continue
     add('pine',sin(a)*60,6,bz+cos(a)*60,12,15+rand()*35,12,0x54608c,0,a)
   }
 }

 function tree(x,z,h,pine){
   const y=height(x,z),w=h*.26
   block(x,z,h*.061,h)
   blocks.at(-1).tree=true
   
   add('taper',x,y+h*.24,z,h*.061,h*.64,h*.062,zone===2?0x252737:0x654137)
   for(const side of [-1,1]){
     if(!pine&&(!town||Math.abs(x)<16)){
       const u=x+side*.221*h,v=z+.237*h
       add('gem',u,y+.523*h,v,.115*h,.059*h,.033*h,zone===4?0xe5758a:0x58ad6c,0,0,.49*side)
       trace(u,y+.524*h,v+.032*h,.212*h,.032,.032,0xcffff4,0,0,side*.49)
       for(const sign of [-1,1])trace(u+.021*h*side,y+(.534+sign*.018)*h,v+.034*h,.061*h,.024,.024,0xcffff4,0,0,side*(.46+sign*.83))
     }
     const q=h*.053*side
     trace(x+q,y+.24*h,z,.049,.55*h,.057,0xd8ffff)
     trace(x,y+.24*h,z+q,.056,.55*h,.047,0xcaffff)
     trace(x+q,y+.39*h,z+.095*h,.056,.31*h,.049,0xd3ffff,side*.67)
     trace(x+side*h*.134,y+.573*h,z+.189*h,.05,.32*h,.05,0xe8ffff,.2,0,-side*.86)
     add('gem',x+q,y+.24*h,z,.1,.115,.1,0xd2ffff,0,0,0,'energy')
   }
   crown=true
   if(pine){
     const cols=pick([[0x145350,0x197366,0x409050],[0x17535d,0x137172,0x218477],[0x366137,0x60933a,0x8ab83a]])
     for(let i=0;i<3;i++)add('pine',x,y+h*(.49+i*.219),z,w*(1-i*.19),h*.591,w*(1-i*.19),cols[i],0,i)
   }else{
     const col=zone===4?pick([[0xf585a9,0xffc1d3,0xffdbdf],[0xeb6098,0xff97b2,0xffc6da]]):zone===2?[0x08665e,0x2b976d,0x83dd83]:zone===0?pick([[0xca481f,0xf59832,0xffcc3d],[0xbd2720,0xed5221,0xff9c36]]):pick([[0xe46a1e,0xffaa1c,0xffce33],[0x719b2a,0x94b929,0xc2d83b],[0xc33c21,0xed5423,0xff9124]])
     for(let j=0;j<5;j++){
       const a=j*1.57
       add('rock',x+(j<4?cos(a)*w*.72:0),y+h*(.6+.21*rand()+(j===4?.18:0)),z+(j<4?sin(a)*w*.72:0),w*1.12,w,w*1.05,col[j===4?2:j%2],rand(),rand())
     }
   }
   crown=null
 }
 if(town){
 for(const [x,z,h] of [[-9,75,7],[9,72,8],[-7,53,9],[12,54,9],[15,79,7],[-12,83,9],[-8,94,7],[9,94,8],[-4,42,7],[6,46,7]])tree(x,z,h,false)
 const clear=[]
 for(let i=0;i<1350;i++){
   let x=rand()*211-105,z=rand()*210-105
   if((z>39&&Math.abs(x)<22)||(Math.abs(x)<35&&z>82)||hypot(x,z+78)<27||road(x,z)<4.6||clear.some(v=>dist(v,{x,z})<4.75)||blocks.some(b=>dist(b,{x,z})<b.r+1.46))continue
   if(rand()<.23){
     let w=.56+rand()*1.9
     add('rock',x,height(x,z),z,w,w*.87,w*.85,pick([0x787286,0x999180,0x54656b]),rand(),rand())
     block(x,z,w,w)
   }else tree(x,z,4+rand()*9,rand()<(z>30?.41:.91))
 }
 for(let j=0;j<155;j++){
   const a=j*2.4,x=sin(a)*149,z=cos(a)*149,h=19+rand()*59
   add('pine',x,h*.4,z,20,h*1.2,23,0x547493,0,a)
   if(j%3===0)add('pine',x,h*.896,z,4.23,h*.227,4.71,0xffedd8,0,a)
 }
 }
 // Clusters of blossoms, tufts and pebbles, including the overlook.
 for(let j=0;j<3760;j++){
   const x=(rand()-.5)*(town?(j<1150?42:155):42),z=!town?rand()*158-88:j<320?91+rand()*6:j<1150?36+rand()*46:rand()*143-63
   if(!town&&(Math.abs(x)<2.9||hypot(x,z+66)<12.3||zone===2&&Math.abs(x)>4.4))continue
   if(town&&((z<85&&(road(x,z)<2.54||hypot(x+1,z-68)<8.9))||hypot(x,z+78)<21))continue
   const y=height(x,z),k=.35+rand()*.74
   const col=pick([0xfffbda,0xffcb1e,0xff6739,0xb5a1ff,0xfff9c0])
   if(rand()<.27)add('rock',x,y+.13*k,z,.6*k,.42*k,.55*k,pick([0x518c33,0x649735,0xa6bd34]),0,j,0,'small')
   for(let i=0;i<4;i++){
     const u=x+rand()*.92,v=z+rand()*.84,t=height(u,v)
     add('turf',u,t+.178*k,v,.098*k,.546*k,.086*k,z>40?0xcbc839:0x7fbd49,rand()-.5,j,rand()-.5,'small')
     if(i<2&&j%2===0)add('gem',u,t+.446*k,v,.117*k,.116*k,.123*k,col,0,0,0,'small')
   }
 }
 // Low rails and branching contacts are drawn from the same local path.
 for(const side of [-1,1])for(let j=0;j<(town?6:22);j++){
   const z=(town?78:58)-j*4.9,x=(town?1.4:2.86)*side,y=height(x,z)+.074
   trace(x,y,z,.82,.046,.049)
   trace(x-.61*side,y,z-.2,.061,.05,.58,neon,0,.785*side)
   pole(x-.84*side,y,z-.43,.115,.046,neon,'lit')
 }
 const shafts=new T.Group(),chest=new T.Group()
 scene.add(shafts,chest)
 const shaftMat=new T.MeshBasicMaterial({color:new T.Color(neon).multiplyScalar(2),transparent:true,opacity:.085,depthWrite:false,blending:T.AdditiveBlending})
 for(const w of [.18,.43,.78]){
   const m=new T.Mesh(new T.CylinderGeometry(w*1.6,w,9,12,1,true),shaftMat)
   m.position.set(ax,4.6,az);shafts.add(m)
 }
 chest.position.set(.63,height(.63,13),13)
 function plank(x,y,w,h,d,c){
   const m=new T.Mesh(primitives.box,new T.MeshStandardMaterial({color:c,metalness:c===gold?.49:0,roughness:c===gold?.32:.75}))
   m.position.set(x,y,0);m.scale.set(w,h,d);chest.add(m)
 }
 plank(0,.45,1.28,.88,.79,0x82331d)
 for(const x of [-.52,0,.52])plank(x,.46,.112,.937,.84,gold)
 for(const y of [.11,.596,.893])plank(0,y,1.33,.068,.881,gold)
 const beacon=new T.Mesh(primitives.gem,new T.MeshBasicMaterial({color:C(0xffbd41).multiplyScalar(4)}))
 beacon.scale.set(.16,.255,.16);chest.add(beacon)
 const boundary=perimeter({town,zone,blocks,box,pole,height,scene,neon})
 const clouds=new T.Group();scene.add(clouds)
 for(let j=0;j<32;j++){
   const a=j*2.4,h=20+rand()*50
   for(let i=0;i<9;i++)add('rock',sin(a)*170+rand()*48,h+rand()*8,cos(a)*170,12+rand()*13,1.8+rand()*4,12, i<3?0xffe1c4:0xfff6dd,.04,rand(),.023,'cloud')
 }

 for(const {type,style,list} of batches.values()){
   const mat=style==='cloud'?far:style==='lit'?glow:style==='energy'?energy:matte
   const geo=primitives[type].clone()
   const faded=new T.InstancedBufferAttribute(new Float32Array(list.length),1)
   geo.setAttribute('faded',faded)
   const mesh=new T.InstancedMesh(geo,mat,list.length)
   list.forEach(([m,c,owner],i)=>{
     mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)
     if(owner)owner.fade=hide=>{faded.setX(i,hide?1:0);faded.needsUpdate=true}
   })
   mesh.castShadow=mat===matte&&!style;mesh.receiveShadow=mat===matte
   ;(style==='cloud'?clouds:scene).add(mesh)
 }
 const cameraWalls=collision.finish(boundary.gates)
 const motes=new T.InstancedMesh(primitives.gem,new T.MeshBasicMaterial({color:0xfff09f}),135)
 motes.frustumCulled=false;scene.add(motes)
 const orbs=signals.length?new T.InstancedMesh(primitives.rock,new T.MeshBasicMaterial({color:0xffbc4c}),signals.length):null
 if(orbs){orbs.frustumCulled=false;scene.add(orbs)}
 const dark=C([0x927785,0x241a4d,0x86acb7,0x353061,0xad809b][zone]||0x4b235d),light=C([0xffdd95,0x664ab1,0xb3e4d4,0x799fec,0xffddd4][zone]||0xffebce)
 let moteTime=-1
 function lightScene(player,cam,time,title,restore,quality=0){
   const {x,z}=player
   const k=life.value=town?1:restore,night=town?0:zone===1?1:zone===3?.82-k*.45:.57-k*.57
   sky.position.copy(cam.position);clouds.position.copy(cam.position);clouds.rotation.y=time*.003
   sky.material.uniforms.night.value=night;clouds.visible=night<.6
   fog.color.copy(dark).lerp(light,k);fog.density=town?(title?.0078:.013):[.026,.038,.046,.029,.027][zone]*(1.13-k*.33)
   sun.target.position.set(x,height(x,z),z-6);sun.position.copy(sun.target.position).add(new T.Vector3(32,40,19))
   sun.color.set(0xffe0af).lerp(C(0xffa6c3),night);hemi.color.set(0xfff8ef).lerp(C(0xabc7ff),night)
   hemi.intensity=1.76-night*.3;sun.intensity=2.15-night*.56
   energy.color.setScalar(.54+k*(2.08+.31*sin(time*3)))
   
   if(zone!==4)motes.material.color.setHex(0xffdc89).multiplyScalar(3.3)
   shafts.visible=!town&&!player.books.includes(zone)
   chest.visible=!town&&!player.chests?.[zone]
   if(chest.visible){beacon.rotation.y=time*2;beacon.position.y=1.32+.12*sin(time*3)}
   book.visible=!player.books.includes(zone);book.position.set(.96,1.06+.04*sin(time*2),65.68);book.rotation.y=-.46;book.scale.setScalar(.57)
   if(mobile&&quality&&time>=moteTime&&time-moteTime<.04)return
   moteTime=time
   if(orbs)signals.forEach(([x,y,z],i)=>{
     tmp.position.set(x,y+.37*sin(time*2+i),z);tmp.scale.setScalar(.56+.088*cos(i+time*3));tmp.updateMatrix();orbs.setMatrixAt(i,tmp.matrix)
   })
   if(orbs)orbs.instanceMatrix.needsUpdate=true
   motes.count=mobile&&quality?64:135
   for(let i=0;i<motes.count;i++){
     const u=Math.floor(x/12)*12+sin(i*79)*17,v=Math.floor(z/12)*12+cos(i*177)*17
     tmp.position.set(u+sin(time*.35+i),height(u,v)+1.56+sin(time*.6+i)*.86+sin(i)*1.14,v)
     tmp.scale.setScalar(.009+.024*(.5+.5*cos(i+time*2)));tmp.scale.y*=2.15;if(zone===4){
       tmp.position.set(u+2*sin(time+i),height(u,v)+11-(time*1.69+313*i)%11,v+sin(i+time*.7))
       tmp.rotation.set(i+time,i*17,time*.36+i)
       tmp.scale.set(.083,.035,.052);motes.material.color.setHex(k>.5?0xffbdce:0xe3d4d7)
     }
     tmp.updateMatrix();motes.setMatrixAt(i,tmp.matrix)
   }
   motes.instanceMatrix.needsUpdate=true
 }
 let veil=0,lens
 function camera(cam,o,yaw,pitch,title,talking,dt=1/60){
   const tall=cam.aspect<.85
   if(title){
     cam.fov=tall?65:55
     cam.position.set(tall?3:-1,12.35,100)
     o.x=tall?3.47:1.8;o.z=tall?93.36:93.7;o.angle=3.05
     const d=new T.Vector3(tall?3:-1,8.27,62)
     cam.lookAt(cam.parent?cam.parent.localToWorld(d):d)
     veil=0;lens=undefined
   }else{
     const reach=o.duel?(tall?11.4:9.54):o.stage===7?(tall?9.15:8.18):tall?7.4:6.45
     const rise=cameraWalls.follow(cam,o,yaw,pitch,reach,dt)
     const pos=cam.position,h=height(o.x,o.z)
     const back=hypot(o.x-pos.x,o.z-pos.z),up=pos.y-h
     // Keep the forward direction defined even directly above the hero.
     const lead=T.MathUtils.lerp(back*(tall?.175:.37),tall?1.1:2.64,rise)
     const look=(o.duel?(tall?2.65:3.3):o.stage===7&&o.zone===0?2.68:o.stage===7&&(o.zone===1||o.zone===3)?(tall?2.26:2.64):1.62)-(talking&&!tall?1.29:0)
     const d=new T.Vector3(o.x+sin(yaw)*lead,h+look,o.z+cos(yaw)*lead)
     cam.lookAt(cam.parent?cam.parent.localToWorld(d):d)

     // Bound the whole rotating hero, including hair and idle breathing.
     // In camera space the two horizontal extremes are the half diagonal
     // of the GLB footprint. This remains valid for every character yaw.
     const theta=Math.atan2(up-look,back+lead),c=cos(theta),s=sin(theta)
     function span(radius){
       let lo=Infinity,hi=-Infinity
       for(const z of [back-radius,back+radius])for(const y of [-up-.03,2.26-up]){
         const v=(s*z+c*y)/Math.max(cam.near,c*z-s*y)
         lo=Math.min(lo,v);hi=Math.max(hi,v)
       }
       return (hi-lo)*.5
     }
     const normal=tall?69:55
     const tangent=Math.max(Math.tan(normal*PI/360),Math.min(Math.tan((normal+10)*PI/360),span(.95)/.338))
     lens=lens===undefined?tangent:T.MathUtils.damp(lens,tangent,tangent>lens?17:8,dt)
     cam.fov=Math.atan(lens)*360/PI
     // Turning the character must not pump the lens. Use the oriented
     // depth only for the final mask decision, not the lens target.
     const a=yaw-(o.angle||0),depth=.697*Math.abs(sin(a))+.626*Math.abs(cos(a))
     const fraction=span(depth)/lens,head=hypot(back,up-1.575)
     const cover=Math.max(1-T.MathUtils.smoothstep(head,1.98,2.32),
       T.MathUtils.smoothstep(fraction,.338,.354))
     // Occlusion takes priority on sudden camera reversals. Fade back
     // over 0.2 seconds once the head and the screen bounds are clear.
     veil=Math.max(cover,veil-dt/.2)
   }
   cam.userData.heroFade=veil
   cam.updateProjectionMatrix()
 }
 return {...boundary,lightScene,camera,blocks,scene,fog,cameraWalls,activate(){active=zone;surface=samples;veil=0;lens=undefined;cameraWalls.reset()}}
}
