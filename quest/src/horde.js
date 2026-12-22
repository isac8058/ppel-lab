import * as T from 'three'
import {breathe} from './atmosphere.js'
import {height} from './world.js'
import {arena,regions,restored} from './data/regions.js'
import {kind as spark} from './particles.js'
import {colors,rank,charge} from './special.js'
import {maxHP,maxMP} from './player.js'
import {halfArc,atAngle,reach,wrap} from './motion.js'

// A crowd of small monsters made to be swept away. They fall in one blow, never
// take the last health of the hero and never block a step. Each kind is one
// instanced body, one outline and one shadow, whatever the size of the crowd.
const {sin,cos,random,PI,hypot,min,max,abs,floor}=Math
const flyer={bat:1.05,drone:.85},jumper={slime:1,mushroom:1}
const pace={slime:4.1,bat:4.7,mushroom:3.8,drone:4.5,wolf:5.3}
const stature={slime:.74,bat:.74,mushroom:.56,drone:.55,wolf:.5}
const centre={x:arena[0],z:arena[1]}

// One vertex list from the parts of a model. Wings and legs keep their swing.
function bake(source){
 const pos=[],normal=[],color=[],swing=[],index=[],v=new T.Vector3(),m=new T.Matrix3()
 source.updateMatrixWorld(true)
 const back=source.matrixWorld.clone().invert(),place=new T.Matrix4()
 source.traverse(o=>{
   if(!o.isMesh||o.name==='Outline')return
   const g=o.geometry,p=g.attributes.position,n=g.attributes.normal,c=g.attributes.color,start=pos.length/3
   place.multiplyMatrices(back,o.matrixWorld);m.getNormalMatrix(place)
   const side=/ArmL$/.test(o.name)?1:/ArmR$/.test(o.name)?-1:/LegL$/.test(o.name)?-1:/LegR$/.test(o.name)?1:0
   for(let i=0;i<p.count;i++){
     const far=/^wolf/.test(o.name)?max(0,-p.getY(i)):abs(p.getX(i))
     v.fromBufferAttribute(p,i).applyMatrix4(place);pos.push(v.x,v.y,v.z)
     v.fromBufferAttribute(n,i).applyMatrix3(m).normalize();normal.push(v.x,v.y,v.z)
     if(c)color.push(c.getX(i),c.getY(i),c.getZ(i));else color.push(1,1,1)
     swing.push(side*far)
   }
   if(g.index)for(let i=0;i<g.index.count;i++)index.push(start+g.index.getX(i))
   else for(let i=0;i<p.count;i++)index.push(start+i)
 })
 const geo=new T.BufferGeometry()
 for(const [name,list,size] of [['position',pos,3],['normal',normal,3],['color',color,3],['swing',swing,1]])geo.setAttribute(name,new T.Float32BufferAttribute(list,size))
 geo.setIndex(index)
 return geo
}
const steps=new T.DataTexture(new Uint8Array([35,89,179,249]),4,1,T.RedFormat)
steps.minFilter=steps.magFilter=T.NearestFilter;steps.needsUpdate=true

export function horde(g){
 const limit=g.mobile?58:112,units=[],forms={},packs=new Set(),group=new T.Group()
 group.name='Horde';g.scene.add(group)
 const pose=new T.Object3D(),tint=new T.Color(),beat={value:0},rim={value:new T.Color()},eye=new T.Vector3()
 pose.rotation.order='YXZ'
 let chain=0,quiet=9,best=0,nibble=0,rest=0,ready=false,clock=0,heard=0,blow=0
 const shade=new T.InstancedMesh(new T.CircleGeometry(1,14).rotateX(-PI/2),
   new T.MeshBasicMaterial({color:0x251831,opacity:.24,transparent:true,depthWrite:false}),limit)
 shade.frustumCulled=false;shade.count=0;shade.renderOrder=1;group.add(shade)

 // Wings beat and legs run in the vertex shader. Every copy has its own time.
 function moving(name,shader){
   shader.uniforms.beat=beat
   const way=name==='wolf'?'transformed.z+=swing*.95*sin(beat*13.+phase);':
     flyer[name]?`transformed.y+=abs(swing)*${name==='bat'?'.85*sin(beat*19.+phase)':'.42*sin(beat*31.+phase)'};`:''
   shader.vertexShader='attribute float swing;uniform float beat;\n'+shader.vertexShader.replace('#include <begin_vertex>',
     '#include <begin_vertex>\n float phase=float(gl_InstanceID)*1.73;\n '+way)
 }
 function form(name){
   if(forms[name])return forms[name]
   const source=g.actor.shape?.(name)
   if(!source)return null
   const geo=bake(source),skin=new T.MeshToonMaterial({vertexColors:true,gradientMap:steps})
   skin.onBeforeCompile=shader=>{
     breathe(shader);moving(name,shader);shader.uniforms.rim=rim
     // A coloured edge keeps dark bodies readable on dark ground.
     shader.fragmentShader='uniform vec3 rim;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',
       'outgoingLight+=diffuseColor.rgb*.22+(rim*.85+.1)*pow(max(0.,1.-abs(dot(normal,normalize(vViewPosition)))),2.2);\n#include <opaque_fragment>')
   }
   skin.customProgramCacheKey=()=>'horde'+name
   const line=new T.MeshBasicMaterial({color:0x322037,side:T.BackSide})
   line.onBeforeCompile=shader=>{
     breathe(shader);moving(name,shader)
     shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
     vec3 way=normalize(normalMatrix*(mat3(instanceMatrix)*normal));
     gl_Position.xy+=way.xy*vec2(projectionMatrix[0][0]/projectionMatrix[1][1],1.)*.0046*gl_Position.w;
     gl_Position.z+=.000015*gl_Position.w;`)
   }
   line.customProgramCacheKey=()=>'hordeline'+name
   const body=new T.InstancedMesh(geo,skin,limit),shell=new T.InstancedMesh(geo,line,limit)
   shell.instanceMatrix=body.instanceMatrix
   body.setColorAt(0,tint.setHex(0xffffff))
   for(const m of [body,shell]){m.frustumCulled=false;m.count=0;group.add(m)}
   body.receiveShadow=true
   return forms[name]={body,shell,count:0}
 }
 const alive=u=>u.state==='rise'||u.state==='wait'||u.state==='run'||u.state==='bite'
 const hue=()=>regions[g.p.duel?g.boss?.seal>=0?g.boss.seal:4:max(0,g.p.zone)].color
 function reset(){
   units.length=0;packs.clear();chain=0;quiet=9;nibble=1;rest=0;ready=false
   shade.count=0
   for(const f of Object.values(forms))f.body.count=f.shell.count=0
 }
 function add(name,x,z,delay,state='run'){
   if(units.length>=limit||!form(name))return
   const size=stature[name]*(.82+.4*random())
   units.push({name,x,z,y:0,angle:random()*7,size,state:'rise',next:state,delay,t:0,phase:random()*7,slot:random()*7,
     near:1.35+random()*1.9,pace:pace[name]*(.85+.3*random()),flash:0,bump:0,tone:[.84+.32*random(),.84+.32*random(),.84+.32*random()],vx:0,vz:0,vy:0,spin:0,tilt:0,wind:0,land:0})
 }
 // A crowd waits around each monster of the road.
 function pack(i){
   const m=regions[g.p.zone].mobs[i],n=g.mobile?14:22
   for(let j=0;j<n;j++){
     const row=floor(j/6),x=(j%6-2.5)*1.32+(random()-.5)*.7+(row%2?.3:-.3),z=m.z-1.2-row*1.5+(random()-.5)*.7
     add(m.kind,x,z,0,'wait')
   }
 }
 // A ring closes in from the edge of the arena.
 function surge(n,name){
   const b=g.boss,edge=g.p.duel?11.7:13.2,turn=random()*7
   name??=regions[g.p.duel?max(0,b?.seal??0):g.p.zone].mobs[floor(random()*5)].kind
   n=min(n,limit-units.length);rest=0
   for(let j=0;j<n;j++){
     const a=turn+j*2.399,r=edge-1.8*random()*(j%3)
     add(name,centre.x+sin(a)*r,centre.z+cos(a)*r,.05+.62*j/n)
   }
   if(n>5){g.sound.play('cry',.5,.72,b||g.p,true);g.fx.ring(b||g.p,12,hue(),.8)}
 }
 function contain(u){
   if(u.next==='wait'||u.road){u.road=true;u.x=max(-4.05,min(4.05,u.x));u.z=max(-47.4,u.z);return}
   const x=u.x-centre.x,z=u.z-centre.z,d=hypot(x,z),r=g.p.duel?12.3:14.1
   if(d>r){u.x=centre.x+x*r/d;u.z=centre.z+z*r/d}
 }

 // Thrown by a blow. The angle is the way it flies.
 function launch(u,a,power=1,delay=0,tone=0){
   if(!alive(u)&&u.state!=='caught')return false
   Object.assign(u,{state:'doomed',t:0,delay,away:a,power,shade:tone})
   return true
 }
 function fly(u){
   const s=(6.5+random()*4.5)*u.power
   u.state='fly';u.t=0;u.vx=sin(u.away)*s;u.vz=cos(u.away)*s;u.vy=max(u.vy,(4.6+random()*4.2)*(.7+.3*u.power))
   u.spin=(random()<.5?-1:1)*(9+random()*11);u.flash=.1;u.bounce=0
   knock(u)
 }
 function knock(u){
   const p=g.p,y=height(u.x,u.z)+u.y+.45,color=u.shade||hue()
   chain++;quiet=0;best=max(best,chain);p.swept=(p.swept||0)+1
   charge(g,.09)
   if(g.boss?.seal!==4)p.mp=min(maxMP(p),+(p.mp+.25).toFixed(2))
   if(chain%10===0&&p.hp<maxHP(p))p.hp=min(maxHP(p),+(p.hp+maxHP(p)*.02).toFixed(2))
   const d=g.fx.dust
   d.put(u.x,y,u.z,0,0,0,.15,.95,color,spark.flare,{power:1.5})
   for(let j=0,n=d.many(5);j<n;j++){
     const a=u.away+(random()-.5)*1.7,s=5+random()*7
     d.put(u.x,y,u.z,sin(a)*s,1+random()*5,cos(a)*s,.3+random()*.25,.05,j%2?color:0xfff3cf,spark.streak,{power:3,gravity:9,drag:2.6})
   }
   if(clock-heard>.042){
     heard=clock
     g.sound.play('snap',.34,.82+min(1.15,chain*.021),u)
     if(chain%3===1)g.sound.play('cut',.2,.9+min(.9,chain*.018),u)
   }
 }
 function burst(u){
   const d=g.fx.dust,y=height(u.x,u.z)+u.y+.25,color=u.shade||hue()
   for(let j=0,n=d.many(6);j<n;j++){
     const a=random()*7,s=1.5+random()*3.4
     d.put(u.x,y,u.z,sin(a)*s,1.5+random()*3.6,cos(a)*s,.45+random()*.4,j%3?.085:.13,j%2?color:0xffffff,j%3?spark.shard:spark.glow,{power:1.8,gravity:8,drag:1})
   }
   d.put(u.x,y,u.z,0,.5,0,.5,.62,0xcbb6c8,spark.smoke,{drag:1.5,power:.8})
   // A last light returns to the hero.
   const t=.45+random()*.25
   d.put(u.x,y,u.z,(g.p.x-u.x)/t,(height(g.p.x,g.p.z)+1.2-y)/t+4.5*t,(g.p.z-u.z)/t,t,.06,0xffe39a,spark.glow,{power:2.4,gravity:9})
 }
 // The camera, the ground and the pause grow with the size of the sweep.
 function feel(n,o){
   if(!n)return
   g.trauma=min(1,(g.trauma||0)+min(.42,.07+.026*n))
   if(n<7||clock-blow<.5)return
   blow=clock
   g.sound.play('boss',min(.6,.3+n*.012),1.5,o,true);g.fx.ripple(o,.8,min(.034,.012+n*.0008),1.5,.55)
   g.fx.light(o,hue(),min(80,24+n*2.2),.4)
   if(g.mobile&&navigator.vibrate)navigator.vibrate(min(60,20+n*2))
 }

 // Every unit within r of a point, in the order the wave reaches it.
 function wave(o,r,{power=1,speed=26,tone=0,delay=0}={}){
   let n=0
   for(const u of units){
     const x=u.x-o.x,z=u.z-o.z,d=hypot(x,z)
     if(d<=r&&launch(u,d>.05?Math.atan2(x,z):random()*7,power,delay+d/speed,tone))n++
   }
   feel(n,o)
   return n
 }
 // The blade reaches further into the crowd than into a single opponent.
 function slash(stroke,end){
   if(!units.length)return
   const p=g.p,{combo,angle,cursor}=stroke,last=combo===3,r=reach(combo)+.95+.2*p.sword+(last?.9:0),half=halfArc(combo)
   let n=0
   for(const u of units){
     if(!alive(u))continue
     const x=u.x-p.x,z=u.z-p.z,d=hypot(x,z)
     if(d>r)continue
     const a=Math.atan2(x,z),off=wrap(a-angle)
     if(d>1&&abs(off)>=half+.12)continue
     const at=d>1?max(0,min(1,atAngle(combo,off))):end
     if(at>end||at<cursor)continue
     if(launch(u,a+(combo===2?-.55:.55)*(d>1?1:0),(last?1.45:1)+.06*p.sword,last?d*.012:0))n++
   }
   if(!n)return
   stroke.swept=(stroke.swept||0)+n;feel(n,p)
   if(!stroke.held){
     stroke.held=true;p.contactPhase??=end
     g.freeze=max(g.freeze||0,min(.075,.028+.007*n))
   }
   if((last||stroke.swept>=6)&&!stroke.gale){stroke.gale=true;g.fx.ring(p,r+.8,hue(),last?.42:.3)}
 }
 // A finisher holds the whole crowd. It hangs in the air, stands frozen or
 // whirls around the hero until the last beat.
 function gather(r,level,way='whirl'){
   let n=0
   for(const u of units){
     const x=u.x-g.p.x,z=u.z-g.p.z,d=hypot(x,z)
     if(!alive(u)||d>r+2)continue
     Object.assign(u,{state:'caught',way,t:0,flash:.08,orbit:Math.atan2(x,z),far:d,lift:.8+random()*2.4,want:2.4+random()*2.7,shade:colors[level]});n++
   }
   return n
 }
 function release(level){
   let n=0
   for(const u of units)if(u.state==='caught'&&launch(u,Math.atan2(u.x-g.p.x,u.z-g.p.z)+(random()-.5)*.5,1.5+.25*level,random()*.17,colors[level]))n++
   if(n){feel(n,g.p);g.fx.ring(g.p,13+level,colors[level],.6)}
   return n
 }
 // The end of a boss takes its whole army along.
 function clear(o){return wave(o,99,{power:1.5,speed:34,delay:.05})}
 function fade(u){u.state='doomed';u.t=0;u.delay=random()*.3;u.silent=true}
 function vanish(){for(const u of units)if(alive(u)||u.state==='caught')fade(u)}
 function pierce(b,r){
   let n=0
   for(const u of units)if(alive(u)&&(u.x-b.x)**2+(u.z-b.z)**2<r*r&&launch(u,b.angle+(random()-.5)*1.5,1.25))n++
   return n
 }

 function step(dt){
   const p=g.p,b=g.boss
   clock+=dt;beat.value+=dt;quiet+=dt;rest+=dt;nibble-=dt
   if(quiet>2.8)chain=0
   if(p.zone<0&&!p.duel){if(units.length)reset();return draw()}
   if(!p.duel&&!restored(p)&&!g.restoring)regions[p.zone].mobs.forEach((m,i)=>{
     if(packs.has(i)||p.defeated.includes(i)||p.z-m.z>31||p.z<m.z-3)return
     packs.add(i);pack(i)
   })
   if(b?.seen&&b.hp>0&&!g.finishing){
     // A ready special always finds a crowd worth using it on.
     const now=rank(p)>0
     if(now&&(!ready||rest>7)&&units.filter(alive).length<(g.mobile?20:36))surge(g.mobile?26:46)
     else if(rest>7.5&&units.filter(alive).length<(g.mobile?8:14))surge(g.mobile?14:24)
     ready=now
   }
   // Those left behind on the road melt away.
   for(const u of units)if(u.road&&alive(u)&&(b?.seen||u.z>p.z+24))fade(u)
   const run=units.filter(u=>u.state==='run')
   for(const u of units)move(u,dt,p,b)
   // Neighbours keep a small distance so the crowd reads as many bodies.
   for(let i=0;i<run.length;i++)for(let j=i+1;j<run.length;j++){
     const u=run[i],v=run[j],x=u.x-v.x,z=u.z-v.z,r=.62*(u.size+v.size)*.95
     if(abs(x)>r||abs(z)>r)continue
     const d=hypot(x,z)
     if(d>=r||!d)continue
     const k=(r-d)/d*.5*min(1,dt*14)
     u.x+=x*k;u.z+=z*k;v.x-=x*k;v.z-=z*k
   }
   for(const u of run)contain(u)
   // One at a time may bite. It is a nudge and never the last blow.
   if(nibble<=0&&!p.dead&&!p.immune&&!g.release&&!g.finishing){
     const list=run.filter(u=>u.state==='run'&&hypot(u.x-p.x,u.z-p.z)<2.7)
     if(list.length){const u=list[floor(random()*list.length)];u.state='bite';u.t=0;u.bit=false;nibble=1.25}
   }
   for(let i=units.length-1;i>=0;i--)if(units[i].state==='gone')units.splice(i,1)
   draw()
 }
 function move(u,dt,p,b){
   u.t+=dt;u.flash=max(0,u.flash-dt);u.land=max(0,u.land-dt)
   const x=p.x-u.x,z=p.z-u.z,d=hypot(x,z)
   if(u.state==='rise'){
     if(u.t<u.delay)return
     if(!u.up){u.up=true;g.fx.dust.put(u.x,height(u.x,u.z)+.2,u.z,0,.7,0,.5,.5,hue(),spark.smoke,{drag:1.4,power:1});u.angle=Math.atan2(x,z)}
     if(u.t>u.delay+.42){u.state=u.next;u.t=0}
   }else if(u.state==='wait'){
     u.angle+=wrap(Math.atan2(x,z)-u.angle)*min(1,dt*5)
     if(d<12.5||p.z<u.z+9){u.state='run';u.t=0}
   }else if(u.state==='run'||u.state==='bite'){
     u.slot+=dt*.22
     const tx=p.x+sin(u.slot)*u.near-u.x,tz=p.z+cos(u.slot)*u.near-u.z,far=hypot(tx,tz)
     u.angle+=wrap(Math.atan2(x,z)-u.angle)*min(1,dt*9)
     if(p.dead)return
     if(u.state==='bite'){
       if(u.t<.4)u.wind=u.t/.4
       else{
         u.wind=0
         if(d>.75){u.x+=x/d*dt*8.5;u.z+=z/d*dt*8.5}
         if(!u.bit&&d<1.35){
           u.bit=true
           if(!p.immune&&!p.roll){
             const n=min(p.hp-1,+(1.1+.45*max(0,p.zone)).toFixed(1))
             if(n>0){p.hp=+(p.hp-n).toFixed(2);g.red=max(g.red||0,.16);g.sound.play('heavy',.2,1.35,u);g.ui.float(p,'−'+n,'hurt',2.26)}
           }
         }
         if(u.t>.66){u.state='run';u.t=0}
       }
     }else if(far>.25){
       const s=min(far,u.pace*dt*(d>7?1.35:1));u.x+=tx/far*s;u.z+=tz/far*s;u.go=1
     }else u.go=max(0,(u.go||0)-dt*5)
     if(d<.72&&u.state==='run'){u.x-=x/(d||1)*(.72-d);u.z-=z/(d||1)*(.72-d)}
     if(b?.hp>0&&b.seen){const q=u.x-b.x,w=u.z-b.z,e=hypot(q,w);if(e<2.1&&e){u.x+=q/e*(2.1-e);u.z+=w/e*(2.1-e)}}
     if(p.roll>.05&&d<1.15)launch(u,p.angle+(random()-.5)*1.9,.95)
   }else if(u.state==='caught'&&u.way!=='whirl'){
     const toss=u.way==='toss',k=1-Math.exp(-dt*(toss?9:14))
     u.y+=((toss?u.lift*.62+.2*sin(u.t*5+u.slot):.12+.08*abs(sin(u.t*28+u.slot)))-u.y)*k
     // Those that hang in the air drift away from the hero and out of the view.
     if(toss){const far=max(d,3.9+.9*abs(sin(u.slot*3))),e=d>.05?d:1;u.x-=x/e*(far-d)*k;u.z-=z/e*(far-d)*k}
     u.tilt+=((toss?.9*sin(u.slot+u.t*3):0)-u.tilt)*k;u.angle+=dt*(toss?3:0);u.vy=0
   }else if(u.state==='caught'){
     const k=1-Math.exp(-dt*5)
     u.far+=(u.want-u.far)*k;u.orbit+=dt*(7.5-u.far*.55);u.y+=(u.lift-u.y)*k
     u.x=p.x+sin(u.orbit)*u.far;u.z=p.z+cos(u.orbit)*u.far;u.angle=u.orbit+PI/2;u.tilt+=dt*9;u.vy=0
   }else if(u.state==='doomed'){
     if(u.t<u.delay)return
     if(u.silent){burst(u);u.state='gone'}else fly(u)
   }else if(u.state==='fly'){
     u.vy-=19*dt;u.x+=u.vx*dt;u.z+=u.vz*dt;u.y+=u.vy*dt;u.tilt+=u.spin*dt
     if(u.t>.95||u.y<=0&&u.vy<0){
       if(!u.bounce&&u.t<.62){u.bounce=1;u.y=0;u.vy=3.2;u.vx*=.55;u.vz*=.55}
       else{burst(u);u.state='gone'}
     }
   }
 }
 function draw(){
   for(const f of Object.values(forms))f.count=0
   let shadows=0
   if(!units.length&&!shade.count)return
   rim.value.set(hue());g.scene.worldToLocal(eye.copy(g.cam.position))
   for(const u of units){
     const f=form(u.name)
     if(!f||u.state==='gone'||u.state==='rise'&&u.t<u.delay)continue
     const t=beat.value*(u.go?1:.6)+u.phase,ground=height(u.x,u.z)
     let s=u.size,y=u.y,sy=1,tilt=u.tilt,lean=0
     if(u.state==='rise'){const k=min(1,(u.t-u.delay)/.42);s*=k*(1+1.1*sin(k*PI)*(1-k)+.12*sin(k*PI))}
     if(alive(u)){
       tilt=0
       if(flyer[u.name]){y=flyer[u.name]*.72+.14*sin(t*4.3);lean=.2*(u.go||0)}
       else if(jumper[u.name]){const h=abs(sin(t*6.6));y=.42*h*(u.go?1:.35);sy=.8+.36*h}
       else{y=.1*abs(sin(t*9));lean=.1*sin(t*9)*(u.go||0)}
       if(u.state==='bite'){const w=u.wind;sy*=1-.3*w;lean-=.4*w;if(u.t>.4)y+=.55*sin(min(1,(u.t-.4)/.26)*PI)}
       u.y=0
       if(p0().dead)y+=.35*abs(sin(t*7))
     }
     pose.position.set(u.x,ground+y,u.z)
     pose.rotation.set(lean+tilt,u.angle,tilt*.4)
     // Bodies shrink away before they fill the lens, thrown ones earlier.
     const lens=hypot(u.x-eye.x,ground+y-eye.y,u.z-eye.z)
     s*=max(.001,min(1,alive(u)?(lens-1.5)/2.6:u.state==='caught'&&u.way==='toss'?(lens-4.4)/5:(lens-2.8)/4.6))
     const wide=s/Math.sqrt(sy)
     pose.scale.set(wide,s*sy,wide);pose.updateMatrix();f.body.setMatrixAt(f.count,pose.matrix)
     const hot=u.state==='bite'&&u.wind>0
     if(u.flash)tint.setScalar(7);else tint.setRGB(...u.tone)
     if(hot)tint.setRGB(1.4+1.8*u.wind,.55,.45)
     else if(u.state==='caught')tint.lerp(new T.Color(u.shade),.45).multiplyScalar(1.5)
     f.body.setColorAt(f.count++,tint)
     const air=max(.25,1-y*.28)
     pose.position.set(u.x,ground+.055,u.z);pose.rotation.set(0,0,0);pose.scale.setScalar(.72*s*air);pose.updateMatrix();shade.setMatrixAt(shadows++,pose.matrix)
   }
   shade.count=shadows;shade.instanceMatrix.needsUpdate=true
   for(const f of Object.values(forms)){
     f.body.count=f.shell.count=f.count;f.body.instanceMatrix.needsUpdate=true;f.body.instanceColor.needsUpdate=true
   }
 }
 const p0=()=>g.p
 return {step,reset,surge,slash,wave,gather,release,clear,vanish,pierce,units,
   // The shapes of a land exist before the first crowd arrives.
   prepare(zone){const list=p0().duel?regions.map(r=>r.kind).concat('bat'):zone<0?[]:regions[zone].mobs.map(m=>m.kind);for(const k of new Set(list))form(k)},
   near(r){const p=p0();return units.some(u=>alive(u)&&(u.x-p.x)**2+(u.z-p.z)**2<r*r)},
   nearest(r,turn){
     const p=p0();let a=null,most=r
     for(const u of units){
       if(!alive(u))continue
       const d=hypot(u.x-p.x,u.z-p.z),way=Math.atan2(u.x-p.x,u.z-p.z)
       if(d<most&&abs(wrap(way-p.angle))<=turn){most=d;a=way}
     }
     return a
   },
   get count(){let n=0;for(const u of units)if(alive(u)||u.state==='caught')n++;return n},
   get chain(){return chain},get best(){return best}}
}
