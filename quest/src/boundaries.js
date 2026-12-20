import {grid} from './solids.js'
import * as T from 'three'
import {clamp,restored,regions} from './data/regions.js'

// Local rectangles use the exact centre, yaw and two half extents of the mesh.
export function rectangle(blocks,x,z,w,d,h=4,a=0){
 const b={x,z,h,r:Math.hypot(w,d)/2,hw:w/2,hd:d/2,c:Math.cos(a),s:Math.sin(a)}
 blocks.push(b)
 return b
}
export function overlaps(b,x,z,r){
 const dx=x-b.x,dz=z-b.z
 if(b.disabled||Math.abs(dx)>b.r+r||Math.abs(dz)>b.r+r)return false
 if(b.sides)return b.sides.every(p=>x*p.u+z*p.v<p.k+r)
 if(!b.hw)return dx*dx+dz*dz<(b.r+r)**2
 const u=Math.max(0,Math.abs(dx*b.c-dz*b.s)-b.hw)
 const v=Math.max(0,Math.abs(dx*b.s+dz*b.c)-b.hd)
 return r?u*u+v*v<r*r:!u&&!v
}
export function perimeter({town,zone,blocks,box,pole,height,scene,neon}){
 const gates=[],radius=15.25,width=4.65
 const rock=[0x85524c,0x454675,0x375c61,0x30496a,0x784259][zone]||0x85624a
 function wall(x,z,u,v,fort=false){
   const count=Math.ceil(Math.hypot(u-x,v-z)/2.5)
   const dx=(u-x)/count,dz=(v-z)/count,len=Math.hypot(dx,dz),a=Math.atan2(-dz,dx)
   for(let j=0;j<count;j++){
     const xx=x+dx*(j+.5),zz=z+dz*(j+.5),y=height(xx,zz)
     const h=fort?1.33:.84
     rectangle(blocks,xx,zz,len+.03,.26,h,a)
     box(xx,y+h*.42-.11,zz,len+.03,h+.3,.25,rock,0,a)
     box(xx,y+h,zz,len+.03,.138,.32,0xcfa667,0,a)
     box(xx,y+h-.15,zz,len,.046,.27,neon,0,a,0,'lit')
     pole(xx-dx/2,y+h/2,zz-dz/2,.19,h+.47,rock)
     pole(xx-dx/2,y+h+.24,zz-dz/2,.142,.08,neon,'lit')
   }
 }
 function lock(z,key){
   const group=new T.Group()
   group.position.set(0,height(0,z),z)
   const glass=new T.MeshBasicMaterial({color:0xdc4352,transparent:true,opacity:.53,depthWrite:false})
   const gold=new T.MeshStandardMaterial({color:0xb77537,metalness:.36,roughness:.4})
   const light=new T.MeshBasicMaterial({color:0xff4a1d});light.color.multiplyScalar(4)
   function bar(x,y,w,h,d,m,a=0){
     const b=new T.Mesh(new T.BoxGeometry(w,h,d),m)
     b.position.set(x,y,0);b.rotation.z=a;group.add(b)
   }
   bar(0,1.72,width*2,3.62,.13,glass)
   for(const sign of [-1,1]){
     bar(sign*4.38,2,.42,4.35,.49,gold)
     if(sign===1)bar(0,1.72,1.56,1.56,.3,gold,Math.PI/4)
     bar(0,1.72,.11,1.38,.4,light,sign*.785)
     bar(sign*2.55,1.72,3.37,.08,.27,light)
   }
   for(const y of [.26,3.23])bar(0,y,9.3,.16,.27,gold)
   for(let i=-5;i<=5;i++)if(i)bar(i*.78,1.72,.075,3.04,.17,gold)
   scene.add(group)
   gates.push({key,group,b:rectangle(blocks,0,z,2*width,.49,4.18)})
 }
 if(town){
   for(const x of [-21,21])wall(x,50,x,80)
   for(const z of [50,80])wall(-21,z,21,z)
   for(const side of [-1,1]){
     rectangle(blocks,11*side,52,16.28,.26,1.6)
     rectangle(blocks,-10+side*3.17,63.16,.25,.25,3)
     rectangle(blocks,side*1.13,62,.62,.81,1)
   }
   rectangle(blocks,-11.46,64,1.55,.83,1.3)
   rectangle(blocks,-12.66,64.15,.4,.4,1.86)
   rectangle(blocks,-10,61.52,1.26,.74)
 }else{
   const start=Math.asin(width/radius)
   const at=a=>[Math.sin(a)*radius,-66+Math.cos(a)*radius]
   for(let j=0;j<40;j++){
     const step=(Math.PI*2-start*2)/40
     wall(...at(start+j*step),...at(start+(j+1)*step),true)
   }
   for(const side of [-1,1])wall(width*side,69,width*side,at(start)[1])
   wall(-width,69,width,69)
   lock(61,'shrine');lock(-49,'arena')
 }
 const query=grid(blocks)
 function sync(p){
   for(const {key,b,group} of gates){
     b.disabled=key==='shrine'?p.books.includes(zone):restored(p)||regions[zone].mobs.every((_,i)=>p.defeated.includes(i))
     group.visible=!b.disabled
   }
 }
 const {valid,move}=movement(query,height)
 function place(p){
   sync(p)
   // Legacy saves can start beyond a locked door, outside the new fence or inside masonry.
   const [sx,sz]=town?[0,76]:[0,66]
   const bad=town?Math.abs(p.x)>21||p.z>80||p.z<50:
    p.z>69||gates.some(({b})=>!b.disabled&&p.z<b.z)||
    (p.z<-51.47?Math.hypot(p.x,p.z+66)>radius:Math.abs(p.x)>width)
   if(bad||!valid(p.x,p.z)){
     const z=clamp(p.z,-78,68)
     p.x=sx;p.z=sz
     if(!town)move(p,0,z-sz)
   }else move(p,0,0)
 }
 return {sync,move,place,valid,gates}
}

export function movement(query,height){
 function valid(x,z,r=.37){
   return !query(x,z,r,b=>overlaps(b,x,z,r))
 }
 function move(o,dx,dz,r=.37){
   const count=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.4))
   dx/=count;dz/=count
   for(let j=0;j<count;j++){
     const slope=Math.abs(height(o.x+dx,o.z+dz)-height(o.x,o.z))
     if(slope>.84*Math.hypot(dx,dz)+1e-6){
       const u=height(o.x+.11,o.z)-height(o.x-.11,o.z),v=height(o.x,o.z+.11)-height(o.x,o.z-.11)
       const dot=(dx*u+dz*v)/(u*u+v*v||1)
       const x=o.x+dx-dot*u,z=o.z+dz-dot*v
       if(valid(x,z,r)&&Math.abs(height(x,z)-height(o.x,o.z))<=.84*Math.hypot(x-o.x,z-o.z)){o.x=x;o.z=z}
       continue
     }
     let wall
     if(!query(o.x+dx,o.z+dz,r,b=>overlaps(b,o.x+dx,o.z+dz,r)&&(wall=b))){o.x+=dx;o.z+=dz;continue}
     let u=o.x-wall.x,v=o.z-wall.z
     if(wall.sides){
       let max=-Infinity
       for(const p of wall.sides){
         const s=o.x*p.u+o.z*p.v-p.k
         if(s>max){max=s;u=p.u;v=p.v}
       }
     }else if(wall.hw){
       const a=u*wall.c-v*wall.s,b=u*wall.s+v*wall.c
       const x=a-clamp(a,-wall.hw,wall.hw),z=b-clamp(b,-wall.hd,wall.hd)
       u=x*wall.c+z*wall.s;v=-x*wall.s+z*wall.c
     }
     const dot=(u*dx+v*dz)/(u*u+v*v||1)
     const tx=dx-dot*u,tz=dz-dot*v
     if(Math.hypot(tx,tz)>.0001&&valid(o.x+tx,o.z+tz,r)&&Math.abs(height(o.x+tx,o.z+tz)-height(o.x,o.z))<=.84*Math.hypot(tx,tz)){
       o.x+=tx;o.z+=tz;continue
     }
     // Slide on the unblocked axis. Bisect the last step so contact is frame independent.
     for(const [axis,d] of [['x',dx],['z',dz]]){
       if(!d)continue
       let lo=0,hi=1
       for(let i=0;i<9;i++){
         const t=i?(hi+lo)/2:1
         const x=o.x+(axis==='x'?d*t:0),z=o.z+(axis==='z'?d*t:0)
         if(valid(x,z,r)&&Math.abs(height(x,z)-height(o.x,o.z))<=.84*Math.abs(d*t)+1e-6){lo=t;if(t===1)break}
         else hi=t
       }
       o[axis]+=lo*d
     }
   }
 }
 return {valid,move}
}
