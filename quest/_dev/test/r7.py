from pathlib import Path
import sys
from checks import stage,ROOT
from r6 import close_view

shots=ROOT/'shots'
tmp=ROOT/'.work/r7'
def compare(b):
    p=b.new_page(viewport=dict(width=2560,height=782))
    page=tmp/'comparison.html'
    page.write_text('<!doctype html><meta charset=utf-8><style>body{margin:0;display:flex;background:#173947;color:#ffefcd}header{font:700 23px/62px Malgun Gothic;padding-left:34px}img{display:block}section+section{background:#11535d}</style>'+
        ''.join(f'<section><header>{title}</header><img width="1280" height="720" src="{(shots/(tag+"_pc_village.png")).as_uri()}"></section>' for tag,title in [('r6c','6c 입체 모델'),('r7','7회차 손그림 카툰')]),encoding='utf8')
    p.goto(page.as_uri())
    p.evaluate('Promise.all(Array.from(document.images,i=>i.decode()))')
    p.screenshot(path=str(shots/'r7_compare.png'));p.close()

def capture(Game,b):
    for phone in (False,True):
        g=Game(b,'phone' if phone else 'desktop')
        p=g.p
        label='phone_' if phone else 'pc_'
        def save(name,review=False):
            p.screenshot(path=str((tmp if review else shots)/('r7_'+name+'.png')),scale='css')
            g.punctuation(p.locator('body').inner_text())
        g.click('start');g.mode('intro')
        if not phone:
            g.wait('s.sceneProgress>.13');save('intro')
        g.k('Enter');g.mode('play')
        p.wait_for_timeout(662)
        save(label+'village')
        g.walk('s.z<71.9');g.k('e');g.mode('dialog');g.k('e')
        p.wait_for_function('document.querySelector(".cameo img")?.naturalWidth>0')
        save('phone_dialog' if phone else 'dialog',phone)
        for _ in range(6):g.k('e')
        g.mode('play')
        if 'preview' not in sys.argv: close_view(p)
        stage(g,2)
        p.evaluate("""()=>{const g=__game.inspect(),e=g.foes[0]
           __game.teleport(e.x,e.z+(g.mobile?1.9:2.54),Math.PI);g.manual=g.time
           g.yaw=Math.PI+(g.mobile?2.645:2.54);g.pitch=g.mobile?.085:.295
           g.companion.wait=4;e.timer=.7;g.display.reset()}""")
        g.wait("s.foes[0].state==='ready'&&s.foes[0].timer<.39")
        g.wait('s.foes[0].timer<.11');g.k('Shift');g.wait('s.roll>0')
        save(label+'battle')
        if not phone:
            g.wait('!s.roll&&!s.freeze');p.wait_for_timeout(260)
            g.k('3');g.mode('skill');g.wait('s.sceneProgress>.48');save('special');g.mode('play')
            stage(g,4)
            test_poses(p)
            for tag,w,h in [('cast',2420,436),('side',2420,436),('back',2420,436),('sage',2080,462),('motion',2160,890)]:
                p.set_viewport_size(dict(width=w,height=h))
                p.wait_for_timeout(110)
                p.evaluate("""async tag=>{
                   const g=__game.inspect()
                   g.display.reset()
                   ;(await import('./test/cast.js')).board(g,tag)
                }""",tag)
                save(tag,tag in ['side','back'])
        assert not any(r.split('/')[-1] in [k+'.glb' for k in ['sage','smith','hero','helper']+['fellow'+str(i) for i in range(7)]] for r in g.requests)
        g.finish()
    compare(b)

def test_poses(p):
    p.evaluate("""async()=>{
       const T=await import('three'),g=__game.inspect()
       const {people}=await import('./src/cutout.js')
       const cam=new T.PerspectiveCamera()
       for(const name of people){
         const a=g.actor(name)
         const image=a.paper.material.map.image
         const c=document.createElement('canvas').getContext('2d')
         c.canvas.width=image.width;c.canvas.height=image.height
         c.drawImage(image,0,0)
         const pixels=c.getImageData(0,0,image.width,image.height).data
         let clear=0,solid=0
         for(let j=3;j<pixels.length;j+=4){
           if(!pixels[j])clear++
           if(pixels[j]===255)solid++
         }
         if(Math.min(clear,solid)<pixels.length/80)throw Error(name+' missing alpha')
         const pose=(o={},t=.5)=>{
           a.pose({x:0,z:0,angle:0,sword:0,...o},t)
           a.root.billboard(cam)
           const p=a.paper.geometry.attributes.position
           if(!p.array.every(Number.isFinite))throw Error(name)
           return [a.view,a.expression,p.getX(0),p.getY(0),p.getZ(0),p.getY(112),p.getZ(112)]
         }
         const expressions=[pose(),pose({smile:true}),pose({cast:.3}),pose({flash:.08}),pose({surprise:true}),pose({},3.91),pose({},4.07),pose({},7.76),pose({},7.96)]
         if(expressions.map(x=>x[1]).join()!=='0,1,2,3,4,5,0,5,0')throw Error(name+' expressions')
         for(const [angle,view] of [[0,0],[1.57,1],[-1.57,1],[Math.PI,2]]){
           const left=pose({angle,previewStep:1.4}),right=pose({angle,previewStep:4.5})
           if(left[0]!==view||left.slice(2).join()===right.slice(2).join())throw Error(name+' step')
         }
         const geometry=a.paper.geometry
         const faces=new Set()
         for(let expression=0;expression<6;expression++){
           pose({expression,previewStep:0})
           const uv=geometry.attributes.uv,j=geometry.index.getX(geometry.drawRange.count-6)
           faces.add([uv.getX(j),uv.getY(j)].join())
         }
         if(faces.size!==6)throw Error(name+' repeated face')
         if(name==='hero'){
           const shapes=new Set()
           for(const o of [{},{previewStep:1,pace:.47},{previewStep:1,pace:1},{slash:.2,winding:true},
             ...[1,2,3].map(combo=>({slash:.075,combo})),{roll:.22},{roll:.035},
             {flash:.08},{cast:.4},{cast:.4,shout:true}]){
             pose(o)
             const {start,count}=geometry.drawRange,xyz=geometry.attributes.position
             const used=new Set(geometry.index.array.subarray(start,start+count))
             shapes.add(Array.from(used,i=>[xyz.getX(i),xyz.getY(i),xyz.getZ(i)]).join())
           }
           if(shapes.size!==12)throw Error('Repeated action')
         }
         for(let i=0;i<100;i++){
           cam.rotation.set(.9*Math.sin(i),i*.3,.01,'YXZ')
           pose({previewStep:i*.3,slash:.002*i,combo:1+i%3})
           const q=a.root.quaternion.clone().multiply(a.body.quaternion)
           if(q.angleTo(cam.quaternion)>1e-5)throw Error('oblique billboard')
         }
         cam.rotation.set(0,0,0)
       }
    }""")
    print('11 alpha sheets, 4 directions, 5 expressions, 2 blinks, 12 actions, 1100 billboard orientations OK')
