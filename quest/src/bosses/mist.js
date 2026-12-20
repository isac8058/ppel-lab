import {sculpt} from './parts.js'
export default ()=>sculpt('mist',({box,gem,oval,ring,cone,bar,joint,both,ink,gold,light})=>{
 const jade=0x1f978a,deep=0x164559,mint=0x64f6bc
 joint('Chest',0,3,0,()=>{
   cone(deep,0,2.74,0,.53,.16,1.83)
   oval(ink,0,3.75,0,.55,.61,.48)
   both(s=>{
     gem(mint,.2*s,3.68,.46,.085,.213,.05,s*-.3)
     bar(jade,[0,3.34,.04],[1.03*s,3.04,.04],.3,.17)
   })
   gem(light,0,3.09,.52,.17,.27,.1)
   cone(jade,0,4.44,0,1.22,2.17,.69,16)
   cone(deep,0,4.17,0,2.23,2.36,.19,16)
   cone(mint,0,4.08,0,2.41,2.29,.09,16)
   cone(deep,0,4.98,0,.21,1.27,.48,16)
   gem(mint,0,5.28,0,.2,.39,.2)
   for(let i=0;i<16;i++){
     const a=i*Math.PI/8,x=Math.sin(a),z=Math.cos(a)
     bar(i%2?mint:deep,[1.18*x,4.84,1.18*z],[2.21*x,4.16,2.21*z],.018,.079)
     gem(mint,2.17*x,3.98,2.17*z,.082,i%2?.3:.17,.082)
     if(i%4===2)bar(light,[2.17*x,4,2.17*z],[2.17*x,2.21,2.17*z],.025,.008)
   }
 })
 both((s,k)=>joint('Arm'+k,s*.84,3.16,0,()=>{
   bar(jade,[s*.8,3.2,0],[s*1.46,2,0],.21,.36)
   cone(mint,s*1.46,1.94,0,.41,.45,.14)
   for(let j=-1;j<=1;j++)bar(j?jade:mint,[s*1.46+j*.28,1.91,0],[s*1.56+j*.39,.54+.25*j*s,-.42],.15,0)
 }))
 joint('Veil',0,2,0,()=>{
   for(let i=0;i<7;i++){
     const x=Math.sin(i*.9),z=Math.cos(i*.9)
     bar(i%2?mint:jade,[.17*x,2.4,.17*z],[.61*x,.14+z*z*.52,.53*z],.16,.018)
   }
 })
})
