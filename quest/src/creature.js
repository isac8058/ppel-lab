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
     const plant=Math.abs(step)**6
     lean=.107*move-.30*wind+.38*attack
     y+=.134*drive*drive
     sy+=-.06*plant-.106*wind+.06*attack
     roll=.072*drive-.11*wind+.109*attack
     twist=.105*step-.41*wind+.55*attack
     joint.LegL.rotation.x=.51*step+.11*wind
     joint.LegR.rotation.x=-.51*step-.11*wind
     joint.ArmL.rotation.x=-.44*step-.93*wind+.48*attack
     joint.ArmR.rotation.x=.44*step-2.12*wind-1.6*attack
     joint.ArmR.rotation.z=-.1-.56*wind-.97*attack
     if(o.state==='charge')lean=.46
     if(o.stagger){lean=1.16;y=.45;roll=.32}
   }
   const bend=.3*impact+fall*1.58
   body.rotation.set(lean*(1-fall)+cos(toward)*bend,twist,roll*(1-fall)-sin(toward)*bend,'YXZ')
   body.position.y=y+(o.lift||0)+(boss?.29:.17)*fall
   sy=Math.max(.52,sy)
   const fade=1-.64*fall*fall,across=fade/Math.sqrt(sy)
   body.scale.set(across,fade*sy,across)
   shadow.scale.setScalar((1-.41*limit(y+(o.lift||0)))*fade)
   shadow.material.opacity=(o.mist&&!o.weak?.04:.21)*(1-.48*limit(y))*(1-fall)
   for(const [node,p] of origin){
     node.position.copy(p)
     if(fall){
       node.position.multiplyScalar(1+fall*.72)
       node.position.z+=cos(toward)*fall*(boss?1.6:.53)
       node.position.x+=sin(toward)*fall*(boss?1.6:.53)
     }
   }
 }
}
