import {village,lanes,homes,towers} from './data/regions.js'

// The plan of the village, drawn once from the same places the world is built
// from. North is up, one metre is `scale` units and (0, 65) is the middle.
export const scale=4.5
export const at=(x,z)=>[120+x*scale,120+(z-65)*scale]
const hex=n=>'#'+n.toString(16).padStart(6,'0')
let sheet
export function plan(){
 if(sheet)return sheet
 sheet=document.createElement('canvas');sheet.width=sheet.height=360
 const c=sheet.getContext('2d');c.scale(1.5,1.5)
 function disc(x,z,r,color,edge){
   c.beginPath();c.arc(...at(x,z),r*scale,0,Math.PI*2);c.fillStyle=color;c.fill()
   if(edge){c.strokeStyle=edge;c.lineWidth=2;c.stroke()}
 }
 function slab(x,z,w,d,color){const [u,v]=at(x-w/2,z-d/2);c.fillStyle=color;c.fillRect(u,v,w*scale,d*scale)}
 function line(points,width,color){
   c.beginPath();points.forEach(([x,z],i)=>c[i?'lineTo':'moveTo'](...at(x,z)))
   c.lineWidth=width;c.strokeStyle=color;c.stroke()
 }
 c.lineCap=c.lineJoin='round'
 c.fillStyle='#2c5945';c.fillRect(0,0,240,240)
 // Woods around the wall.
 for(let i=0;i<150;i++){
   const a=i*2.39996,r=17+i*.093,x=r*1.22*Math.sin(a),z=65+r*Math.cos(a)
   if(Math.abs(x)<22.4&&z>48.6&&z<81.4||Math.abs(x)<3)continue
   disc(x,z,1.25+(i%4)*.22,['#3f7a50','#35694a','#c9793c','#4c8a55'][i%4],'#21463699')
 }
 slab(0,65,42,30,'#8fb556')
 for(let i=0;i<70;i++){const x=(i*7.31)%40-20,z=50.8+(i*4.77)%28.4;disc(x,z,.24,i%3?'#a7c868':'#7aa24b')}
 for(const [width,color] of [[19,'#c9995c'],[15,'#ecc88d']]){
   for(const lane of lanes)line(lane.map(([x,z])=>[x,Math.min(z,86)]),width,color)
   disc(-1,68,8.4+(width-15)/9,color)
 }
 // The wall, open to the eye only where the road leaves it.
 for(const [width,color] of [[7,'#5a3b33'],[2.4,'#e3b569']])line([[-21,50],[21,50],[21,80],[-21,80],[-21,50]],width,color)
 for(const side of [-1,1])line([[3*side,52],[19*side,52]],2.6,'#7b4b30')
 slab(4.4,71,3.4,2.9,'#7d4a30')
 for(let j=0;j<6;j++)disc(3.6+j%3*.8,70.4+Math.floor(j/3)*1.2,.34,'#79c24b')
 for(const [x,z,roof] of homes){
   slab(x,z+.35,8.1,8,'#1f2f3355')
   slab(x,z,7.6,7.3,'#4b2d2a')
   slab(x-1.75,z,3.2,6.5,hex(roof));slab(x+1.75,z,3.2,6.5,hex(roof))
   c.fillStyle='#ffffff2e';c.fillRect(...at(x-3.35,z-3.25),3.35*scale,6.5*scale)
   slab(x,z,.5,6.7,'#ffdf9b')
 }
 for(const [x,z,k] of towers){
   disc(x,z,3.5*k,'#1b6890','#4b2d2a')
   disc(x-.5*k,z-.5*k,2.1*k,'#2f93bd');disc(x,z,.75*k,'#ffcf62')
 }
 disc(...village.fountain,2.6,'#ffdf9f','#a0714a');disc(...village.fountain,1.8,'#45cfdc');disc(...village.fountain,.6,'#e4ffff')
 return sheet
}
