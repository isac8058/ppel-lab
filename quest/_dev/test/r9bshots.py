"""Eight frames from each of three fixed-step encounters, drawn in the game."""
import base64, io, json
from pathlib import Path
from PIL import Image
from r9plot import canvas,font,ink,slate,mint,orange,grid,card
from r8 import start
from playtest import Game

stage="""async name=>{
 const {beginMotion,contact,circles}=await import('./src/bodies.js')
 const {stepPlayer}=await import('./src/player.js')
 const g=__game.inspect(),p=g.p,i={king:0,wraith:3,decay:5}[name],dt=1/60
 if(i===5)await __game.final()
 else{
   Object.assign(p,{zone:i,duel:false,met:true,cleared:i,books:[0,1,2,3,4],defeated:[0,1,2,3,4],sword:i,x:0,z:-60})
   await g.enter(i,true)
 }
 const b=g.boss,cam=g.cam
 g.mode='review';g.time=0;g.input.reset();g.sound.clear();g.display.reset()
 Object.assign(b,{seen:true,angle:0,walk:0,contact:1,state:name==='wraith'?'landed':'idle',timer:10})
 const c=circles(b)[0]
 __game.teleport(c.x,c.z+c.r+circles(p)[0].r-1)
 p.stage=7
 g.hero.root.visible=b.actor.root.visible=true
 for(const q of g.locals)q.actor.root.visible=false
 g.life(p,0,0,false)
 const yaw=Math.PI+({king:.93,wraith:1.09,decay:1.05})[name]
 g.world.camera(cam,p,yaw,i===3?.55:.44,false,false,.2)
 let frame=0
 window.overlapFrame=n=>{
   while(frame<n){
     frame++;g.time=frame*dt
     beginMotion(g,dt);stepPlayer(g,dt)
   }
   b.actor.pose(b,g.time);g.hero.pose(p,g.time)
   g.life(p,g.time,0,false)
   if(p.duel)g.arena.update(g)
   else g.world.lightScene(p,cam,g.time,false,0)
   g.display.draw(0)
   const gap=contact(p,b).gap
   return {frame,time:g.time,x:p.x,z:p.z,gap,depth:Math.max(0,-gap),
     image:document.getElementById('view').toDataURL('image/png').split(',')[1]}
 }
}"""

def capture(browser):
    game=start(Game,browser)
    p=game.p
    p.set_viewport_size({'width':1152,'height':864})
    logs={}
    w,h=308,280
    im,d=canvas(8*(w+6)+46,131+3*(h+105),'몸이 1 m 겹친 용사가 빠져나오는 과정','입력 없이 초당 60프레임으로 진행했습니다. 각 칸 아래에 경과 시간과 남은 겹침 깊이를 표시했습니다.')
    for j,(kind,caption) in enumerate([('king','산화 마왕'),('wraith','잡음 망령    ·    착지 상태'),('decay','열화의 군주')]):
        p.evaluate(stage,kind)
        top=112+j*(h+105)
        d.text((28,top),caption,font=font(23,True),fill=mint)
        logs[kind]=[]
        for k,tick in enumerate([0,2,4,6,7,8,9,10]):
            s=p.evaluate('n=>overlapFrame(n)',tick)
            raw=Image.open(io.BytesIO(base64.b64decode(s.pop('image')))).convert('RGB')
            logs[kind].append(s)
            u,v=raw.size
            cw=(.51 if kind=='wraith' else .68)*u
            ch=cw*h/w
            left=u*.5-cw/2;upper=v*(.595 if kind=='wraith' else .54)-ch/2
            frame=raw.crop((left,upper,left+cw,upper+ch)).resize((w,h),Image.Resampling.LANCZOS)
            x=26+k*(w+6);y=top+40
            im.paste(frame,(x,y))
            d.rectangle((x,y+h,x+w-1,y+h+44),card)
            d.text((x+11,y+h+5),f"{s['time']:.3f}초",font=font(18),fill=slate)
            color=orange if s['depth']>.03 else mint
            d.text((x+w-11,y+h+5),f"{s['depth']:.3f} m",anchor='ra',font=font(18,True),fill=color)
            d.rectangle((x+11,y+h+34,x+w-11,y+h+38),grid)
            if s['depth']>0:d.rectangle((x+11,y+h+34,x+11+round((w-22)*s['depth']),y+h+38),color)
        depths=[q['depth'] for q in logs[kind]]
        print(kind,depths)
        assert abs(depths[0]-1)<1e-6 and depths[-1]==0 and all(a>b for a,b in zip(depths,depths[1:]))
    im.save('shots/r9b_unstick.png')
    Path('test/r9b_frames.json').write_text(json.dumps(logs,indent=2))
    game.finish()
    print('PASS')
