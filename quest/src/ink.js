import {rank} from './special.js'
const {sin,cos,PI}=Math
const colors=['#ff7437','#72bcff','#55ffd1','#ffa721','#ff7bba']
function poly(c,path,fill,stroke,width=3){
 const p=typeof path==='string'?new Path2D(path):path
 if(fill){c.fillStyle=fill;c.fill(p)}
 if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke(p)}
}
function shape(c,x,y,n,r,col,outline,a=0){
 c.beginPath()
 for(let j=0;j<n;j++){const v=a+j*PI*2/n;c.lineTo(x+r*cos(v),y+r*sin(v))}
 c.closePath();c.fillStyle=col;c.fill()
 if(outline){c.lineWidth=2;c.strokeStyle=outline;c.stroke()}
}
function portrait(c,tint,tier){
 const k='#111427',hair='#282845',skin='#ffbd83',gold='#ffce51'
 const paint=(path,col,w=5)=>poly(c,path,col,k,w)
 // Windblown navy fringe, copper fillet, two plumes and the hero's red scarf.
 paint('M-42 88 L-321 174 L-297 117 L-472 98 L-337 68 L-452 2 L-149 24 Z','#bd2037')
 paint('M-103 79 L-298 76 L-373 43 L-325 49 L-401 -51 L-251 -14 L-359 -140 Q-185 -101 -102 -60Z','#e33729')
 paint('M-171 -67 Q-302 -179 -206 -295 Q-222 -227 -142 -198 Q-97 -168 -125 -70Z','#ff7e23')
 paint('M-166 57 Q-250 -73 -154 -179 Q-42 -272 142 -177 L232 -144 L190 -133 L244 -76 L186 -81 L189 11 L138 69 L-43 169Z',hair)
 paint('M-159 11 L-89 -146 L120 -148 L172 -67 L148 79 L63 159 L-9 145 L-103 95Z',skin,7)
 poly(c,'M-113 -45 L155 -102 L114 -47 L58 -25 L-43 21 L-71 76 L3 147 L-102 95Z','#df7851')
 paint('M-106 64 Q-203 29 -171 -19 Q-148 -39 -106 0 Z',skin)
 poly(c,'M-152 -4 Q-139 11 -136 32 L-121 16Z','#ce653d')
 paint('M-139 37 L-209 -36 L-168 -23 L-192 -130 Q-28 -266 187 -148 L238 -119 L194 -107 L240 -61 L181 -74 L196 -20 L131 -82 L97 -52 L95 -87 L-28 -4 L-4 -64 L-90 45 L-102 -15Z',hair)
 poly(c,'M-174 -118 Q-26 -244 160 -153 L64 -149 L79 -176 L-39 -134 L-13 -163 L-145 -83 Z','#464a75')
 paint('M-189 -90 Q-15 -154 191 -140 L206 -119 Q1 -121 -178 -59 Z',gold)
 paint('M24 -125 L54 -155 L86 -127 L54 -97 Z',tint,4)
 poly(c,'M43 -128 L55 -145 L57 -117Z','white')
 // Foreshortened eyes with dark top lids and reflected circuit light.
 for(const side of [-1,1]){
   c.save();c.translate(59+side*62,6);c.scale(-side*(side===1?.71:1),1)
   paint('M-57 -20 Q-35 35 39 13 L44 8 Q-9 -20 -57 -20Z','#fff6dd',4)
   c.save();c.clip(new Path2D('M-57 -20 Q-35 35 39 13 L44 8 Q-9 -20 -57 -20Z'))
   shape(c,12,0,24,22,k);shape(c,12,3,20,16,tint);shape(c,12,0,18,10,k);shape(c,17,-5,9,4,'white');c.restore()
   poly(c,'M-71 -42 L-30 -34 L50 4 L46 11 L-34 -13Z',k)
   poly(c,'M-40 -57 L47 -5 L50 -12 L-23 -52Z',k)
   poly(c,'M-46 26 L-5 30 L-42 34Z','#b86048');c.restore()
 }
 poly(c,'M62 13 L89 45 L63 54 L77 42Z',k)
 paint('M12 94 Q37 65 99 68 Q73 113 58 121 L40 120Z','#641c2d',4)
 poly(c,'M19 91 Q53 71 93 72 L79 83 Q51 84 26 101Z','white')
 paint('M-193 58 L-87 82 L19 146 L102 143 L141 209 L-199 251Z','#e53031')
 poly(c,'M-157 108 L15 171 L-98 158 L-2 208Z','#821e37')
 paint('M-169 89 L-231 138 L-173 224 L-78 171Z',gold)
 paint('M-164 113 L-202 142 L-168 188 L-110 163 Z','#217299')
 c.save();c.translate(221,155);c.rotate(.4)
 const w=22+tier*5
 c.scale(w/34,1)
 paint('M-32 25 L-48 -283 L0 -424 L48 -283 L32 25Z',['#b56839','#d4662d','#ccf2ff','#084c57','#243765'][tier])
 poly(c,'M-31 13 L-43 -287 L0 -414 L0 15Z','#ffffff7a')
 poly(c,'M-7 -6 L-7 -277 L0 -328 L8 -277 L8 -6Z',tint)
 paint('M-112 -21 L-31 0 L0 -19 L37 0 L111 -21 L66 29 L0 41 L-66 29Z',gold)
 shape(c,0,9,4,27,tint,k);c.restore()
}
export function comic(c,g,i,t,image){
 const w=innerWidth,h=innerHeight,ink='#080e20',tint=colors[i],m=Math.min(w,h),tall=w<h
 c.fillStyle=ink;c.globalAlpha=Math.min(1,t*12);c.fillRect(0,0,w,h)
 const x=w*.48,y=h*.435
 c.save();c.translate(x,y);c.rotate(-.088)
 const hh=tall?h*.225:h*.318
 c.beginPath();c.rect(-w,-hh,w*2,hh*2);c.clip()
 const glow=c.createRadialGradient(0,0,10,0,0,w*.65)
 glow.addColorStop(0,'white');glow.addColorStop(.37,tint);glow.addColorStop(1,ink)
 c.fillStyle=glow;c.fillRect(-w,-h,2*w,2*h)
 c.fillStyle='#07122362'
 c.beginPath()
 for(let j=-70;j<70;j++)for(let k=-28;k<29;k++){
   const r=1+Math.abs(j)*.058
   c.moveTo(j*12+r,k*12);c.arc(j*12,k*12,r,0,PI*2)
 }
 c.fill()
 for(let j=0;j<58;j++){
   const a=j*12.79,q=(a%1-.5)*w,b=(sin(j*459+t*36)*.23+.68)*h
   c.beginPath();c.moveTo(q-62,hh);c.quadraticCurveTo(q+21,hh-b*.57,q-32,hh-b)
   c.lineTo(q+39,hh);c.fillStyle=j%3?tint:'#fff7ce';c.globalAlpha=.6;c.fill()
 }
 c.globalAlpha=1
 c.save();c.translate(w*.94*Math.max(0,1-t*4.9)**2,0)
 if(image?.complete&&image.naturalWidth){
   const ratio=image.naturalWidth/image.naturalHeight
   const H=Math.max(hh*2,(w*1.11+hh*.16)/ratio)*(1+.06*t)
   const W=ratio*H,X=-W*(tall?.476:.448),Y=-Math.max(hh,H*.401)
   c.drawImage(image,X,Y,W,H)
   // Keep the ink black and light the paper from both edges of the panel.
   c.globalCompositeOperation='multiply'
   const stain=c.createLinearGradient(0,-hh,0,hh)
   stain.addColorStop(0,tint);stain.addColorStop(.42,tint+'84')
   stain.addColorStop(.67,tint+'aa');stain.addColorStop(1,tint)
   c.fillStyle=stain;c.fillRect(X,Y,W,H)
   c.globalCompositeOperation='screen'
   const aura=c.createLinearGradient(X,0,X+W,0)
   aura.addColorStop(0,tint+'b0');aura.addColorStop(.43,tint+'0a')
   aura.addColorStop(.64,tint+'00');aura.addColorStop(1,tint+'be')
   c.fillStyle=aura;c.fillRect(X,Y,W,H)
 }else{
   c.translate(-(tall?35:20),0)
   const scale=Math.min(w/597,h/417)*(.91+t*.16)
   c.scale(scale,scale);portrait(c,tint,g.p.sword)
 }
 c.restore()
 for(let j=0;j<166;j++){
   const a=j*2.4,r=(.26+.15*Math.abs(sin(j+t*7)))*m
   c.beginPath();c.moveTo(r*cos(a),r*sin(a))
   for(const d of [-.006,.006])c.lineTo(w*cos(a+d),h*sin(a+d)*w/h)
   c.fillStyle=j%3?'#fff7e8ba':'#101533cc';c.fill()
 }
 c.fillStyle='#fff4dd';c.fillRect(-w,-hh,w*2,7);c.fillRect(-w,hh-7,w*2,7)
 c.restore()
 function brush(word,x,y,n,max,color,skew){
   c.save();c.translate(x,y);c.rotate(skew);c.transform(1,0,-.17,1,0,0)
   c.font='1000 '+n+'px "궁서","Gungsuh","Malgun Gothic",sans-serif'
   c.textAlign='center';c.textBaseline='middle';c.lineJoin='round'
   for(const [width,col] of [[n*.205,ink],[n*.1,tint],[n*.052,ink]]){
     c.strokeStyle=col;c.lineWidth=width;c.strokeText(word,0,0,max)
   }
   c.fillStyle=color;c.fillText(word,0,0,max);c.restore()
 }
 if(t>.18)brush(g.s.yell,w*(tall?.34:.205),h*.194,m*.149,w*(tall?.55:.325),'white',-.21)
 if(t>.32){
   // A finisher has its own name. The spell it grew from stands above it.
   const strong=rank(g.p)>0
   if(strong)brush(g.s.spellsList[i],w*.5,h*(tall?.728:.7),m*.05,w*.7,'#fff',-.064)
   brush(strong?g.s.finishers[i]:g.s.spellsList[i],w*.5,h*.794,m*.117,w*.868,'#fff3bd',-.064)
 }
 if(t>.78){
   c.beginPath();c.arc(x,y,(t-.78)*5*w,0,PI*2);c.strokeStyle='white';c.lineWidth=12;c.stroke()
   c.fillStyle='rgba(255,255,255,'+Math.min(1,(t-.78)*5)+')';c.fillRect(0,0,w,h)
 }
}
// The magic itself is drawn in the scene. Ink lines rush in from the border
// for a moment and leave the middle of the picture open.
export function rush(c,i,u,strong){
 const w=innerWidth,h=innerHeight,t=Math.min(1,u*2.6),fade=1-t
 if(fade<=0)return
 const rim=c.createRadialGradient(w/2,h/2,Math.min(w,h)*.36,w/2,h/2,Math.hypot(w,h)*.56)
 rim.addColorStop(0,colors[i]+'00');rim.addColorStop(1,colors[i])
 c.globalAlpha=fade*.5;c.fillStyle=rim;c.fillRect(0,0,w,h)
 c.translate(w/2,h/2);c.globalAlpha=fade*.85
 const far=Math.hypot(w,h)*.6
 for(let j=0,n=strong?96:64;j<n;j++){
   const a=j*2.4+Math.floor(u*24)*.7,near=far*(.56+.3*Math.abs(sin(j*7.3))+.22*t),d=.004+.011*Math.abs(cos(j*3.1))
   c.beginPath();c.moveTo(near*cos(a),near*sin(a));c.lineTo(far*1.2*cos(a-d),far*1.2*sin(a-d));c.lineTo(far*1.2*cos(a+d),far*1.2*sin(a+d))
   c.fillStyle=j%3?'#fffaf0':colors[i];c.fill()
 }
}
