import {graph} from './r10.js'

// Opaque edge coordinates in the original joint system. Match alphaTest
// in the cutout shader including the atlas to image conversion.
export function skin(actor,atlas){
 const canvas=document.createElement('canvas'),image=actor.paper.material.map.image
 const [w,h]=atlas.size
 canvas.width=w;canvas.height=h
 const c=canvas.getContext('2d',{willReadFrequently:true})
 c.drawImage(image,0,0,w,h)
 return atlas.views.map(v=>Object.fromEntries(['body','h0','arm0','leg0'].map(k=>{
   const [x,y,W,H,cx,cy,u,z]=v.parts[k],pixels=c.getImageData(u,z,W,H).data,rows=[]
   for(let j=0;j<H;j++){
     let a=W,b=-1
     for(let i=0;i<W;i++)if(pixels[4*(j*W+i)+3]>=92){a=Math.min(a,i);b=i}
     if(b>=a)rows.push([cy-y-j-.5,a+x-cx,b+1+x-cx])
   }
   return [k,rows]
 })))
}

const navy='#10283c',slate='#1c4357',mint='#67e8d8',sand='#ffd39f'
const load=async name=>{
 const image=new Image()
 image.src='./test/r10b_frames/'+name+'.png'
 await image.decode()
 return image
}
const data={
 sheath_side:['01','등에 멘 칼집과 두 걸음','초속 5.6 m     ·     주황 점은 오른발     ·     청록 점은 왼발',
   [0,1,2,3,4].map(i=>['강화 '+i,'side'+i,2])],
 sheath_game:['02','마을과 첫째 땅에서 본 칼집','게임 카메라 확대     ·     초속 5.6 m',
   [['마을     ·     강화 0','town0',1],['마을     ·     강화 4','town4',1],
    ['첫째 땅     ·     강화 0','land0',1],['첫째 땅     ·     강화 4','land4',1]]],
 draw:['03','오른쪽 어깨 뒤에서 칼을 뽑고 넣을 때','강화 4     ·     넣기는 대기 1.5초가 끝난 시점부터 측정',
   [['뽑기     ·     옆모습','draw4',2],['뽑기     ·     게임 카메라','drawGame4',2],
    ['넣기     ·     옆모습','return4',2],['넣기     ·     게임 카메라','returnGame4',2]]],
 helper_run:['04','동료 3의 두 걸음','초속 7.6 m     ·     주황 점은 오른발     ·     청록 점은 왼발',
   [['10회차 초당 9.48걸음     ·     보완 후 초당 7.27걸음','helper0',2]]],
 phone:['05','휴대폰에서 본 칼집과 전투 자세','390 × 844     ·     기기 배율 3',
   [['첫째 땅     ·     나무 검을 넣고 달릴 때','landWood',1],['첫째 땅     ·     그래핀 검을 넣고 달릴 때','land',1],['보스전     ·     그래핀 검을 들고 달릴 때','boss',1]]]
}
export async function board(tag){
 if(tag==='gait_graph'){
   const read=async name=>(await fetch('./test/'+name+'.json')).json()
   return graph(await read('r10_before'),await read('r10b_after'))
 }
 const [id,title,note,rows]=data[tag]
 const pics=await Promise.all(rows.map(([,name])=>Promise.all(['before','after'].map(p=>load(p+name)))))
 const col=tag==='phone'?780:pics[0][0].width/rows[0][2],gutter=18
 const w=col*2+gutter
 const hs=rows.map((r,j)=>Math.round(pics[j][0].height*col*r[2]/pics[j][0].width))
 const canvas=document.createElement('canvas')
 canvas.width=w;canvas.height=108+rows.reduce((a,r,j)=>a+60+r[2]*hs[j]+16,0)
 const c=canvas.getContext('2d')
 c.imageSmoothingQuality='high'
 const block=(x,y,w,h,ink)=>{c.fillStyle=ink;c.fillRect(x,y,w,h)}
 const label=(s,x,y,size,color,align='left')=>{
   c.font='bold '+size+'px "Malgun Gothic"'
   c.textAlign=align;c.fillStyle=color;c.fillText(s,x,y)
 }
 block(0,0,w,canvas.height,navy)
 block(0,0,w,108,slate);block(0,0,9,108,mint)
 label('PPEL QUEST      /      10B      /      '+id,34,39,20,mint)
 label(title,34,84,34,'#fff8ef')
 label(note,w-28,78,22,'#bed6de','right')
 let y=108
 for(const [j,[caption,,n]] of rows.entries()){
   const h=hs[j]
   for(let i=0;i<2;i++){
     const x=i*(col+gutter),color=i?mint:sand
     const im=pics[j][i],sw=im.width/n
     block(x,y,col,60,i?'#153945':'#253749')
     block(x,y,6,60,color)
     label(i?'10회차 보완':'10회차',x+24,y+39,24,color)
     label(caption,x+col-22,y+39,22,'#f3f6f6','right')
     for(let k=0;k<n;k++)c.drawImage(im,k*sw,0,sw,im.height,x,y+60+k*h,col,h)
   }
   y+=60+n*h+16
 }
 return canvas.toDataURL()
}
