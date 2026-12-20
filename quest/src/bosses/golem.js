import {sculpt} from './parts.js'
export default ()=>sculpt('golem',({box,gem,oval,ring,cone,bar,joint,both,ink,gold,light})=>{
 const edge=0x5263af,stone=0x849ee1,deep=0x292c55,ice=0x8ac6ff,glow=0x72ffff
 joint('Chest',0,1,0,()=>{
   for(let j=0;j<4;j++){
     box(j%2?edge:deep,0,1.29+.56*j,0,1.52+.15*j,.53,1.27)
     box(ice,0,1.51+.56*j,0,1.46+.15*j,.068,1.26)
   }
   box(stone,0,3.84,0,1.76,1.65,1.44)
   box(deep,0,4.68,0,1.96,.3,1.65)
   box(ink,0,3.94,.728,1.71,.42,.062)
   for(let j=-1;j<=1;j++)box(glow,j*.48,3.94,.78,.22,.21,.09)
   box(deep,0,2.81,-.76,1.28,1.28,.34,.785)
   gem(glow,0,2.81,-1,.68,1.09,.48)
   gem(light,0,2.81,-1.31,.34,.71,.24)
   both(s=>box(ice,.76*s,2.81,-.98,.07,1.38,.12))
 })
 both((s,k)=>joint('Leg'+k,s*.49,1.45,0,()=>{
   box(deep,s*.52,.71,0,.79,1.16,1.03)
   box(edge,s*.52,.4,.04,.93,.8,1.15)
   box(ice,s*.52,.49,.04,.94,.09,1.16)
 }))
 joint('ArmR',-.94,3.02,0,()=>{
   box(deep,-1.35,2.22,0,.79,1.96,.85)
   box(stone,-1.38,3.07,0,1.06,.95,1.22)
   box(edge,-1.44,1.62,.16,1,1.18,1)
   for(let i=0;i<3;i++)box(ice,-1.44,1.38+i*.27,.68,.09,.07)
 })
 joint('ArmL',1.01,2.62,.17,()=>{
   box(edge,1.22,2.7,.45,.78,1.23,1.39)
   box(deep,.73,1.93,1.37,2.65,3.33,.5)
   for(const s of [-1,1]){
     box(stone,.73+1.29*s,1.93,1.49,.23,3.46,.5)
     box(ice,.73+1.29*s,1.93,1.77,.077,3.18,.08)
     for(let j=-1;j<=1;j++)box(edge,.73+s*.59,1.93+j*1.05,1.67,1.13,1.01,.18)
     box(stone,.73,1.93+s*1.51,1.69,2.47,.19,.27)
   }
   for(let j=0;j<4;j++)box([deep,ice,ink,glow][j],.73,1.93,1.84+j*.078,1.54-j*.38,1.54-j*.38,.12,.785)
   for(const y of [.94,2.92])box(glow,.73,y,1.8,.13,.92,.07)
 })
})
