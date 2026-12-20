import {sculpt} from './parts.js'
export default ()=>sculpt('tyrant',({box,gem,oval,ring,cone,bar,joint,both,ink,gold,light})=>{
 const pink=0xff4577,silk=0xff91b6,a=0x61204e
 joint('Chest',0,2,0,()=>{
   bar(ink,[0,2.1,0],[0,3.89,.36],.22,.5)
   oval(a,0,4.35,.46,.42,.55,.46)
   gem(ink,0,4.33,.77,.44,.61,.31)
   both(s=>{
     bar(pink,[s*.18,4.53,.43],[s*.51,5.13,-.57],.156,.01)
     box(light,s*.154,4.38,1,.24,.071,.06,s*.4)
     for(let j=0;j<4;j++)bar(j%2?pink:a,[0,3-j*.19,.28],[s*.45,3.43-j*.22,.32],.08,.03)
     bar(a,[0,3.66,.35],[s*.94,3.9,.08],.32,.16)
     bar(pink,[0,3.92,.26],[s*.98,4.57,-1.49],.18,0)
   })
   gem(silk,0,3.63,.83,.16,.35,.12)
 })
 joint('Tail',0,2.23,0,()=>{
   let prev=[0,2.23,0]
   for(let j=1;j<=14;j++){
     const end=[1.6*Math.sin(j*.37),2.22-j*.154,-j*.29]
     bar(j%3?ink:pink,prev,end,.092);prev=end
   }
   gem(silk,...prev,.17,.12,.48)
 })
 both((s,k)=>{
   joint('Leg'+k,s*.24,2.32,0,()=>{
     bar(ink,[s*.22,2.34,0],[s*.61,1.25,.34],.22,.13)
     gem(pink,s*.61,1.25,.38,.19,.29,.21)
     bar(a,[s*.61,1.27,.34],[s*.78,.09,-.45],.186,.09)
     bar(ink,[s*.78,.13,-.45],[s*.82,.13,.25],.17,.054)
   })
   joint('Arm'+k,s*.72,3.77,.13,()=>{
     bar(ink,[s*.72,3.77,.13],[s*1.04,2.88,-.26],.17,.11)
     bar(a,[s*1.04,2.88,-.26],[s*1.3,2.06,.73],.21,.12)
     bar(gold,[s*1.08,1.78,.77],[s*1.53,2.37,.68],.073)
     for(let j=0;j<5;j++){
       const x=1.31+.476*j,y=2.05-.25*j,z=.74+.31*j
       bar(j%2?pink:silk,[x*s,y,z],[(x+.45)*s,y-.24,z+.3],.135,.047,4)
       bar(light,[x*s,y+.06,z],[(x+.49)*s,y-.17,z+.32],.034,.017)
     }
   })
 })
})
