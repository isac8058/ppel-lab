export const village={spawn:[0,76],sage:[1.7,69],smith:[-10,65],tower:[7,60],fountain:[-4.8,70],gate:[0,62]}
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export const at=([x,z])=>({x,z})
export const clamp=(n,min,max)=>Math.min(max,Math.max(min,n))
export const entrance=[0,66],altar=[1.95,64],arena=[0,-66]
export const regions=[
 {card:'energy-storage',spell:'charge_arrow',boss:'king',hp:1375,kind:'slime',color:0xffbb49,attacks:['breath','acid','rush']},
 {card:'memory',spell:'memory_rewind',boss:'golem',hp:2730,kind:'bat',color:0x8ac6ff,attacks:['oblivion','grid','wall']},
 {card:'biosensor',spell:'sensing_eye',boss:'mist',hp:3520,kind:'mushroom',color:0x64f6bc,attacks:['veil','spores','bloom']},
 {card:'ai-paper',spell:'predict_bolt',boss:'wraith',hp:5920,kind:'drone',color:0xffb860,attacks:['noise','pulse','beams']},
 {card:'cherry-blossom',spell:'friction_storm',boss:'tyrant',hp:11100,kind:'wolf',color:0xff91b6,attacks:['cut','storm','nova']}
].map((r,i)=>({
 ...r,angle:2*Math.PI*i/5,level:3+2*i,
 mobs:[47,25,3,-19,-41].map((z,j)=>({
   kind:i===0&&j>2?'bat':r.kind,level:1+2*i+(j>2?1:0),x:(j%2?1:-1)*(.62+.19*j),z,
   hp:[26,45,71,96,126][i]
 }))
}))
export const restored=p=>p.zone>=0&&p.zone<p.cleared
export const destination=p=>at(p.portal||arena)
export const smithPos=p=>p.zone<0?at(village.smith):{x:destination(p).x+2.38,z:destination(p).z+.54}
export const points=p=>p.zone<0?{sage:at(village.sage),gate:at(village.gate),smith:smithPos(p)}:
 {altar:at(altar),...(restored(p)?{portal:destination(p),...(p.zone<4?{smith:smithPos(p)}:{})}:{})}
