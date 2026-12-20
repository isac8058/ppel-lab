import * as T from 'three'
import {height} from './world.js'
import {ease} from './motion.js'

const {cos,sin,PI}=Math
const mix=(a,b,u)=>a+(b-a)*u
const edges=new WeakMap()

// Keep the opaque outline of each painted part. The blank corners of the
// atlas rectangles must not prop the actor up when the head rolls under.
export function rollEdges(image,views,size){
 const sx=image.width/size[0],sy=image.height/size[1]
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=400
 const ctx=canvas.getContext('2d',{willReadFrequently:true})
 for(const {parts} of views)for(const [key,p] of Object.entries(parts)){
   if(key[0]==='h'&&key!=='h0'&&key!=='h5')continue
   const [,,w,h,,,x,y]=p
   ctx.clearRect(0,0,w,h)
   ctx.drawImage(image,x*sx,y*sy,w*sx,h*sy,0,0,w,h)
   const a=ctx.getImageData(0,0,w,h).data,points=[]
   for(let i=0;i<w;i++){
     let top=0,bottom=h-1
     while(top<h&&a[4*(top*w+i)+3]<92)top++
     if(top===h)continue
     while(bottom>top&&a[4*(bottom*w+i)+3]<92)bottom--
     points.push([i+.5-w/2,h/2-top-.5],[i+.5-w/2,h/2-bottom-.5])
   }
   function chain(points){
     const out=[]
     for(const q of points){
       while(out.length>=2){
         const a=out.at(-2),b=out.at(-1)
         if((b[0]-a[0])*(q[1]-a[1])>(b[1]-a[1])*(q[0]-a[0]))break
         out.pop()
       }
       out.push(q)
     }
     return out
   }
   edges.set(p,chain(points).concat(chain(points.reverse())))
 }
 canvas.width=canvas.height=0
}

// Work in local YZ. The shoulder passes below the hip halfway through
// the turn. At either end the feet are under the pelvis again.
export function tuckSkeleton(o,frame){
 const remaining=o.bump?Math.max(0,o.bump.pose-(o.bump.pose-o.roll)*Math.max(1,o.bump.pose/.14)):o.roll
 const t=.45-remaining,k=ease(t/.06)*ease(remaining/.08)
 const ramp=x=>x<=0?0:x<.04?x*x/.08:x-.02
 const turn=Math.min(1,(ramp(t-.02)-ramp(t-.37))/.35)
 const c=cos(turn*2*PI),s=sin(turn*2*PI),base=mix(1.08,.61,k)
 const {J}=frame,local={}
 function place(key,x,y,z){
   const p=J[key]
   const a=mix(p.y-1.08,y,k),b=mix(p.z,z,k)
   p.x=mix(p.x,x,k)
   local[key]={y:a,z:b}
   p.y=base+c*a-s*b;p.z=s*a+c*b
 }
 place('pelvis',0,-.233,-.236)
 place('chest',0,.145,-.202)
 place('neck',0,.188,-.088)
 place('head',0,.192,.151)
 for(const sign of [-1,1]){
   const side=sign>0?'L':'R'
   place('hip'+side,.137*sign,-.223,-.214)
   place('knee'+side,.174*sign,-.145,.226)
   place('ankle'+side,.15*sign,-.385,-.069)
   place('toe'+side,.15*sign,-.49,-.193)
   place('shoulder'+side,.231*sign,.122,-.137)
   place('elbow'+side,.31*sign,-.205,-.091)
   place('wrist'+side,.223*sign,-.267,.219)
 }
 frame.curl={t,k,turn,local,base}
}

// The contact envelope is rebuilt from the opaque hulls. Only the
// rotation around the travel axis is baked into the atlas coordinates.
export function rollingPose(views,size,geometry,start,first,head){
 const {position:pos,uv}=geometry.attributes
 const F=views[0].parts,S=views[1].parts,B=views[2].parts
 const axisX=new T.Vector3(),axisY=new T.Vector3(),axisZ=new T.Vector3(),point=new T.Vector3()
 let direction
 return function draw(root,cam,o,frame,Q){
   if(!o){direction=0;return}
   const {t,k:tuck,turn,local,base}=frame.curl
   const {J}=frame
   axisX.set(1,0,0).applyQuaternion(cam.quaternion)
   axisY.set(0,1,0).applyQuaternion(cam.quaternion)
   axisZ.set(0,0,1).applyQuaternion(cam.quaternion)
   const dx=sin(o.angle),dz=cos(o.angle)
   // Latch the drawing for this roll, even near a view boundary during shake.
   if(!direction||!t){
     const side=dx*axisX.x+dz*axisX.z
     direction=Math.abs(side)>.66?Math.sign(side):dx*axisZ.x+dz*axisZ.z>0?2:-2
   }
   const side=Math.abs(direction)===1,mirror=side?direction:1
   const theta=side?turn*2*PI:0,C=cos(theta),D=sin(theta)
   const squash=1-tuck*(side?.025:.07)*sin(2*PI*turn)**2
   const sizeFactor=1+(side?.066:.024)*tuck
   let n=first,low=Infinity
   function put(p,x,y,a=0,w=1,h=w){
     const [,,W,H,,,U,V]=p
     x*=sizeFactor;y*=sizeFactor;w*=sizeFactor;h*=sizeFactor
     const c=cos(a+theta)*w/W,s=sin(a+theta)*w/W
     const b=sin(a+theta)*h/H,d=cos(a+theta)*h/H
     const X=mirror*(x*C+y*D),Y=base+(y*C-x*D)*squash,Z=(n-first)*.0004
     if(p===S.h0||p===F.h5||p===B.h0)head.position.set(X,Y,Z)
     for(let i=0;i<4;i++){
       const u=((i===1||i===2)?1:-1)*mirror*W/2,v=(i<2?-1:1)*H/2
       pos.setXYZ(n+i,X+mirror*(c*u+b*v),Y+squash*(d*v-s*u),Z)
       uv.setXY(n+i,(U+W/2+u)/size[0],1-(V+H/2-v)/size[1])
     }
     for(const [u,v] of edges.get(p)){
       const qx=X+mirror*(c*u+b*v),qy=Y+squash*(d*v-s*u)
       point.copy(root.position).addScaledVector(axisX,qx).addScaledVector(axisY,qy).addScaledVector(axisZ,Z)
       low=Math.min(low,point.y-height(point.x,point.z))
     }
     n+=4
   }
   const L=(a,b)=>mix(a,b,tuck)
   if(side){
     const h=local.head,knee=local.kneeR,ankle=local.ankleR
     const arm=local.elbowR,hand=local.wristR
     const hip=local.pelvis,chest=local.chest
     // The mantle wraps the back. Put the skirt inside the outer contour.
     put(S.cape,L(-.32,-.291),L(.1,.142),L(-.15,.42),L(.63,.59),L(.54,.59))
     put(S.arm1,L(.18,.086),L(-.13,-.151),L(-.23,-.54),.247,.30)
     put(S.body,(hip.z+chest.z)/2+.042*tuck,(hip.y+chest.y)/2,.35*tuck,L(.46,.54),L(.81,.725))
     for(let j=1;j>=0;j--){
       const sign=j?1:-1
       put(S['leg'+j],L(.019*sign,(knee.z+ankle.z)*.5-.012*sign)-.043*sin(PI*tuck),L(-.67,(knee.y+ankle.y)*.5+.025*sign)+.046*sin(PI*tuck),
         L(.48*sign,.92+.48*sign),L(j?.62:.58,.446),L(.83,.492))
     }
     put(B.cape,L(-.16,-.287),L(.13,.014),L(.67,1.12),L(.34,.695),L(.43,.539))
     const x=h.z+.014*tuck,y=h.y+.012*tuck,a=1.04*tuck,w=L(.94,.795),z=L(.86,.73)
     put(S.h0,x,y,a,w,z)
     const ex=98*w/356,ey=-68*z/327
     put(S.blink,x+ex*cos(a)+ey*sin(a),y+ey*cos(a)-ex*sin(a),a,44*w/356,66*z/327)
     put(S.arm0,L(.036,arm.z+.122),L(-.02,arm.y+.095),L(-.59,-1.35),L(.49,.435),L(.67,.527))
     put(S.arm1,L(.103,hand.z-.071),L(-.255,hand.y+.027),L(-.31,-.38),L(.124,.26),L(.137,.254))
   }else{
     const front=direction===2,sign=front?1:-1
     const crown=J.head,foot=J.ankleL
     const crest=sin(PI*turn)**2
     const flip=ease((crest-.3)/.68)
     const hidden=front?turn>.09&&turn<.705:true
     const hair=()=>{
       put(hidden?B.h0:F.h5,0,crown.y-base,0,L(.966,.921),L(.84,.778))
     }
     const feet=()=>{
       for(const j of [0,1]){
         const f=j?1:-1
         put((front?F:B)['leg'+j],f*L(.18,.16),L(-.679,.61*(foot.y-base)+.39*(J.kneeL.y-base)),
            f*tuck*(.21-3.23*flip),L(.44,.371),L(.845,.49))
       }
     }
     const arms=()=>{
       for(const j of [0,1]){
         const f=j?1:-1
         put((front?F:B)['arm'+j],f*L(.294,.268),L(-.056,(J.elbowR.y-base)*.62),
             f*tuck*(.88-1.51*flip),L(.341,.26),L(.66,.48))
       }
     }
     const cape=()=>put(B.cape,0,L(-.01,.51*(J.chest.y-base)+.49*(J.pelvis.y-base)-.073*sign*sin(2*PI*turn)),
       turn>.115&&turn<.579?PI:0,L(.91,.953),L(.61,.63))
     const faceNear=front?turn<.12||turn>.64:turn>.056&&turn<.89
     const footNear=front?turn>.22&&turn<.64:turn<.15||turn>.39&&turn<.72||turn>.92
     if(front&&!hidden)cape()
     put(front?F.body:B.body,0,L(-.04,0),0,.54,L(.82,.69))
     if(!faceNear)hair()
     if(!footNear)feet()
     arms()
     if(!front||hidden)cape()
     if(footNear)feet()
     if(faceNear)hair()
   }
   for(const key in J){
     const p=J[key],x=side?mirror*p.z:-direction*.5*p.x
     Q[key].set(x*sizeFactor,base+(p.y-base)*squash*sizeFactor,0)
   }
   // Translate along world up. The pitch of a steep camera must not
   // change which painted edge touches the terrain.
   const rise=.006-low
   const x=axisX.y*rise,y=axisY.y*rise,z=axisZ.y*rise
   for(let i=first;i<n;i++)pos.setXYZ(i,pos.getX(i)+x,pos.getY(i)+y,pos.getZ(i)+z)
   head.position.add(point.set(x,y,z))
   for(const p of Object.values(Q))p.add(point)
   geometry.setDrawRange(start,(n-first)/4*6)
   pos.needsUpdate=uv.needsUpdate=true
   return tuck
 }
}
