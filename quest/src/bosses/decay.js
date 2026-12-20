import {sculpt} from './parts.js'
export default ()=>sculpt('decay',({box,gem,oval,ring,cone,bar,joint,both,ink,gold,light})=>{
 const copper=0xb55836,board=0x144856,trace=0x5afcdf,rose=0xf63b71
 joint('Chest',0,3,0,()=>{
   for(let j=0;j<8;j++){
     const w=.51+j*.102,y=2.02+j*.353
     box(j%2?board:ink,0,y,0,2*w,.33,1.33,j%2?.07:-.06)
     both(s=>{
       box(j%3?copper:trace,s*w*.64,y,.69,w*.71,.059,.08)
       gem(gold,s*w*.89,y,.75,.09,.09,.07)
     })
   }
   both(s=>{
     for(let j=0;j<4;j++){
       const x=s*(.18+.24*j)
       bar(j%2?ink:board,[x,2.22,0],[x*1.62,.18+.31*j,-.41],.17,.02,4)
       bar(copper,[x,2.18,.18],[x*1.6,.39+.29*j,-.28],.035)
     }
   })
   gem(ink,0,5.12,0,.69,1,.76)
   both(s=>{
     box(trace,s*.21,5.12,.63,.34,.11,.12,.33*s)
     for(let j=0;j<3;j++){
       const x=s*(.16+j*.23),end=[x*1.72,6.64-j*.27,-.31]
       bar(copper,[x,5.39,0],[x*1.37,5.97,0],.106,.054)
       bar(gold,[x*1.48,6.08,-.091],end,.071,.033)
       gem(trace,...end,.091,.143,.097)
     }
   })
   ring(gold,0,3.92,.76,.65,.084)
   ring(ink,0,3.92,.72,.49,.176)
 })
 joint('ArmR',-1.18,4.47,0,()=>{
   bar(copper,[-1,4.28,0],[-2.24,3.85,0],.58,.45)
   for(let i=0;i<6;i++){
     const x=-2.11-.19*i,y=4.29-.435*i
     box(i%2?board:ink,x,y,0,1.44+i*.073,.39,1.68,-.31)
     box(i%3?copper:trace,x,y,.86,1.41,.078,.058,-.31)
     gem(gold,x-.48,y+.14,.94,.13,.13,.08)
   }
   for(let j=0;j<4;j++)bar(copper,[-3.85+j*.46,1.97,.35],[-3.52+j*.42,.74+j*.12,1.19],.19,.033)
 })
 joint('ArmL',1.17,4.49,0,()=>{
   bar(board,[1.09,4.27,0],[1.87,3.34,0],.39,.19)
   bar(ink,[1.87,3.34,0],[2.61,4.02,.64],.2,.13)
   gem(trace,2.65,4.38,.63,.27,.43,.25)
 })
 joint('Core',0,3.94,.81,()=>{gem(rose,0,3.94,.84,.46,.61,.57);gem(light,0,3.94,1.27,.25,.29,.31)})
 joint('Shell',0,3.64,0,()=>{
   for(let j=0;j<4;j++){
     cone(j%2?copper:0xdb5422,0,2.79+j*.49,0,1.21+j*.11,.96+j*.11,.59,6)
     cone(gold,0,3+j*.49,0,1.26+j*.11,1.22+j*.11,.077,6)
   }
   gem(gold,0,3.85,1.53,.43,.64,.28)
 })
 joint('Halo',0,3.37,-1,()=>{
   for(let j=0;j<5;j++){
     ring(copper,0,3.37,-1,3.04,.079,0,0,j*1.257+.43,.98)
     ring(gold,0,3.37,-1,3.21,.027,0,0,j*1.257+.43,.68)
   }
 })
 const colors=[0xffbb49,0x8ac6ff,0x64f6bc,0xffb860,0xff91b6]
 colors.forEach((c,i)=>{
   joint('Seal'+i,0,0,0,()=>{
     ring(ink,0,0,0,.47,.11);ring(c,0,0,.11,.45,.046)
     gem(c,0,0,0,.36,.64,.26);gem(light,0,0,.2,.14,.3,.15)
   })
   if(i<3)joint('Node'+i,0,0,0,()=>{
     ring(gold,0,0,0,.41,.07);oval(ink,0,0,0,.32,.32,.32);gem(rose,0,0,.22,.24,.24,.24)
   })
 })
})
