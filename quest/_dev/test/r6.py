from checks import stage,shot
from pathlib import Path
import json,sys

def gallery(g):
    stage(g,3)
    stage(g,4)
    p=g.p
    for kind,w,h in ([('mobile',390,844)] if g.phone else [
            ('hero',1440,660),('faces',1500,310),('team',1610,390),
            ('mentors',1050,660),('weapons',1800,400)]):
        p.set_viewport_size(dict(width=w,height=h))
        p.wait_for_timeout(140)
        p.evaluate("""async kind=>{
           const g=__game.inspect()
           g.display.resize()
           ;(await import('./test/gallery.js')).gallery(g,kind)
        }""",kind)
        # Keep the archived portraits for the side by side r6c comparisons.
        if kind in ('hero','team','faces','mentors'):
            g.punctuation(p.locator('body').inner_text())
        else:
            shot(g,kind)

RIDGES=[(3.88,35,4.54),(-3.82,26,1.51),(2.8,-4,3.14)]

def stand_at_ridge(p,point):
    p.evaluate("""([x,z,a])=>{
       const g=__game.inspect()
       __game.teleport(x,z,a);g.manual=g.time
       g.pitch=.55;g.companion.wait=9
    }""",point)
    p.wait_for_timeout(315)

def close_view(p):
    # The low overhang on the village route leaves no space to raise
    # the lens. Check the real WebGL materials, not just the camera flag.
    p.evaluate("""()=>{
       const g=__game.inspect()
       __game.teleport(-7.61897,74.02559,58.4206)
       g.manual=g.time;g.pitch=-.05878
    }""")
    p.wait_for_timeout(600)
    probe=p.evaluate("""()=>{
       const g=__game.inspect(),hero=g.hero,parts=[]
       const head=hero.joint.Face.getWorldPosition(g.cam.position.clone())
       const lens=g.cam.getWorldPosition(g.cam.position.clone())
       hero.body.traverse(o=>{
         if(o.isMesh&&o.material.customProgramCacheKey().includes('cameraSilhouette'))parts.push(o.name)
       })
       return {distance:head.distanceTo(lens),mask:hero.mask.level.value,parts,
         shared:g.sage.joint.Hair.material.customProgramCacheKey().includes('cameraSilhouette')}
    }""")
    assert probe['distance']<2 and probe['mask']>.7 and not probe['shared'],probe
    parts={'hero'+joint for joint in ('','Face','Hair','ArmR','ArmL','LegR','LegL','Cape')}
    assert parts|{'sword0'}<=set(probe['parts']) and probe['parts'].count('Outline')==len(parts),probe
    print('close camera',probe['distance'],'m, hair, face and all outlines masked')
    p.evaluate("""()=>{__game.teleport(0,76);__game.inspect().manual=__game.inspect().time}""")
    p.wait_for_function('__game.inspect().hero.mask.level.value===0',timeout=2500)

def ridges(Game,browser):
    for phone,label in [(False,'pc_ridge1'),(True,'phone_ridge2')]:
        g=Game(browser,'phone' if phone else 'desktop')
        p=g.p
        g.click('start');g.mode('intro');g.k('Enter');g.mode('play')
        close_view(p)
        stage(g,1)
        for point in RIDGES[:1+int(phone)]:
            stand_at_ridge(p,point)
        metrics=p.evaluate("""async()=>{
          const T=await import('three'),g=__game.inspect(),cam=g.cam
          const box=new T.Box3(),v=new T.Vector3(),local=new T.Matrix4()
          local.copy(g.hero.root.matrixWorld).invert()
          for(const part of Object.values(g.hero.joint)){
            const pos=part.geometry.attributes.position
            for(let i=0;i<pos.count;i++){
              box.expandByPoint(v.fromBufferAttribute(pos,i).applyMatrix4(part.matrixWorld).applyMatrix4(local))
            }
          }
          let lo=1,hi=-1
          for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])
          for(const z of [box.min.z,box.max.z]){
            v.set(x,y,z).applyMatrix4(g.hero.root.matrixWorld).project(cam)
            lo=Math.min(v.y,lo);hi=Math.max(v.y,hi)
          }
          return {fraction:(hi-lo)/2,discard:g.hero.mask.level.value,altitude:cam.position.y-g.hero.root.position.y,
            x:g.p.x,z:g.p.z,yaw:g.yaw,pitch:g.pitch}
        }""")
        print(label,metrics)
        assert metrics['fraction']<=.35 and metrics['discard']==0
        assert all(abs(a-metrics[k])<.001 for k,a in zip(('x','z','yaw','pitch'),(*point,.55)))
        p.screenshot(path=str(Path(__file__).resolve().parents[1]/'shots'/f'r6b_{label}.png'),scale='css')
        g.punctuation(p.locator('body').inner_text())
        g.finish()

def checks(Game,browser):
    if 'r6b' in sys.argv:
        return ridges(Game,browser)
    for phone in (False,True):
        g=Game(browser,'phone' if phone else 'desktop')
        p=g.p
        prefix='phone_' if phone else 'pc_'
        g.click('start');g.mode('intro');g.k('Enter');g.mode('play')
        assert not any('/king.glb' in r or '/fellow5.glb' in r for r in g.requests)
        if phone:
            p.evaluate("""()=>{const g=__game.inspect();g.p.met=true;g.commit();g.ui.play()}""")
            shot(g,'guard_help')
        stage(g,1)
        p.evaluate('()=>__game.inspect().ui.book(1)')
        g.check_book(1)
        g.visible('.filmNote','메모리 땅 연구 영상')
        shot(g,prefix+'memory')
        g.click('poster');g.mode('video')
        g.visible('.filmNote','메모리 땅 연구 영상')
        g.visible('.filmLink','10.1007/s42114-026-02184-w')
        p.wait_for_function('film.currentTime>0')
        shot(g,prefix+'film')
        g.click('close');g.mode('book');g.click('close');g.mode('play')
        for j,point in enumerate(RIDGES):
            stand_at_ridge(p,point)
            shot(g,prefix+'ridge'+str(j+1))
        stage(g,1)
        p.evaluate("""()=>{
          const g=__game.inspect(),e=g.foes[0]
          g.p.x=e.x;g.p.z=e.z+2.28;g.p.special=1;g.companion.wait=12
          e.timer=5;e.hp=e.max=500
        }""")
        g.k('2');g.mode('skill');g.mode('play')
        p.wait_for_function("document.querySelectorAll('#beats span').length===4")
        shot(g,prefix+'cuo')
        p.wait_for_function("document.querySelectorAll('#beats span').length===8")
        shot(g,prefix+'hits')
        rects=p.locator('#beats span,#beats b').evaluate_all('a=>a.map(el=>el.getBoundingClientRect().toJSON())')
        assert len(rects)==9
        for i,a in enumerate(rects):
            for b in rects[:i]:
                assert a['right']<=b['left'] or a['left']>=b['right'] or a['top']>=b['bottom'] or a['bottom']<=b['top'],(a,b)
        print(prefix,'8 impacts and total bounds OK')
        p.wait_for_timeout(1020)
        stage(g,0)
        p.evaluate("""()=>{
          const g=__game.inspect(),e=g.foes[0]
          g.p.x=e.x;g.p.z=e.z+1.42;g.p.hp=60;g.companion.wait=12;e.timer=.49
        }""")
        g.wait("s.foes[0].state==='ready'&&s.foes[0].timer<.38")
        shot(g,prefix+'warn')
        g.wait('s.foes[0].timer<.14')
        if phone:
            rect=p.locator('#guard').bounding_box()
            p.touchscreen.tap(rect['x']+20,rect['y']+20)
        else:p.mouse.click(629,400,button='right')
        g.wait('s.parries>0',2200)
        shot(g,prefix+'parry')
        assert g.s()['hp']==73.44,g.s()
        g.k('j');g.wait("s.foes[0].hp<26")
        assert g.s()['foes'][0]['hp']==0
        assert p.evaluate("JSON.parse(localStorage.getItem('ppel.quest.v3')).maxParries===1")
        print(prefix,'guard 60 to 73.44 HP and counter, saved parry OK')
        stage(g,1)
        info=p.evaluate("""async()=>{
          const g=__game.inspect(),s=g.sound,e=g.foes[0]
          s.clear()
          e.timer=20
          s.play('boss',.2,1,e,true)
          const first=__game.panners()[0]
          e.x+=1.125
          await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
          const second=__game.panners().find(p=>p.id==='boss')
          s.clear()
          for(let i=34;i>0;i--)s.play('boss',.001,1,{x:i,z:g.cam.position.z})
          const voices=__game.panners()
          s.clear()
          const cam=g.cam,l=s.ctx.listener,old=cam.quaternion.clone()
          const front=cam.position.clone().set(0,0,-1).applyQuaternion(old)
          const behind=cam.position.clone().addScaledVector(front,-7)
          s.play('warn',.01,1,behind)
          const source=__game.panners()[0]
          function projection(){
            s.listen(cam,g.p,g.time,false)
            return (source.x-l.positionX.value)*l.forwardX.value+
              (source.y-l.positionY.value)*l.forwardY.value+
              (source.z-l.positionZ.value)*l.forwardZ.value
          }
          const rear=projection()
          cam.rotateY(Math.PI)
          const ahead=projection()
          cam.quaternion.copy(old)
          s.listen(cam,g.p,g.time,false)
          s.clear()
          return {first,second,rear,ahead,actual:e.x,count:voices.length,far:Math.max(...voices.map(p=>p.x)),ear:l.positionX.value,cam:g.cam.position.x}
        }""")
        print(prefix,'HRTF',info)
        assert info['first']['model']=='HRTF' and info['first']['distance']=='inverse'
        assert abs(info['second']['x']-info['actual'])<.001 and abs(info['second']['x']-info['first']['x'])>.2
        assert info['count']==24 and info['far']==24 and abs(info['ear']-info['cam'])<.001
        assert abs(info['rear']+7)<.001 and abs(info['ahead']-7)<.001
        gallery(g)
        g.finish()
