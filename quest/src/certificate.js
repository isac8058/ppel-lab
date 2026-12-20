import {config} from './config.js'
export function grade(p){
 return config.grades.find(r=>p.elapsed<=r.seconds&&p.deaths<=r.deaths&&p.maxCombo>=r.combo&&p.opened.length>=r.books).rank
}
export function certificate(g,canvas){
 const p=g.p,a=g.s,ko=document.documentElement.lang==='ko'
 const phone=innerWidth<innerHeight,c=canvas.getContext('2d'),W=phone?1080:1600,H=phone?1030:922,ink='#142f40',gold='#814918',jade='#0c5151'
 const dodges=(ko?'완벽 회피':'Perfect dodges')+'  '+p.maxPerfectDodges
 const now=new Date()
 p.certificateDate??=[now.getFullYear(),now.getMonth()+1,now.getDate()].map(n=>String(n).padStart(2,'0')).join('. ')
 const time=Math.floor(p.elapsed),rank=grade(p)
 const stats=[[a.duration,Math.floor(time/60)+':'+String(time%60).padStart(2,'0')],[a.level,p.level],[a.maximum,p.maxCombo],[a.opened,p.opened.length+' / 5'],[a.falls,p.deaths]]
 canvas.width=W;canvas.height=H
 canvas.setAttribute('aria-label',[a.certificate,a.certify,a.grade,rank,...stats.flat(),dodges,p.certificateDate,'Printability for Printed Electronics Lab',a.professor].join(' '))
 const paper=g.director.art('cert_paper')
 const draw=()=>{
 const gradient=c.createRadialGradient(W/2,380,22,W/2,380,938)
 gradient.addColorStop(0,'#fffae9');gradient.addColorStop(.69,'#fff2d2');gradient.addColorStop(1,'#dab580')
 c.fillStyle=gradient;c.fillRect(0,0,W,H)
 const printed=paper?.complete&&paper.naturalWidth>0
 if(printed){
   // Split inside the blank margins to keep the circular emblems round.
   const w=paper.naturalWidth,h=paper.naturalHeight,r=Math.round(.156*h)
   const corner=Math.round(Math.min(W*.12,H*.16))
   const sx=[0,r,w-r,w],sy=[0,r,h-r,h],dx=[0,corner,W-corner,W],dy=[0,corner,H-corner,H]
   for(let j=0;j<3;j++)for(let i=0;i<3;i++)
     c.drawImage(paper,sx[i],sy[j],sx[i+1]-sx[i],sy[j+1]-sy[j],dx[i],dy[j],dx[i+1]-dx[i],dy[j+1]-dy[j])
 }
 else{
   let seed=583
   const rnd=()=>((seed=Math.imul(seed,16807)>>>0)/4294967296)
   c.fillStyle='#733c1810'
   for(let i=0;i<41000;i++)c.fillRect(W*rnd(),H*rnd(),rnd()*5,1+rnd())
 }
 function text(s,x,y,n,color=ink,max=1480,weight=700){
   c.fillStyle=color;c.textAlign='center';c.textBaseline='middle'
   c.font=weight+' '+n+'px Georgia,"Malgun Gothic","Apple SD Gothic Neo",serif'
   c.fillText(s,x,y,max)
 }
 if(!printed){
 for(const [m,w,col] of [[19,8,ink],[33,3,gold],[45,2,gold]]){
   c.strokeStyle=col;c.lineWidth=w;c.strokeRect(m,m,W-2*m,H-2*m)
 }
 for(const sx of [-1,1])for(const sy of [-1,1]){
   c.save();c.translate(sx<0?W:0,sy<0?H:0);c.scale(sx,sy);c.translate(45,45)
   for(let i=0;i<3;i++){
     const k=i*14+11
     c.strokeStyle=i===1?jade:gold;c.lineWidth=4
     c.beginPath();c.moveTo(k,150-i*26);c.lineTo(k,84-i*7);c.lineTo(84-i*7,k);c.lineTo(206-i*45,k);c.stroke()
     c.beginPath();c.arc(212-i*45,k,6,0,Math.PI*2);c.stroke()
   }
   c.restore()
 }
 }
 if(phone){
   text('✦   P P E L   ✦',540,109,37,gold)
   text(a.certificate,540,204,ko?73:65,ink,916)
   c.strokeStyle=gold;c.lineWidth=2
   for(const y of [268,479,765]){c.beginPath();c.moveTo(99,y);c.lineTo(981,y);c.stroke()}
   const lines=ko?a.certify.replace('되살리고 ','되살리고|').replace('들어왔기에 ','들어왔기에|'):a.certify.replace('bearer ','bearer|').replace('entered ','entered|')
   lines.split('|').forEach((s,j)=>text(s,540,316+56*j,42,ink,923,500))
   const all=[[a.grade,rank],...stats]
   all.forEach(([key,n],j)=>{
     const x=255+285*(j%3),y=j<3?511:613
     text(key,x,y,35,jade,271);text(n,x,y+60,56,j===0?gold:ink)
   })
   text(dodges,540,736,36,jade)
   text('Printability for Printed Electronics Lab',540,823,44,ink,865)
   text(a.professor,540,888,46,jade);text(p.certificateDate,540,939,35,gold)
   return
 }
 text('✦    P P E L    ✦',800,104,42,gold)
 text(a.certificate,800,206,ko?86:80,ink,1310)
 c.strokeStyle=gold;c.lineWidth=2
 for(const y of [280,457,642]){c.beginPath();c.moveTo(154,y);c.lineTo(1446,y);c.stroke()}
 const words=ko?a.certify.replace('되살리고 ','되살리고|').split('|'):a.certify.replace('lands ','lands|').split('|')
 words.forEach((s,i)=>text(s,800,337+i*66,48,ink,1370,500))
 stats.forEach(([key,n],i)=>{
   const x=298+i*247
   text(key,x,510,ko?39:35,jade,224)
   text(n,x,581,61)
 })
 text(dodges,800,682,39,jade,650)
 c.save();c.translate(212,745)
 c.fillStyle=jade;c.beginPath()
 for(let j=0;j<48;j++){const r=j%2?88:98;c.lineTo(r*Math.cos(j*Math.PI/24),r*Math.sin(j*Math.PI/24))}
 c.fill();c.strokeStyle='#ffe19b';c.lineWidth=3;c.beginPath();c.arc(0,0,76,0,Math.PI*2);c.stroke()
 text(a.grade,0,-40,25,'#fff2c6');text(rank,0,17,90,'#ffdf99');c.restore()
 text('Printability for Printed Electronics Lab',800,744,46,ink,946)
 text(a.professor,800,807,52,jade)
 text(p.certificateDate,1242,807,39,gold,292)
 }
 draw()
 if(paper&&!paper.complete)paper.addEventListener('load',draw,{once:true})
 return ()=>{
   canvas.toBlob(blob=>{
     const link=document.createElement('a')
     link.download='PPEL.png';link.href=URL.createObjectURL(blob);link.click()
     setTimeout(()=>URL.revokeObjectURL(link.href),5000)
   },'image/png')
 }
}
