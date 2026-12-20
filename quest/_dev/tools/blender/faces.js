// Six cells. The spare cell and the gutters have the same skin colour.
// A cyan pigment in the iris marks the part tinted per actor by the shader.
()=>{
 const canvas=document.createElement('canvas'),c=canvas.getContext('2d')
 canvas.width=canvas.height=512
 const skin='#ffe4d2',ink='#3b1c27',lip='#a74f50'
 c.fillStyle=skin;c.fillRect(0,0,512,512)
 c.lineCap='round';c.lineJoin='round'
 function oval(x,y,w,h,color,r=0){
   c.beginPath();c.ellipse(x,y,w,h,r,0,Math.PI*2);c.fillStyle=color;c.fill()
 }
 function draw(d,fill,line,width){
   const p=new Path2D(d)
   if(fill){c.fillStyle=fill;c.fill(p)}
   if(line){c.strokeStyle=line;c.lineWidth=width;c.stroke(p)}
   return p
 }
 function wash(x,y,w,h,color){
   const g=c.createRadialGradient(x,y,0,x,y,w)
   g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00')
   c.save();c.translate(0,y*(1-h/w));c.scale(1,h/w);oval(x,y,w,w,g);c.restore()
 }
 for(let i=0;i<5;i++){
   const smile=i===1,shout=i===2,pain=i===3,blink=i===4
   c.save();c.translate(128+i%2*256,(Math.floor(i/2)+.5)*512/3)
   for(const s of [-1,1]){
     c.save();c.scale(s,1)
     wash(67,29,38,18,smile?'#ff726dbb':'#ff8678ac')
     for(let j=-1;j<=1;j++)draw('M'+(68+5*j)+' 26l-2 5',null,'#ea81768a',1.15)
     c.translate(46,2)
     const brow=shout?'M-24 -30Q8 -38 21 -49Q9 -35 -24 -30':
       pain?'M-25 -44Q-11 -34 20 -33Q-13 -28 -25 -44':'M-22 -37Q-3 -54 21 -39Q-1 -50 -22 -37'
     draw(brow,'#895047','#895047',1.2)
     if(blink||pain){
       draw(pain?'M22 -13L-18 1L23 7':'M-22 -1 Q0 16 24 -4L27 -9',null,ink,4)
       if(pain)oval(19,11,3,2,'#fffefa')
     }else if(smile){
       draw('M-23 5Q-9 -25 18 -13L27 -15L24 -10L30 -11L24 -5L25 4Q0 -17 -23 5',ink,ink,1)
     }else{
       const shape='M-24 10C-29 -11 -17 -24 0 -25C18 -25 28 -10 24 7C21 21 12 25 -1 25Q-18 25 -24 10'
       wash(0,-14,38,25,'#df786d95')
       c.save();c.clip(draw(shape,'#fffaf6','#d68070',1.3))
       oval(-1,-3,20.8,29,'#441f30')
       const iris=c.createLinearGradient(0,-18,0,25)
       for(const [t,col] of [[0,'#241628'],[.28,'#1e5058'],[.6,'#229aa3'],[.88,'#65dedb'],[1,'#cefff6']])iris.addColorStop(t,col)
       oval(-1,-2,18.6,26,iris)
       oval(-2,-4,10.6,16,'#351e32')
       oval(-2,2,6,9,'#49415a')
       draw('M-16 9Q-2 24 14 9Q8 25 -2 23Q-11 21 -16 9','#70fffb')
       oval(-2,20,6.7,2.1,'#fcffe7')
       for(let k of [-1,1])oval(-2+13*k,8,1.4,2.8,'#ffecb9',k*.4)
       oval(-3-6*s,-12,5.6,6.2,'white')
       oval(1+8*s,-7,2.1,2.2,'#fffde4')
       oval(1+9*s,11,2.6,2.5,'white')
       c.restore()
       draw('M-25 5C-29 -22 -9 -34 14 -27Q22 -24 29 -29L26 -23L33 -24L26 -16Q29 -7 23 5Q20 -20 0 -21Q-21 -21 -25 5',ink,ink,1)
       draw('M-15 -30Q4 -39 20 -30',null,'#cd8273',1.2)
       if(shout){
         draw('M-29 -12L26 -30L30 -41L-29 -32Z',skin)
         draw('M-26 -12L23 -27',null,ink,3)
       }
     }
     c.restore()
   }
   oval(0,18,1.45,1.8,'#da8067');oval(-.7,16.5,1.7,1.5,'#fffdf6')
   wash(0,41,16,6,'#f7998588')
   if(smile||shout){
     const p=draw(shout?'M-13 41Q-13 26 0 26Q13 26 13 41Q12 48 0 47Q-13 48 -13 41':'M-18 31Q0 33 18 31Q15 50 0 50Q-15 50 -18 31','#983949',lip,2)
     c.save();c.clip(p);oval(2,50,16,13,'#ff9686');oval(0,shout?26:30,14,4,'white');c.restore()
   }else if(pain)draw('M-16 43Q-10 34 0 37Q10 34 16 43Q0 40 -16 43','white',lip,2)
   else draw('M-13 36Q-5 43 0 39Q5 43 13 36',null,'#93443d',1.9)
   c.restore()
 }
 return canvas.toDataURL('image/webp',1)
}
