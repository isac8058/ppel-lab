import {arc} from './bodies.js'
import {ease,limit,mix,wrap} from './motion.js'
const {sin,cos,PI}=Math

// Model pivots are authored in the GLB. Keep the game object at the AI
// position and apply the anticipation, push and landing to its children.
export function creature(name,boss,body,joint,shadow){
 const wing=name==='bat',rotor=name==='drone',flying=wing||rotor,wolf=name==='wolf'
 const elastic=name==='slime'||name==='mushroom'
 let last,phase=0,move=0,wind=0,turn=0,land=0,previous='',lastAngle
 const origin=Object.values(joint).map(node=>[node,node.position.clone()])
 return (o,t,yaw)=>{
   const dt=last===undefined?.016:Math.max(0,Math.min(.06,t-last))
   last=t
   if(o.walk)phase=o.walk
   move=mix(move,Number(!!o.walk),1-Math.exp(-16*dt))
   if(o.wind)wind=ease(1-o.wind/o.windLength)
   else wind*=Math.exp(-dt*24)
   turn=mix(turn,Math.max(-1,Math.min(1,wrap(yaw-(lastAngle??yaw))*5)),1-Math.exp(-dt*12))
   lastAngle=yaw
   const leap=o.state==='leap',u=leap?limit(1-o.timer/.415):0
   if(previous==='leap'&&!leap)land=.2
   else land=Math.max(0,land-dt)
   previous=o.state
   const impact=sin(PI*Math.sqrt(limit((o.squash||0)/.23)))
   const fall=ease(o.fall||0),toward=(o.hitAngle??yaw+PI)-yaw
   const attack=o.swing?ease((.5-o.swing)/.085)*ease((o.swing-.21)/.205):0
   const bounce=sin(PI*Math.sqrt(1-land/.2)),breath=sin(t*3.55)*.019
   const step=sin(phase)*move,drive=cos(phase)*move
   let y=.012,lean=0,roll=0,sy=1+breath-.19*impact-.105*bounce
   let twist=0
   if(elastic){
     const cycle=phase/(PI*2)%1
     const jump=sin(PI*limit((cycle-.22)/.73))*move
     const load=move*(1-ease(Math.abs(cycle-.12)/.16))
     y+=jump*(name==='slime'?.38:.275)
     sy+=.14*jump-.18*load-.23*wind+.154*sin(PI*u)+.03*sin(5*t)
     lean=.125*jump-.29*wind+.39*sin(PI*u)
     roll=.094*step
   }else if(flying){
     const beat=t*(wing?15:5.6)
     y+=1+.123*sin(beat*.5)+.043*sin(beat)-.15*wind
     lean=.234*move-.34*wind+.55*sin(PI*u)
     roll=-.21*turn+.062*sin(beat*.5)
     twist=.05*drive
     for(const sign of [-1,1]){
       const arm=sign===1?joint.ArmL:joint.ArmR
       if(wing){
         arm.rotation.z=sign*(.77*sin(beat)+.125*sin(beat*2)-.62*wind+.51*sin(PI*u))
         arm.rotation.y=sign*(wind*.43+.15*move)
       }else{
         arm.rotation.x=-.52+sign*.41*sin(beat)-wind+.38*sin(PI*u)
         arm.rotation.z=sign*(.12*move+.39*wind)
       }
     }
   }else if(wolf){
     const spine=sin(phase*2)*move
     y+=.116*Math.abs(step)
     lean=-.27*wind+.16*spine-.27*sin(2*PI*u)
     sy+=.058*spine-.14*wind
     twist=.077*drive
     joint.LegL.rotation.x=.76*step-.42*wind+.54*sin(PI*u)
     joint.LegR.rotation.x=-.76*step-.42*wind+.54*sin(PI*u)
     joint.ArmL.rotation.x=-.79*sin(phase+.46)*move+.52*wind-.82*sin(PI*u)
     joint.ArmR.rotation.x=.79*sin(phase+.46)*move+.52*wind-.82*sin(PI*u)
   }else if(boss){
     const plant=Math.abs(step)**6,arms=[joint.ArmR,joint.ArmL],f=o.form
     if(name==='king'){
       const lodged=o.state==='stuck'
       const lift=o.wind?ease((1-o.wind/o.windLength)*1.38)*(1-ease((.14-o.wind)/.14)):0
       roll=.094*drive-.062*lift
       lean=.046*move-.11*lift+(lodged?.09:0)
       joint.ArmR.rotation.x=-.32-1.31*lift+(lodged?.34:0)
       joint.ArmL.rotation.x=.29*step-1.05*lift
       y+=.091*plant
     }else if(name==='golem'){
       joint.ArmL.rotation.x=o.state==='exposed'?.98:o.stagger?1.13:0
       joint.ArmR.rotation.x=.27*step-2.61*wind-1.19*attack
       y+=.06*plant;lean=.07*move+.09*attack
     }else if(name==='mist'){
       y+=.14+.18*sin(2*t)+.24*wind
       joint.Veil.rotation.z=.19*sin(2.9*t)
       for(let i=0;i<2;i++)arms[i].rotation.z=(i?1:-1)*(.17*sin(2*t+i)+.94*wind)
       twist=.22*sin(t*2)
     }else if(name==='wraith'){
       y+=mix(.32+.15*sin(2*t)+.21*wind,-1.31,o.contact??Number(o.state==='landed'))
       joint.Orbit.rotation.y=t*1.48
       joint.Orbit.rotation.z=.13*sin(t*2)
       joint.Signal.visible=sin(t*17)>.04||!!o.wind
       lean=.16*attack-.12*wind
     }else if(name==='tyrant'){
       lean=.115+.18*move+.19*wind+.17*attack
       twist=(o.phase%2?1:-1)*(.83*wind-.98*attack)
       joint.Tail.rotation.y=.42*sin(t*4)
       joint.Tail.rotation.x=-lean*.66
       for(let i=0;i<2;i++)arms[i].rotation.x=(i?1:-1)*(.38*step+.7*wind)-.63*attack
       y+=.18*Math.abs(step)
     }else if(name==='decay'){
       y+=.19+.14*sin(t*2.3)
       lean=.045*move-.065*wind+.12*attack
       roll=.037*sin(t*1.6)
       joint.ArmR.rotation.x=-1.57*wind-.31*attack
       joint.ArmL.rotation.x=-.46*wind
       joint.Shell.visible=o.seal===0
       joint.Core.visible=o.stageIndex===5
       joint.Core.scale.setScalar(1.65+.18*sin(t*7))
       joint.Halo.rotation.z=t*.32
       for(let j=0;j<5;j++){
         const m=joint['Seal'+j],a=t*.32+j*1.257+.25
         m.visible=o.order?.slice(o.stageIndex).includes(j)&&o.shattered!==j
         m.position.set(3.04*cos(a),3.37+3.04*sin(a),-1)
         m.scale.setScalar(j===o.seal?1.33:.94)
         if(j<3){
           const n=joint['Node'+j],phase=t*2+j*2*PI/3
           n.visible=!!o.nodes?.[j]?.hp
           n.position.set(2.8*sin(phase),2.1+.38*sin(phase+1),2.8*cos(phase))
         }
       }
     }
     if(joint.LegL){
       joint.LegL.rotation.x=.52*step
       joint.LegR.rotation.x=-.52*step
     }
     if(f){
       // A special attack poses the whole body by a few numbers.
       const {raise,strike,reach}=f
       twist=f.spin;lean=f.lean+.03*sin(t*5);roll*=.4
       y-=.34*f.squat;sy*=1-.17*f.squat+.05*raise
       if(name==='king'){joint.ArmR.rotation.x=-.32-2.05*raise+.5*strike;joint.ArmL.rotation.x=-1.5*raise+.35*strike}
       else if(name==='golem'){joint.ArmR.rotation.x=-2.5*raise-1.05*strike;joint.ArmL.rotation.x=-.42*reach}
       else if(name==='mist'){for(let i=0;i<2;i++)arms[i].rotation.z=(i?1:-1)*(1.25*raise+.15*sin(6*t+i));joint.Veil.rotation.z=.3*sin(5*t)}
       else if(name==='wraith'){joint.Orbit.rotation.y=t*(1.5+5*raise);joint.Orbit.rotation.x=1.25*reach;joint.Signal.visible=sin(t*34)>-.2;lean-=.3*f.recoil}
       else if(name==='tyrant'){for(let i=0;i<2;i++){arms[i].rotation.x=-2.3*raise-.75*strike;arms[i].rotation.z=(i?1:-1)*.5*raise}joint.Tail.rotation.x=-lean*.66}
       else if(name==='decay'){joint.ArmR.rotation.x=-2*raise-.5*strike;joint.ArmL.rotation.x=-1.3*raise-.8*reach}
     }else{
       if(name==='wraith')joint.Orbit.rotation.x=0
       if(name==='tyrant')for(const arm of arms)arm.rotation.z=0
     }
     if(name==='golem')joint.ArmL.visible=!o.disarmed
     if(o.stagger||o.open>0){lean=.31;y+=.12;roll=.09+.044*sin(t*15);sy*=.81}
   }
   const bend=.3*impact+fall*1.58
   body.rotation.set(lean*(1-fall)+cos(toward)*bend,twist,roll*(1-fall)-sin(toward)*bend,'YXZ')
   body.position.y=y+(o.lift||0)+arc((o.fall||0)/2.33,1/2.33)
   sy=Math.max(.52,sy)
   const fade=1-.64*fall*fall,across=fade/Math.sqrt(sy)
   body.scale.set(across,fade*sy,across)
   shadow.scale.setScalar((1-.41*limit(y+(o.lift||0)))*fade)
   shadow.material.opacity=(o.mist&&!o.weak?.04:.21)*(1-.48*limit(y))*(1-fall)
   for(const [node,p] of origin){
     if(!/decay(Seal|Node)/.test(node.name))node.position.copy(p)
     if(fall){
       node.position.multiplyScalar(1+fall*.72)
       node.position.z+=cos(toward)*fall*(boss?1.6:.53)
       node.position.x+=sin(toward)*fall*(boss?1.6:.53)
     }
   }
 }
}
