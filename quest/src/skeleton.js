import * as T from 'three'
import {walker,mix,limit,ease,progress,cut,radians as rad,bladeRotation,point,wrap} from './motion.js'
import {height} from './world.js'

const {PI,sin,cos,abs,sqrt}=Math,tau=2*PI
const v=(...a)=>new T.Vector3(...a)
const along=(p,x,y,z)=>p.clone().add(v(x,y,z))
const pair=fn=>[fn(0,-1),fn(1,1)]
const mean=([a,b])=>(a+b)/2
// Coordinates in the atlas point down. The NPC atlases use the pivot
// itself as a hand marker. Fall back to the centre of the painted cuff.
export function cuff(data,j){
 const [x,y,w,h,cx,cy]=data.parts['arm'+j],[a,b]=data.hands[j]
 if(a!==cx||b!==cy)return [a-cx,b-cy]
 return [(x+.5*w-cx)*1.48,y+.79*h-cy]
}
function proportions(name,views,H){
 const f=views[0],P=f.parts,s=H/f.height
 const hip=mean(pair(i=>Math.max(...f.soles[i].map(a=>a[1]))))*s
 const shoulder=mean(pair(i=>-P['arm'+i][5]))*s
 const reach=pair(i=>Math.hypot(...cuff(f,i))*s)
 const arm=name==='sage'||name==='smith'?reach[1]:mean(reach)
 return {hip,torso:shoulder-hip,neck:-P.h0[5]*s-shoulder,head:P.h0[3]*s*.51,
   width:mean(pair(i=>abs(P['arm'+i][4])))*s*.94,
   socket:mean(pair(i=>abs(P['leg'+i][4])))*s*.92,
   heel:hip*.176,leg:hip*.88,arm:Math.max(.34,arm)*1.05}
}
// Two equal links. Project a fixed pole onto the perpendicular bisector.
// A small extension is allowed at maximum reach, never a reversed joint.
export function hinge(a,b,pole,length){
 const axis=b.clone().sub(a),d=axis.length()
 axis.normalize()
 pole.addScaledVector(axis,-pole.dot(axis)).normalize()
 const h=.5*sqrt(Math.max(.000036,length*length-d*d))
 return a.clone().lerp(b,.5).addScaledVector(pole,h)
}
export const links=[['pelvis','chest'],['chest','neck'],['neck','head'],
 ...['R','L'].flatMap(s=>[['chest','shoulder'+s],['shoulder'+s,'elbow'+s],['elbow'+s,'wrist'+s],
  ['pelvis','hip'+s],['hip'+s,'knee'+s],['knee'+s,'ankle'+s],['ankle'+s,'toe'+s]])]

// One clock for the visible windup, stroke, follow through and recovery.
// The simulation owns slash, contactPhase and all hit times.
function attackPose(id,u,age,tier){
 const first=id===1,second=id===2,strong=id===3
 const lead=ease((age-.054)/.114),swing=ease((age-.078)/.129)
 const step=ease((age-.059)/.114)
 const burst=strong?sin(PI*ease((age-.064)/.159)):0
 const twist=second?mix(36,-42,swing):mix(strong?-46:-31,39,swing)
 const hip=second?mix(16,-24,lead):mix(-16,24,lead)
 const lean=first?mix(6,31,swing):second?mix(15,21,swing):mix(31,33,swing)-27*burst
 const side=first?mix(-4,11,swing):second?mix(9,-12,swing):mix(-7,8,swing)
 const down=first?mix(.063,.236,lead):second?mix(.085,.209,lead):mix(.267,.251,swing)-.264*burst
 const shift=first?mix(-.047,.054,lead):second?mix(.054,-.087,lead):mix(-.052,.042,lead)
 const push=first?mix(-.059,.178,lead):second?mix(.061,.107,lead):mix(-.055,.115,lead)
 // Feet are offsets from the simulation origin. Do not move a planted
 // back foot with the pelvis. Blend these targets across chained attacks.
 const leftZ=first?.302+.347*step:second?.306-.413*step:.111+.444*step
 const rightZ=first?-.247:second?-.25+.708*step:-.259+.128*step
 const leftX=second?.24:.23+.064*step,rightX=second?-.221-.15*step:-.23
 const leftY=second?.032*sin(PI*step):.077*sin(PI*step)+.017*burst
 const rightY=second?.08*sin(PI*step):.077*burst
 const q=cut(id,u,tier),grip=q.grip
 grip.z+=.106*sin(PI*u)**2+(first?.25:second?.17:.31)*ease((u-.49)/.47)
 if(strong)grip.x+=.294*ease((u-.62)/.34)
 // Keep a fixed blade length and cancel the perpendicular offset of
 // the wrist from the damage ray, including the hooked metal blades.
 const length=point(tier).length(),rise=q.tip.y-grip.y
 const across=grip.z*sin(q.a)-grip.x*cos(q.a)
 const aim=q.a+Math.asin(Math.max(-1,Math.min(1,across/sqrt(length*length-rise*rise))))
 const lift=1-ease((age-.053)/.047)
 const cock=first?v(-.687,1.53,.106):second?v(.34,.92,.784):v(-.748,.79,-.042)
 return {twist,hip,lean,down,step,burst,side,shift,push,leftZ,rightZ,leftX,rightX,leftY,rightY,
   bendL:first?mix(23,53,step):second?mix(39,23,step):mix(52,61,swing)-38*burst,
   bendR:first?mix(36,11,step):second?mix(21,48,step):mix(55,45,swing)-33*burst,
   grip:grip.lerp(cock,lift),yaw:mix(aim,second?2.27:-2.5,lift),
   pitch:mix(Math.asin(rise/length),first?.91:second?-.18:-.24,lift),
   reach:mix(1,second?-1:-.72,swing)}
}
function stroke(o,tail){
 const age=o.slash?.25-o.slash:.25+tail,id=o.combo||1,tier=o.sword||0
 const amount=o.slash?ease(age/.056):1-ease((tail-(id===3?.075:.024))/.154)
 const q=attackPose(id,o.contactPhase??(o.slash?progress(o.slash):1),age,tier)
 if(o.previousCombo&&o.slash&&age<.056){
   const a=attackPose(o.previousCombo,1,.25,tier)
   for(const k of Object.keys(a)){
     if(k==='grip')q.grip=a.grip.lerp(q.grip,amount)
     else q[k]=mix(a[k],q[k],amount)
   }
   if(id===1)q.grip.z+=.42*sin(PI*amount)
   return {...q,amount:1}
 }
 return {...q,amount}
}

function spring(state,key,target,dt,frequency,damping){
 const item=state[key]??={value:target,rate:0}
 for(let left=dt;left>0;left-=1/120){
   const h=Math.min(left,1/120)
   item.rate+=((target-item.value)*frequency*frequency-2*damping*frequency*item.rate)*h
   item.value+=item.rate*h
 }
 return item.value
}

export function skeleton(name,views,H){
 const hero=name==='hero',sage=name==='sage',smith=name==='smith',s=H/2.15
 const b=proportions(name,views,H),walk=walker(H,b.leg)
 const soften=transitions()
 let delayed={},hitAge=1,lastFlash=0,tail=1,wasSlash=false
 return function solve(o,time,scale){
   const g=walk(o,time,scale),{dt,cycle:u,reset,still}=g
   const preview=reset||still||(!dt&&o.previewStep!==undefined)
   if(preview){delayed={};hitAge=1;wasSlash=false;tail=1;lastFlash=0}
   const t=time+(o.blinkOffset??0),flash=o.flash||0
   if(flash>lastFlash)hitAge=preview?.05:0
   lastFlash=flash;hitAge+=dt
   const hit=ease(hitAge/.05)*(1-ease((hitAge-.05)/.25))
   const shove=(o.hitAngle??(g.heading+PI))-g.heading
   const fall=o.dead?limit(o.fall??(1.8-o.dead)*2.8):0
   const kneel=ease(fall/.59),prone=ease((fall-.4)/.6)
   if(o.slash)tail=0
   else if(o.recovery)tail=.102-o.recovery
   else if(wasSlash)tail=0
   else tail+=dt
   wasSlash=!!o.slash
   const a=stroke(o,tail),attack=hero&&!o.roll&&!o.dead?a.amount:0
   const timer=o.cast||(!hero&&!smith&&o.swing)||0
   const age=Math.max(0,(o.cast?(hero?.52:.62):.5)-timer)
   const spell=timer?ease(timer/.144)*(timer>.63?1:ease(age/.08)):0
   const shout=o.shout?spell:0,cast=o.shout?0:spell
   const gather=ease(age/.08),raise=ease((age-.072)/.111),thrust=ease((age-.181)/.109)
   const liftHand=raise*(1-thrust)
   const talk=g.talk*(.5-.5*cos(5.7*t))
   const smithing=smith&&o.swing?sin(PI*o.swing/.5)**2:0
   const stand=(1-g.weight)*(1-attack)*(1-spell)
   const combat=g.guard*(1-kneel)
   const breath=sin(tau*t/mix(3.2,1.89,combat))*(1-.38*combat)
   const shift=sin(PI*t/6)*stand*(1-.72*combat)
   const gait=(1-attack)*(1-kneel),run=g.run*gait,motion=g.weight*gait
   const stride=g.stride*gait,pace=Math.max(.001,g.weight)
   const bob=g.pulse*gait
   const ready=combat*(1-attack),brace=ready*(1-g.weight)
   const guardPulse=sin(tau*t/1.89)
   const vertical=1+Math.max(-.03,Math.min(.03,bob*.65/s-.027*g.stop-.03*hit-.125*a.down*attack+.03*a.burst*attack))
   const jitter=shout*sin(t*108)*.009
   const roll=rad*((3+2*run/pace)*stride+6*g.turn*gait+2.2*shift+attack*a.side+20*hit*sin(shove))
   const gaitPitch=3*motion+9*run+5*g.launch
   const incline=mix(gaitPitch,14+.95*g.weight+.61*guardPulse*(1-g.weight),combat)
   const casting=mix(7-15*raise+20*thrust,18-7*raise+12*thrust,combat)
   const restPitch=mix(incline,casting,cast)-6*shout*(1-combat)
   const pitch=rad*(mix(o.guard?Math.max(10.2,restPitch):restPitch,a.lean,attack)
      +hit*(20*cos(shove)-incline)+smithing*9+prone*82+kneel*9)
   const twist=rad*(-(6+4*run/pace)*stride+mix(-18*combat*(1-g.weight),a.twist,attack)+cast*(21*thrust-9*raise)-11*smithing)
   const pelvisYaw=rad*((5+3*run/pace)*stride+mix(-11*combat*(1-g.weight),a.hip,attack))
   const drop=mix(combat*mix(.131-.008*guardPulse,.041,g.weight),a.down,attack)
     +.043*g.stop*gait+.072*hit+cast*(.067*gather-.04*raise+.03*thrust)-.035*shout
   const hipY=mix(b.hip+bob-s*drop+jitter,b.hip*.53-.105*prone,kneel)
   const pelvis=v(s*(.046*shift-.021*stride+.021*brace+a.shift*attack+.06*hit*sin(shove)),
     hipY,s*(-.052*(o.guard?1-combat:0)*(1-attack)+brace*(.051+.019*guardPulse)+a.push*attack+.102*hit*cos(shove)+.052*kneel+
       (.099*thrust-.035*liftHand)*cast*(1-attack)))
   const offset=Math.hypot(pelvis.x,pelvis.z)
   if(offset>.199*s){pelvis.x*=.199*s/offset;pelvis.z*=.199*s/offset}
   const axis=v(sin(roll),cos(pitch)*cos(roll),sin(pitch)*cos(roll))
   const chest=pelvis.clone().addScaledVector(axis,b.torso*vertical+.014*s*breath+.02*shout-.017*s*brace)
   const neck=chest.clone().addScaledVector(axis,b.neck*vertical-.017*s-.021*s*brace)
   const lagPitch=spring(delayed,'head',pitch,dt,38,.73)
   const lagSide=spring(delayed,'side',roll,dt,39,.68)
   const headPitch=mix((.47-.38*ready+.33*attack+.42*hit)*lagPitch+.06*talk-.12*shout+rad*(1.7*breath),1.26,prone)
   const toss=spring(delayed,'hair',bob+.25*chest.z,dt,44,.62)
   const lagY=spring(delayed,'height',neck.y,dt,48,.76)
   const head=along(neck,.4*b.head*sin(lagSide),b.head*cos(headPitch)+.49*(lagY-neck.y),b.head*sin(headPitch))
   const J={pelvis,chest,neck,head}
   const shoulderLine=v(cos(twist),-sin(roll),-sin(twist)).normalize()
   const hipLine=v(cos(pelvisYaw),sin(rad*(2.6+1.4*run/pace))*stride,-sin(pelvisYaw)).normalize()
   const bladeLag=spring(delayed,'blade',stride,dt,32,.78)
   const tier=o.sword||0,L=point(tier).length()
   // In profile the blade falls by slope per unit of rear travel. Its
   // lateral component also gives a diagonal seen from above and behind.
   const slope=.439+.019*bladeLag
   const wide=1.345*slope
   const trailing=Math.atan2(-wide,-1)
   const down=Math.atan2(slope,Math.hypot(1,wide))
   let air=1
   for(const i of [0,1]){
     const sign=i?1:-1,side=i?'L':'R'
     const limb=key=>key+side
     const hip=J[limb('hip')]=pelvis.clone().addScaledVector(hipLine,sign*b.socket)
     const foot=g.feet[i],w=motion*(1-.68*spell)
     const stance=sign*(.187+.048*combat+.113*shout)*s
     const x=mix(mix(stance,foot.x,w),s*(i?a.leftX:a.rightX),attack)
     let z=mix(mix((i?.3:-.25)*combat*s,foot.z,w),s*(i?a.leftZ:a.rightZ),attack)
     let lift=foot.lift*w+s*attack*(i?a.leftY:a.rightY)
     if(i){
       z+=s*cast*thrust*.274*(1-attack)
       lift+=s*cast*.074*sin(thrust*PI)
     }else{
       z-=s*.203*hit
       lift+=s*.045*sin(hit*PI)
     }
     foot.out=i?0:30*rad*combat*(1-g.weight)*(1-attack)
     z=mix(z,-.27,kneel);lift+=.045*kneel
     const c=cos(g.heading),d=sin(g.heading)
     const ground=(height(o.x+scale*(x*c+z*d),o.z+scale*(z*c-x*d))-height(o.x,o.z))/scale
     const rake=foot.pitch*w*ease((lift-.028)/.132)
     const sole=v(x,.012+lift+ground,z)
     const ankle=J[limb('ankle')]=along(sole,0,b.heel,-.018*s)
     const toe=J[limb('toe')]=along(sole,-.18*s*sin(foot.out),.022*s+.18*s*sin(rake),.18*s*cos(rake)*cos(foot.out))
     foot.sole=sole;foot.rake=rake
     const pole=v(sign*(.084+.22*combat+.45*shout),0,1)
     let len=mix(b.leg,ankle.distanceTo(hip)/Math.max(.54,cos(foot.bend*.5)),w*(foot.support?.37:.68))
     const target=mix(i?31:26,i?a.bendL:a.bendR,attack)
     len=mix(len,ankle.distanceTo(hip)/cos(.5*rad*target),brace+attack)
     J[limb('knee')]=hinge(hip,ankle,pole,len)
     air=Math.min(air,lift)
     const shoulder=J[limb('shoulder')]=chest.clone().addScaledVector(shoulderLine,sign*b.width*(1-.255*prone))
     shoulder.z+=.032*s*ready
     const weapon=hero&&!i&&!o.unarmed,tool=!i&&(sage||smith)
     const wave=sign*stride,held=tool?.23:1
     const swing=rad*held*(mix(20,weapon?20:43,run/pace)*wave+(2*motion-7*run)+2*breath)
     const flex=rad*(mix(12+3*breath,25+10*wave,motion)+run*(weapon?45-10*wave:62+3*wave))
     const span=b.arm*.5
     const outward=sign*(.075+.041*motion)*s
     const elbow=along(shoulder,outward,-span*cos(swing),span*sin(swing))
     const wrist=along(elbow,outward,-span*cos(swing+flex),span*sin(swing+flex))
     const swingAim=(dx,dy,dz,amount)=>wrist.lerp(along(shoulder,sign*dx*s,dy*s,dz*s),amount)
     if(tool){
       if(sage){
         wrist.set(-b.width-.182*s,1.07+foot.lift*.38,.21+.47*foot.z*motion)
       }else swingAim(.16,-.42+.38*smithing,.08+.26*smithing,.87)
     }
     if(i){
       wrist.lerp(along(chest,-.035*s,-.048*s,.389*s),brace)
       swingAim(.167,-.17,a.reach*.53,attack)
       swingAim(.12+.265*liftHand+.339*thrust,-.156+.786*liftHand+.347*thrust,.162+.02*raise+.571*thrust,cast*(1-attack))
       swingAim(.111,-.31+.08*talk,.211,talk)
     }
     swingAim(.235,-.421,.112,shout)
     swingAim(.215,-.26,-.31,hit)
     if(weapon){
       // The pommel passes outside the thigh. Carry the trailing blade
       // behind the hip and shorten the pendulum once an enemy is close.
       wrist.set(-.472+.012*breath,.827+.017*breath,-.098+.019*breath)
       if(g.weight){
         const carry=v(-.655-.018*stride,1.16+.108*stride+.52*bob,-.264+.082*stride)
         // Terrain under a long blade can be higher than the sole plane.
         // Lift the swinging hand just enough to clear that point.
         const dx=carry.x+L*sin(trailing)*cos(down),dz=carry.z+L*cos(trailing)*cos(down)
         const rise=(height(o.x+scale*(dx*c+dz*d),o.z+scale*(dz*c-dx*d))-height(o.x,o.z))/scale
         carry.y=Math.max(carry.y,.271+L*sin(down)+rise)
         wrist.lerp(carry,g.weight)
       }
       wrist.lerp(along(chest,-.486-.01*g.weight,.108+.022*guardPulse+.028*stride,
          .361+.032*stride),combat)
       wrist.lerp(v(-.55,.77,-.016),shout)
       wrist.lerp(v(-.573,.95,-.048),hit)
       wrist.lerp(a.grip,attack)
       if(attack>0&&attack<1)wrist.z+=(o.combo===2?.619:.164)*sin(PI*attack)+.223*(1-g.weight)*(1-combat)*(1-attack)*ease(attack/.21)
     }
     wrist.lerp(v(sign*.276,.135,.44+.28*prone),kneel)
     J[limb('wrist')]=wrist
     const poleArm=v(sign*(.4+1.78*brace*(1-hit)),-.54,-1)
     const reach=weapon?mix(wrist.distanceTo(shoulder)/cos(10*rad),.692,Math.max(combat,g.weight,attack,hit,spell)):b.arm*(1.04+.55*brace)
     const bent=hinge(shoulder,wrist,poleArm,reach)
     const ik=weapon||tool?1:Math.max(attack,brace,limit(hit*4),kneel,spell,talk)
     J[limb('elbow')]=elbow.lerp(bent,ik)
   }
   soften(o,g,J,hit)
   // Recoil and a strike can override the guard. Otherwise bend around
   // the centre of the spine even on the first slow motion frame.
   if(o.guard&&!hit&&!o.roll&&!o.dead&&!o.slash){
     const dz=(chest.y-pelvis.y)*Math.tan(10.1*rad)-(chest.z-pelvis.z)
     if(dz>0){
       for(const p of [pelvis,J.hipL,J.hipR])p.z-=.55*dz
       for(const p of [chest,J.shoulderL,J.shoulderR])p.z+=.45*dz
       neck.z+=.59*dz;head.z+=.59*dz
     }
   }
   const flap=spring(delayed,'flap',motion*.43+run*.43+shout*1.15+cast*.42+.34*attack+.034*g.acceleration,dt,22,.36)
   const sway=spring(delayed,'sway',twist+roll+.09*stride,dt,27,.52)
   const wave=spring(delayed,'wave',flap+.19*stride+.18*breath,dt,21,.38)
   const safe=Math.asin(limit((J.wristR.y-.105-.153*g.weight)/L))
   const carryPitch=-Math.min(safe,down)
   const walking=mix(-.27,trailing,g.weight)
   const baseYaw=mix(walking,.088-.014*g.weight,combat)
   const basePitch=mix(mix(-safe,carryPitch,g.weight),rad*(43-12*g.weight+1.3*guardPulse),combat)
   const yaw=mix(baseYaw,a.yaw,attack)
   const elevation=mix(basePitch,a.pitch,attack)
   const dir=v(sin(yaw)*cos(elevation),sin(elevation),cos(yaw)*cos(elevation))
   if(hero&&attack&&o.slash&&o.slash<=.15)dir.applyAxisAngle(v(0,1,0),wrap((o.strikeYaw??o.angle)-g.heading))
   const blade=hero?{rotation:bladeRotation(dir,tier),grip:J.wristR}:null
   return {J,g,blade,air,attack,cast,shout,hit,fall,prone,flap,wave,sway,twist,vertical,pitch,
     hair:toss-bob-.25*chest.z,headPitch,lagSide,breath,smithing,roll,handOpen:thrust*cast*(1-attack)}
 }
}

// On a change of target blend out the pose offset, keeping the same
// animation time. The offset reaches zero before the active stroke.
// World travel and the rotation of a somersault are applied separately.
function transitions(){
 let prior,mode,aim,correction,remaining=0,duration=0
 return (o,g,J,hit)=>{
   const dt=g.dt
   const next=o.dead?'fall':o.roll?'roll':o.slash?'cut'+o.combo:hit?'hit':o.cast?
     (o.shout?'shout':'cast'):o.talking?'talk':g.moving?g.rate>3?'run':'walk':o.guard?'guard':'idle'
   const pivot=Math.abs(wrap(g.desired-aim))>.46
   if(g.still||g.reset||o.roll||(!dt&&mode!==next)){
     remaining=0
   }else if(dt&&prior&&(mode!==next||pivot)){
     duration=hit?.04:o.slash?.065:.12
     remaining=duration
     correction={}
     for(const key in J){
       const d=prior[key].clone().sub(J[key]),len=d.length()
       // Let the initial tangential velocity through. Only the residual
       // needs to be removed from the incoming animation.
       if(len>dt*3.24)d.multiplyScalar(1-dt*3.24/len)
       else d.setScalar(0)
       correction[key]=d
     }
   }
   const settle=prior&&dt&&!g.still&&!g.moving&&!o.dead&&!o.roll&&!o.slash&&!o.recovery&&!hit&&
     (next==='guard'||next==='talk'||next==='idle'||next==='shout')
   if(remaining>0||settle){
     const k=remaining>0?ease(remaining/duration):0
     if(k)for(const key in J)J[key].addScaledVector(correction[key],k)
     if(settle)for(const key in J){
       const p=J[key],d=p.distanceTo(prior[key])
       if(d<=3.4*dt)continue
       const offset=prior[key].clone().sub(p).multiplyScalar(1-3.4*dt/d)
       p.add(offset)
       if(key.startsWith('ankle'))g.feet[key.endsWith('R')?0:1].sole.add(offset)
     }
     for(const i of [0,1]){
       const tag=i?'L':'R',side=i?1:-1
       if(k)g.feet[i].sole.addScaledVector(correction['ankle'+tag],k)
       // After blending, reproject the two intermediate joints onto their
       // anatomical side of the line between the two end constraints.
       for(const [a,m,b,pole] of [['hip','knee','ankle',v(side*.08,0,1)],
          ['shoulder','elbow','wrist',v(side*.4,-.54,-1)]]){
         const A=J[a+tag],B=J[b+tag],M=J[m+tag],O=A.clone().lerp(B,.5)
         if(M.clone().sub(O).dot(pole)>.002)continue
         const axis=B.clone().sub(A).normalize()
         pole.addScaledVector(axis,-axis.dot(pole)).normalize()
         const bend=M.clone().sub(O).projectOnPlane(axis)
         const h=bend.dot(pole)
         M.copy(O).add(bend)
         if(h<.003)M.addScaledVector(pole,.003-h)
       }
     }
     remaining=Math.max(0,remaining-dt)
   }
   prior=J;mode=next;aim=g.desired
 }
}
