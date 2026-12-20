import * as T from 'three'
import {people} from '../src/cutout.js'

const V=(...a)=>new T.Vector3(...a)
const {PI,sin,cos}=Math
// Rasterize the WebP alpha channel on the indexed triangles. The scale
// corresponds to the upper end of the 1080p camera test (35 percent).
function inspectAlpha(mesh,atlas){
 const image=mesh.material.map.image,W=image.width,H=image.height
 const canvas=document.createElement('canvas')
 canvas.width=W;canvas.height=H
 const c=canvas.getContext('2d');c.drawImage(image,0,0)
 const rgba=c.getImageData(0,0,W,H).data
 const {attributes:{position:p,uv},drawRange:range,index}=mesh.geometry
 const points=Array.from({length:p.count},()=>({}))
 const boxes=atlas.views.flatMap(view=>Object.entries(view.parts).map(([name,part])=>{
   const [,,w,h,,,u,v]=part
   return {name,x:u+w*.5,y:v+h*.5}
 }))
 const mask=new Uint16Array(640*640),touch=new Uint16Array(16)
 return ()=>{
   mask.fill(0);touch.fill(0)
   let all=0
   for(let i=0;i<p.count;i++){
     const q=points[i]
     q.x=320+p.getX(i)*175;q.y=96+p.getY(i)*175
     q.u=uv.getX(i)*W;q.v=(1-uv.getY(i))*H
     if(!Number.isFinite(q.x+q.y+q.u+q.v))throw Error('nonfinite '+mesh.name)
   }
   const gridCount=mesh.name==='hero'?5:4
   const gridSize=8*12*6
   for(let i=range.start;i<range.start+range.count;i+=3){
     const layer=i<gridCount*gridSize?Math.floor(i/gridSize):gridCount+Math.floor((i-gridCount*gridSize)/6)
     const bit=1<<layer
     const a=points[index.array[i]],b=points[index.array[i+1]],c=points[index.array[i+2]]
     const x1=b.x-a.x,x2=c.x-a.x,y1=b.y-a.y,y2=c.y-a.y,det=x1*y2-x2*y1
     if(Math.abs(det)<.00001)continue
     const x0=Math.ceil(Math.min(a.x,b.x,c.x)),xN=Math.max(a.x,b.x,c.x)
     const y0=Math.ceil(Math.min(a.y,b.y,c.y)),yN=Math.max(a.y,b.y,c.y)
     for(let y=y0;y<=yN;y++)for(let x=x0;x<=xN;x++){
       const s=((x-a.x)*y2-(y-a.y)*x2)/det,r=((y-a.y)*x1-(x-a.x)*y1)/det
       if(s<0||r<0||r+s>1)continue
       const u=Math.floor(a.u+s*(b.u-a.u)+r*(c.u-a.u)),v=Math.floor(a.v+s*(b.v-a.v)+r*(c.v-a.v))
       if(rgba[4*(v*W+u)+3]<92)continue
       const j=y*640+x
       all|=bit
       touch[layer]|=mask[j]|mask[j+1]|mask[j-1]|mask[j+640]|mask[j-640]
       mask[j]|=bit
     }
   }
   const names=[]
   for(let k=0;k<16;k++){
     if(!(all&1<<k))continue
     const i=k<gridCount?k*117+58:gridCount*117+(k-gridCount)*4
     const center=(attr,span)=>span*(k<gridCount?attr(i):.5*(attr(i)+attr(i+2)))
     const x=center(i=>uv.getX(i),atlas.size[0]),y=center(i=>1-uv.getY(i),atlas.size[1])
     names[k]=boxes.find(b=>Math.abs(b.x-x)+Math.abs(b.y-y)<.1)?.name
     if(mesh.name==='hero'&&Math.abs(x-238)+Math.abs(y-1368)<.1)names[k]='glove'
     if(!names[k])throw Error('unmapped layer '+k+' '+mesh.name+' '+x+' '+y)
   }
   const body=names.indexOf('body')
   if(body<0)throw Error('no torso '+mesh.name)
   let group=1<<body
   const adjacent=[]
   for(let k=0;k<names.length;k++){
     const name=names[k]
     // In a side roll the second copy of arm1 is the glove on the near arm.
     // Its contact is with the sleeve. The far arm attaches to the torso.
     const glove=name==='arm1'&&names.indexOf(name)!==k
     const socket=glove?names.indexOf('arm0'):body
     if(name&&/^(arm|leg|h[0-9])/.test(name)&&!((touch[k]&1<<socket)||(touch[socket]&1<<k)))adjacent.push(glove?'glove':name)
   }

   for(let j=0;j<16;j++){
     const old=group
     for(let k=0;k<16;k++)if(group&1<<k||group&touch[k])group|=1<<k|touch[k]
     if(group===old)break
   }
   return {gap:all&~group,adjacent}
 }
}
function signed(J,side,roll){
 const unroll=p=>p.clone().applyAxisAngle(V(1,0,0),-roll)
 const pole=(a,b,c,dir)=>{
   const h=unroll(J[b+side]).sub(unroll(J[a+side]).lerp(unroll(J[c+side]),.5))
   return h.dot(dir)
 }
 const s=side==='R'?-1:1
 const knee=pole('hip','knee','ankle',V(.08*s,0,1))
 const elbow=pole('shoulder','elbow','wrist',V(.4*s,-.54,-1))
 return {knee,elbow}
}
function span(a){return Math.max(...a)-Math.min(...a)}
export async function verify(g){
 const atlases={}
 await Promise.all(people.map(async name=>{atlases[name]=await (await fetch('./assets/art/cast/'+name+'.json')).json()}))
 const cam=new T.PerspectiveCamera(),a=g.actor('hero')
 const stats={postures:0,badKnee:0,badElbow:0,disconnected:0,indirect:0,parts:{},examples:{},links:0,steps:0,over6:0,maxCm:0,
   transitions:0,transitionOver:0,transitionMax:0,byMove:{}}
 const wrists=[[],[]],pelvis=[],screen=[[],[]]
 for(let i=0;i<180;i++){
   a.pose({x:0,z:37-i*5.6/120,angle:PI,sword:0},i/120)
   if(i<60)continue
   cam.rotation.set(0,0,0)
   a.root.billboard(cam)
   wrists[0].push(a.projected.wristR.y);wrists[1].push(a.projected.wristL.y)
   pelvis.push(a.frame.J.pelvis.y)
   cam.rotation.x=-.41
   a.root.billboard(cam)
   screen[0].push(a.projected.wristR.y);screen[1].push(a.projected.wristL.y)
 }
 stats.pelvis=100*span(pelvis);stats.hands=wrists.map(a=>100*span(a)/2.15);stats.pitch41=screen.map(a=>100*span(a)/2.15)
 function check(actor,alpha,phase){
   const {J,curl}=actor.frame
   let knee=false,elbow=false
   for(const s of ['R','L']){
     const d=signed(J,s,(curl?.turn||0)*2*PI)
     if(d.knee<-.00001)knee=true
     if(d.elbow<-.00001)elbow=true
   }
   const {gap,adjacent}=alpha()
   if(adjacent.length){
     stats.indirect++
     const k=actor.paper.name+'/'+actor.view+'/'+phase.split(' ')[0]+'/'+adjacent.join(',')
     stats.parts[k]=(stats.parts[k]||0)+1
   }
   stats.postures++
   if(gap)stats.disconnected++
   if(knee)stats.badKnee++
   if(elbow)stats.badElbow++
   if(knee||elbow||gap){
     const note=[actor.paper.name,actor.view,phase.split(' ')[0],knee?'k':'',elbow?'e':'',gap].join('/')
     stats.examples[note]=(stats.examples[note]||0)+1
   }
 }
 const directions=[0,PI*.5,-PI*.5,PI,PI*.25]
 for(const name of people){
   const actor=g.actor(name),read=inspectAlpha(actor.paper,atlases[name])
   for(const angle of directions)for(const pace of [.39,1])for(let i=0;i<12;i++){
     const u=2*PI*i/12
     cam.rotation.set(-.41,0,0)
     actor.pose({x:0,z:37,sword:0,previewStep:u,angle,pace},1+i/60)
     actor.root.billboard(cam);check(actor,read,'gait '+i)
   }
 }
 const read=inspectAlpha(a.paper,atlases.hero)
 const script=[['idle',26],['talk',33],['walk',39],['run',42],['turn',28],['stop',22],['guard',32],
   ['slash1',15],['slash2',15],['slash3',15],['recover',24],['hit',26],['cast',36],['shout',36],
   ['roll',27],['idle',13],['fall',34]]
 for(const angle of directions){
   let x=0,z=40,time=0,prior
   for(const [move,count] of script)for(let i=0;i<count;i++){
     const t=i/60,speed=move==='walk'?2:['turn','run'].includes(move)?5.6:move==='roll'?11:0
     const yaw=angle+(move==='turn'?PI*.5:0)
     x+=sin(yaw)*speed/60;z+=cos(yaw)*speed/60
     const o={x,z,angle:yaw,sword:0,talking:move==='talk',guard:['guard','recover','hit'].includes(move)||move.startsWith('slash')}
     if(move.startsWith('slash')){
       o.combo=Number(move.at(-1));o.previousCombo=o.combo-1;o.slash=.25-t
     }
     if(move==='recover'){o.combo=3;o.recovery=Math.max(0,.102-t)}
     if(move==='hit'){o.flash=Math.max(0,.1-t);o.hitAngle=angle+PI}
     if(move==='shout'||move==='cast'){o.cast=Math.max(0,.52-t);o.shout=move==='shout'}
     if(move==='roll')o.roll=.45-t
     if(move==='fall'){o.fall=Math.min(1,t*2.8);o.dead=1.8-t}
     a.pose(o,time);time+=1/60
     cam.rotation.set(-.41,0,0)
     a.root.billboard(cam)
     check(a,read,move+' '+i)
     const {J}=a.frame
     if(angle===0&&prior&&!(move==='hit'&&i<3)){
       let max=0,bone
       for(const k in J){
         const d=100*J[k].distanceTo(prior[k])
         if(d>max){max=d;bone=k}
         stats.links++
       }
       stats.maxCm=Math.max(stats.maxCm,max)
       stats.steps++
       const row=stats.byMove[move]??={max:0,over:0}
       if(max>row.max)Object.assign(row,{max:+max.toFixed(3),bone,i})
       if(max>6){stats.over6++;row.over++}
       if(i===0){
         stats.transitions++;stats.transitionMax=Math.max(max,stats.transitionMax)
         if(max>6){stats.transitionOver++;row.start=max}
       }
     }
     prior=J
   }
 }
 return stats
}
