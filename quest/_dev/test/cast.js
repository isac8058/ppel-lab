import * as T from 'three'
import {people} from '../src/cutout.js'

export function board(g,kind){
 const cast=['용사','임수만 교수','대장장이','안내 헬퍼','에너지','마을 안내','바이오센서','AI','벚꽃','메모리','잉크 보급']
 const names=kind==='sage'?Array(8).fill('sage'):kind==='motion'?Array(12).fill('hero'):people
 const side=Math.PI/2,back=Math.PI
 const labels=kind==='sage'?['정면','옆모습','뒷모습','기쁨','기합','아픔','놀람','눈 감음']:kind==='motion'?
    ['대기','걷기','달리기','검 당기기','첫 베기','둘째 베기','셋째 베기','구르기','착지','피격','시전','필살기']:cast
 const poses=kind==='motion'?[
   {},{previewStep:1.35,pace:.48,angle:side},{previewStep:-1.46,pace:1,angle:side},
   {slash:.161,winding:true,combo:1},{slash:.076,combo:1,angle:side},
   {slash:.083,combo:2},{slash:.065,combo:3,angle:side},{roll:.25,angle:side},
   {roll:.03,angle:side},{flash:.08},{cast:.42},{cast:.46,shout:true,sword:0}]:
   kind==='sage'?[{},{angle:side},{angle:back},...[1,2,3,4,5].map(expression=>({expression}))]:[]
 const rows=kind==='motion'?2:1,cols=names.length/rows
 const w=innerWidth,h=innerHeight,span=rows*(kind==='motion'?3.93:3.68),width=span*w/h
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-width/2,width/2,span/2,-span/2,.01,100)
 cam.position.set(0,2.8,28);cam.lookAt(0,0,0)
 const sun=new T.DirectionalLight(0xffefcf,1.5);sun.position.set(3,4,6)
 scene.add(sun,new T.HemisphereLight(0xfff6e6,0xabc9f0,1.8))
 const paper=document.createElement('canvas');paper.width=w;paper.height=h
 const c=paper.getContext('2d')
 const veil=document.getElementById('veil')
 veil.className='';veil.hidden=false;veil.style='position:fixed;inset:0;display:block;pointer-events:none;background:transparent'
 veil.innerHTML=''
 for(const id of ['hud','vfx','notice'])document.getElementById(id).hidden=true
 names.forEach((name,i)=>{
   const o=poses[i]||{},col=i%cols,row=Math.floor(i/cols),cw=w/cols,ch=h/rows
   const x=((col+.5)/cols-.5)*width,z=0
   const a=g.actor(name)
   scene.add(a.root)
   a.pose({x,z,blinkOffset:0,angle:kind==='side'?side:kind==='back'?back:0,sword:0,unarmed:kind!=='motion',...o},.86)
   a.root.position.y=(.5-(row+.76)/rows)*span/.995
   const shade=c.createLinearGradient(0,row*ch,0,(row+1)*ch)
   shade.addColorStop(0,i%2?'#c7e3e9':'#d8eced')
   shade.addColorStop(.65,'#fff3d7');shade.addColorStop(.96,'#c1d9df')
   c.fillStyle=shade;c.fillRect(col*cw,row*ch,cw+1,ch)
   const item=document.createElement('div')
   item.style='position:absolute;box-sizing:border-box;left:'+col*cw+'px;top:'+(row+.844)*ch+'px;width:'+cw+'px;height:'+ch*.156+'px;background:'+(i%2?'#113644':'#193e4d')+';color:#fff4d9;display:flex;align-items:center;justify-content:center;gap:.85em;font:700 20px Malgun Gothic,sans-serif'
   item.innerHTML='<span style="color:#7ee6d6;font:600 16px Consolas">'+String(i+1).padStart(2,'0')+'</span>'+labels[i]
   veil.append(item)
 })
 scene.background=new T.CanvasTexture(paper);scene.background.colorSpace=T.SRGBColorSpace
 g.mode='review';g.display.draw(.016,scene,cam)
}
