import * as T from 'three'

// Convex primitives are shared by every instance. Cache their unique planes
// in model space, then transform only once when the land is built.
const cache=new WeakMap()
function template(geometry){
 if(cache.has(geometry))return cache.get(geometry)
 const p=geometry.attributes.position,index=geometry.index
 const points=[],planes=[]
 for(let i=0;i<p.count;i++){
   const v=new T.Vector3().fromBufferAttribute(p,i)
   if(!points.some(q=>q.distanceToSquared(v)<1e-10))points.push(v)
 }
 const vertex=i=>new T.Vector3().fromBufferAttribute(p,index?index.getX(i):i)
 for(let i=0;i<(index||p).count;i+=3){
   const plane=new T.Plane().setFromCoplanarPoints(vertex(i),vertex(i+1),vertex(i+2))
   if(!planes.some(q=>q.normal.dot(plane.normal)>.999999))planes.push(plane)
 }
 const data={points,planes}
 cache.set(geometry,data)
 return data
}

function hull(points){
 points.sort((a,b)=>a.x-b.x||a.z-b.z)
 const side=()=>{
   const stack=[]
   for(const p of points){
     while(stack.length>1){
       const a=stack.at(-2),b=stack.at(-1)
       if((b.x-a.x)*(p.z-a.z)-(b.z-a.z)*(p.x-a.x)>1e-7)break
       stack.pop()
     }
     stack.push(p)
   }
   stack.pop()
   return stack
 }
 const a=side()
 points.reverse()
 return a.concat(side())
}

// Clip the 3D rock at head height before projecting its outline.
// A high overhang can stop the camera without stopping a walker.
function footprint(points,top){
 const low=points.filter(p=>p.y<=top)
 for(const a of points)if(a.y>top)for(const b of points)if(b.y<top)
   low.push(a.clone().lerp(b,(top-a.y)/(b.y-a.y)))
 const edge=hull(low)
 if(edge.length<3)return
 const x=edge.reduce((s,p)=>s+p.x,0)/edge.length,z=edge.reduce((s,p)=>s+p.z,0)/edge.length
 const sides=edge.map((a,i)=>{
   const b=edge[(i+1)%edge.length],n=Math.hypot(b.x-a.x,b.z-a.z)
   const u=(b.z-a.z)/n,v=(a.x-b.x)/n
   return {u,v,k:u*a.x+v*a.z}
 })
 return {x,z,sides,r:Math.max(...edge.map(p=>Math.hypot(p.x-x,p.z-z)))}
}
export function grid(items){
 const cells=new Map(),key=(x,z)=>x*4096+z
 for(const o of items){
   for(let x=Math.floor((o.x-o.r)/5);x<=Math.floor((o.x+o.r)/5);x++)
   for(let z=Math.floor((o.z-o.r)/5);z<=Math.floor((o.z+o.r)/5);z++){
     const k=key(x,z)
     if(!cells.has(k))cells.set(k,[])
     cells.get(k).push(o)
   }
 }
 const seen=new Set()
 return (x,z,r,fn)=>{
   seen.clear()
   for(let i=Math.floor((x-r)/5);i<=Math.floor((x+r)/5);i++)
   for(let j=Math.floor((z-r)/5);j<=Math.floor((z+r)/5);j++){
     const list=cells.get(key(i,j))
     if(!list)continue
     for(const o of list){
       if(seen.has(o)||o.disabled)continue
       seen.add(o)
       if(fn(o))return true
     }
   }
   return false
 }
}

// Intersect a segment with a convex volume expanded by the near plane margin.
export function entry(o,x,y,z,dx,dy,dz,pad=0){
 let first=0,last=1
 for(const p of o.planes){
   const d=p.x*x+p.y*y+p.z*z+p.c-pad,v=p.x*dx+p.y*dy+p.z*dz
   if(Math.abs(v)<1e-9){if(d>0)return Infinity;continue}
   if(v<0)first=Math.max(first,-d/v)
   else last=Math.min(last,-d/v)
   if(first>last)return Infinity
 }
 return first
}

export function solids(height,blocks){
 const shapes=[]
 function add(geo,matrix,walk){
   const data=template(geo),normal=new T.Matrix3().getNormalMatrix(matrix)
   const points=data.points.map(v=>v.clone().applyMatrix4(matrix))
   const c=new T.Vector3().setFromMatrixPosition(matrix)
   const planes=data.planes.map(p=>{
     const q=p.clone().applyMatrix4(matrix,normal)
     return {...q.normal,c:q.constant}
   })
   const r=Math.max(...points.map(p=>Math.hypot(p.x-c.x,p.z-c.z)))
   const shape={x:c.x,z:c.z,r,planes,geo,matrix}
   shapes.push(shape)
   if(walk){
     const ground=height(c.x,c.z),b=footprint(points,ground+2.13)
     if(b){b.h=Math.max(...points.map(p=>p.y))-ground;blocks.push(b)}
   }
   return shape
 }
 function finish(gates){
   for(const {group,b} of gates){
     group.updateMatrix()
     for(const m of group.children){
       m.updateMatrix()
       add(m.geometry,group.matrix.clone().multiply(m.matrix)).gate=b
     }
   }
   const query=grid(shapes)
   let distance=Infinity,rise=0,previous=new Set(),lastX,lastZ
   function ray(x,y,z,dx,dy,dz,faded){
     let limit=1
     query(x+dx*.5,z+dz*.5,.24+Math.hypot(dx,dz)*.5,o=>{
       if(o.gate?.disabled)return
       const t=entry(o,x,y,z,dx,dy,dz,.19)
       if(t<limit)limit=t
       if(t*Math.hypot(dx,dz)<2.35&&o.fade)faded.add(o)
     })
     const n=Math.ceil(Math.hypot(dx,dz)/.15)
     for(let j=1;j<=n*limit;j++){
       const t=j/n
       if(y+t*dy<height(x+t*dx,z+t*dz)+.39){limit=(j-1)/n;break}
     }
     return limit
   }
   function follow(cam,p,yaw,pitch,reach,dt){
     const faded=new Set(),x=p.x,z=p.z,y=height(x,z)+1.47
     const dx=-Math.sin(yaw),dz=-Math.cos(yaw)
     const slope=Math.tan(pitch),initial=!Number.isFinite(distance)
     const safe=reach*ray(x,y,z,dx*reach,slope*reach,dz*reach,faded)

     // Cover the width of the head as well as the centre ray. A nearby
     // pillar can hide the road even with the lens at its full distance.
     const probe=reach*.61
     let side=1
     for(const k of [-.58,.58]){
       const s=ray(x+k*dz,y,z-k*dx,dx*probe,slope*probe,dz*probe,faded)
       side=Math.min(side,s)
     }
     const shoulder=1-T.MathUtils.smoothstep(side,.28,1)
     // Look a short distance along a walk. Start easing before the
     // centre ray grazes an edge. Ignore teleports and stationary frames.
     const vx=x-lastX,vz=z-lastZ,step=Math.hypot(vx,vz)
     lastX=x;lastZ=z
     let approach=reach
     if(!initial&&step>1e-5&&step<=dt*12){
       const k=Math.min(.21/dt,1.16/step)
       const ax=x+vx*k,az=z+vz*k
       const ahead=reach*ray(ax,height(ax,az)+1.47,az,dx*reach,slope*reach,dz*reach,faded)
       if(ahead<reach)approach=Math.max(.42*reach,ahead-.22)
     }
     const target=Math.min(approach,safe<reach?Math.max(.08,safe-.32):reach)
     if(initial)distance=target
     distance=Math.min(safe,T.MathUtils.damp(distance,target,target<distance?12.5:3.2,dt))
     const close=1-T.MathUtils.smoothstep(Math.min(distance,target)/reach,.27,.62)
     const want=Math.max(close,shoulder*.84)
     rise=initial?want:T.MathUtils.damp(rise,want,want>rise?12:5,dt)
     // Preserve the pitch control on open ground. On the way up and down,
     // test the actual interpolated segment, including the near plane margin.
     const l=distance,base=Math.max(l*slope,reach*slope)
     const dy=T.MathUtils.lerp(base,Math.max(base,6.5+.18*l),rise)
     const clear=dy>l*slope?ray(x,y,z,dx*l,dy,dz*l,faded):1
     cam.position.set(x+dx*l*clear,y+dy*clear,z+dz*l*clear)
     if(rise>.08){
       // A hanging rock can still obscure the view beside the raised ray.
       // Fade only overhangs in front of the lens, never the road beyond.
       const h=dy*clear,r=l*clear,margin=1.65*T.MathUtils.smoothstep(rise,.08,.56)
       query(x+dx*r/2,z+dz*r/2,r/2+margin,o=>{
         if(o.fade&&o.matrix.elements[13]>y&&entry(o,x,y,z,dx*r,h,dz*r,margin)<1)faded.add(o)
       })
     }
     for(const o of previous)if(!faded.has(o))o.fade(false)
     for(const o of faded)if(!previous.has(o))o.fade(true)
     previous=faded
     return rise
   }
   return {follow,shapes,reset(){distance=Infinity;rise=0}}
 }
 return {add,finish}
}

// Install only on the playable hero. The outline material is shared by
// every actor, so give this one actor a private copy. All layers discard
// the same pixels, including the eyes, hair, weapon and inverted shells.
export function cameraSilhouette(actor,amount){
 if(!actor.mask){
   actor.mask={level:{value:0},seen:new WeakSet(),tier:-1}
 }
 const mask=actor.mask
 mask.level.value=amount*.79
 if(mask.tier===actor.tier)return
 mask.tier=actor.tier
 actor.body.traverse(mesh=>{
   if(!mesh.isMesh)return
   let mat=mesh.material
   if(mesh.name==='Outline'){
     if(!mask.outline){
       mask.outline=mat.clone()
       mask.outline.onBeforeCompile=mat.onBeforeCompile
     }
     mat=mesh.material=mask.outline
   }
   if(mask.seen.has(mat))return
   mask.seen.add(mat)
   const patch=mat.onBeforeCompile,key=mat.customProgramCacheKey()
   mat.customProgramCacheKey=()=>key+'|cameraSilhouette'
   mat.onBeforeCompile=function(shader,renderer){
     patch.call(this,shader,renderer)
     shader.uniforms.heroMask=mask.level
     shader.fragmentShader='uniform float heroMask;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`
       #include <clipping_planes_fragment>
       if(heroMask>0.0){
         vec2 p=floor(gl_FragCoord.xy);
         float sampleMask=fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));
         if(sampleMask<heroMask)discard;
       }`)
   }
   mat.needsUpdate=true
 })
}

export function dither(material){
 const patch=material.onBeforeCompile
 material.onBeforeCompile=shader=>{
   patch.call(material,shader)
   shader.vertexShader='attribute float faded; varying float veil;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n veil=faded;')
   shader.fragmentShader='varying float veil;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',
     '#include <clipping_planes_fragment>\n if(veil>.5 && fract(dot(floor(gl_FragCoord.xy),vec2(.5,.25)))>.24) discard;')
 }
}
