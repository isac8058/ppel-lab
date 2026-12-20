import {sculpt} from './parts.js'
export default ()=>sculpt('king',({box,gem,oval,ring,cone,bar,joint,both,ink,gold,light})=>{
 const rust=0xac4024,dark=0x562532,fire=0xff8f19,bronze=0xe0722e
 joint('Chest',0,1,0,()=>{
   oval(dark,0,1.82,0,1.62,1.36,1.12)
   for(let j=0;j<4;j++){
     const y=1.08+.42*j,r=1.24+.154*j
     cone(j%2?rust:bronze,0,y,0,r,r-.2,.51,10)
     cone(dark,0,y-.22,0,r-.13,r-.24,.12,10)
     both(s=>gem(gold,s*.56,y+.01,r-.16,.09,.08,.08))
   }
   oval(ink,0,3.03,.38,.85,.75,.88)
   cone(rust,0,3.49,.39,.49,.98,.68,9)
   cone(gold,0,3.22,.41,.99,1.05,.11,9)
   both(s=>{
     bar(bronze,[s*.58,3.55,.32],[s*1.35,3.9,.12],.32,.2)
     bar(gold,[s*1.35,3.9,.12],[s*1.58,4.38,.12],.2,0)
     box(fire,s*.34,3.02,1.21,.51,.12,.12,s*.23)
     box(dark,s*.57,2.48,1.45,1.47,.42,.4,s*.34)
     box(gold,s*.57,2.62,1.67,1.37,.065,.07,s*.34)
   })
   ring(ink,0,2.12,1.65,.48,.15);ring(gold,0,2.12,1.78,.43,.056)
   gem(fire,0,2.12,1.72,.34,.48,.21);gem(light,0,2.12,1.85,.15,.31,.11)
 })
 both((s,k)=>{
   joint('Leg'+k,s*.85,.98,0,()=>{
     box(ink,s*.88,.57,0,.98,.93,.99)
     box(dark,s*.92,.27,.26,1.17,.54,1.42)
     box(bronze,s*.92,.42,.94,1.11,.23,.13)
   })
   joint('Arm'+k,s*1.76,2.73,0,()=>{
     const x=s*2.13
     oval(dark,x,2.31,0,.91,1.11,.92)
     for(let j=0;j<3;j++){
       const y=2.46+j*.39
       cone(j===2?bronze:rust,x,y,0,.84-j*.11,1.07-j*.11,.53)
       cone(gold,x,y-.21,0,1.07-j*.11,1.08-j*.11,.07)
     }
     cone(dark,x,1.59,.47,.79,.89,.99)
     for(const y of [1.15,1.91])cone(bronze,x,y,.47,.89,.89,.15)
     for(let j=-1;j<=1;j++)box(j?rust:bronze,x+j*.41,1.15,1,.38,.73,.65)
     if(s<0){
       const a=-2.39
       bar(ink,[a,1.26,.32],[a,1.26,3.08],.14)
       for(const z of [1.51,1.86,2.22])bar(gold,[a,1.26,z],[a,1.26,z+.12],.18)
       box(dark,a,1.26,3.02,1.91,1.55,1.32)
       both(q=>{
         box(bronze,a+q*.83,1.26,3.02,.45,1.77,1.53)
         box(gold,a+q*.55,1.26,3.02,.11,1.66,1.47)
       })
       box(fire,a,1.26,3.71,.65,.65,.14,.785);box(ink,a,1.26,3.82,.32,.32,.12,.785)
     }
   })
 })
})
