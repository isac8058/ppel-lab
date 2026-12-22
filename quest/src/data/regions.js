export const village={spawn:[0,76],sage:[1.7,69],smith:[-10,65],tower:[7,60],fountain:[-4.8,70],gate:[0,62]}
// Roads, houses (x, z, roof) and towers (x, z, size) of the village. The world and its map share them.
export const lanes=[[[0,83],[0,48]],[[1,68],[10,66]],[[-15,65],[8,65]],[[0,72],[8,61]]]
export const homes=[[-10,58,0x344464],[-17,70,0xc23b24],[16,70,0xdb5126],[17,48,0x18669a],[-11,44,0xbd4235]]
export const towers=[[...village.tower,1],[10.8,59,.6],[4,57,.53]]
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export const at=([x,z])=>({x,z})
export const clamp=(n,min,max)=>Math.min(max,Math.max(min,n))
export const entrance=[0,66],altar=[1.95,64],arena=[0,-66]
// The first attack of each boss is its signature. The rest follow in this order.
export const regions=[
 {card:'energy-storage',spell:'charge_arrow',boss:'king',hp:1100,kind:'slime',color:0xffbb49,attacks:['breath','crash','lava','sweep','acid']},
 {card:'memory',spell:'memory_rewind',boss:'golem',hp:2000,kind:'bat',color:0x8ac6ff,attacks:['oblivion','laser','sweep','shield','wall','grid']},
 {card:'biosensor',spell:'sensing_eye',boss:'mist',hp:1700,kind:'mushroom',color:0x64f6bc,attacks:['veil','ambush','spores','pull','bloom']},
 {card:'ai-paper',spell:'predict_bolt',boss:'wraith',hp:4500,kind:'drone',color:0xffb860,attacks:['noise','missile','snipe','pulse','missile','beams']},
 {card:'cherry-blossom',spell:'friction_storm',boss:'tyrant',hp:8000,kind:'wolf',color:0xff91b6,attacks:['cut','flash','gale','dive','storm']}
].map((r,i)=>({
 ...r,angle:2*Math.PI*i/5,level:3+2*i,
 mobs:[47,25,3,-19,-41].map((z,j)=>({
   kind:i===0&&j>2?'bat':r.kind,level:1+2*i+(j>2?1:0),x:(j%2?1:-1)*(.62+.19*j),z,
   hp:[26,45,71,96,126][i]
 }))
}))
export const styles=[
 {speed:3.12,wind:1.1,range:6.4,rest:1.21,power:1.5},
 {speed:1.67,wind:.79,range:7.4,rest:.41,power:1},
 {speed:1.57,wind:.53,range:14,rest:1.74,power:1},
 {speed:7.55,wind:.67,range:19,rest:.35,power:1},
 {speed:9.12,wind:.35,range:5.65,rest:1.05,power:.6}
]
export function attackPower(g){
 const i=g.boss?.final?g.boss.seal:g.p.zone
 return +((5+i)*1.8*styles[i].power*(g.boss?.final?.58:1)).toFixed(2)
}
export const restored=p=>!p.duel&&p.zone>=0&&p.zone<p.cleared
export const destination=p=>at(p.portal||arena)
export const smithPos=p=>p.zone<0?at(village.smith):{x:destination(p).x+2.38,z:destination(p).z+.54}
export const points=p=>p.zone<0?{sage:at(village.sage),gate:at(village.gate),smith:smithPos(p)}:
 {altar:at(altar),...(restored(p)?{portal:destination(p),...(p.zone<4?{smith:smithPos(p)}:{})}:{})}
