from io import BytesIO
from PIL import Image,ImageDraw
from r8views import font
from checks import stage
from r8 import start
from pathlib import Path
import sys

def snap(g,delay=0):
    if delay:g.p.wait_for_timeout(delay)
    g.punctuation(g.p.locator('body').inner_text())
    return Image.open(BytesIO(g.p.screenshot(scale='css'))).convert('RGB')
def sheet(name,images,cols,width,labels=None):
    h=int(width*images[0].height/images[0].width)
    gutter=6
    step=h+(40 if labels else 0)+gutter
    page=Image.new('RGB',((width+gutter)*cols+gutter,step*(len(images)//cols)+gutter),'#0c192b')
    d=ImageDraw.Draw(page)
    for j,image in enumerate(images):
        x=gutter+(j%cols)*(width+gutter)
        y=gutter+(j//cols)*step
        page.paste(image.resize((width,h),Image.Resampling.LANCZOS),(x,y))
        if labels:d.text((x+14,y+h+19),str(j+1).zfill(2)+'   ·   '+labels[j],font=font(19),fill='#ffe6b7',anchor='lm')
    page.save(('shots/r8b_' if 'plates8b' in sys.argv else 'test/r8_')+name+'.png')
    print(name)
def arena(g,i):
    p=g.p
    stage(g,i)
    p.evaluate("""()=>{
      const g=__game.inspect()
      g.p.defeated=[0,1,2,3,4];g.p.unsealed=Array(5).fill(true)
      g.enter(g.p.zone,true)
      __game.teleport(0,-56.5)
    }""")
    g.mode('dialog');g.k('e');g.mode('play')
def capture(Game,b):
    args=sys.argv
    if 'onlyphone' not in args:
        g=start(Game,b);p=g.p
        p.evaluate("async()=>window.studio8=await import('./test/r8stage.js')")
        intros=[]
        for i,key in enumerate(['king_power','golem_guard','mist_trick','wraith_ranged','tyrant_speed']):
            if 'onlyfinal' in args:break
            arena(g,i)
            intros.append(snap(g,620))
            pics=[]
            for j in range(12):
                p.evaluate('([i,k])=>studio8.scene(__game.inspect(),i,k)',[i,j])
                pics.append(snap(g,55))
            sheet(key,pics,4,620)
        p.evaluate("""async()=>{
          const g=__game.inspect()
          await g.actor.prepare({cleared:5,sword:4},g.books)
          Object.assign(g.p,{zone:-1,duel:false,cleared:5,books:[0,1,2,3,4],level:11,met:true,hints:{hello:true,dodge:true},unsealed:Array(5).fill(true),sword:4})
          g.enter(-1)
          const {introduction}=await import('./src/seals.js')
          introduction(g)
        }""")
        g.k('e');gate=[snap(g,340)]
        g.k('e');g.k('e');gate.append(snap(g,500))
        sheet('final_gate',gate,1,1140)
        p.evaluate('__game.final()')
        intros.append(snap(g,670))
        if len(intros)==6:sheet('intro_cards',intros,2,940)
        g.k('2');snap(g,380).save('test/r8_final_wrong.png')
        for i in range(5):
            shots=[]
            for j in range(4):
                p.evaluate('([i,k])=>studio8.scene(__game.inspect(),i,k)',[i,j])
                shots.append(snap(g,165))
            sheet('final_seal'+str(i+1),shots,2,930,[g.ko['seals'][i]+' 인장',g.ko['spellsList'][i],'인장 파괴','비틀거리는 군주'])
        p.evaluate("studio8.scene(__game.inspect(),5,0)")
        snap(g,300).save('test/r8_final_core.png')
        shots=[]
        for j in range(6):
            p.evaluate('k=>studio8.kill(__game.inspect(),k)',j)
            shots.append(snap(g,60))
        sheet('final_kill',shots,3,800)
        p.evaluate("()=>{const g=__game.inspect();g.mode='play';g.slow=.01}")
        g.mode('dialog')
        for _ in range(4):g.k('e')
        g.mode('ending')
        snap(g,800)
        g.finish()
    g=start(Game,b,True)
    arena(g,1)
    snap(g,760).save('test/r8_phone_boss.png')
    g.p.evaluate('__game.final()')
    g.p.wait_for_function("document.getElementById('spell0').classList.contains('lit')")
    snap(g,355).save('test/r8_phone_final.png')
    g.finish()
