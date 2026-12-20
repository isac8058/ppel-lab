"""Motion captures use the shipped meshes, WebGL renderer and combat handlers."""
from checks import stage,ROOT
import sys

def save(g,label):
    g.p.screenshot(path=str(ROOT/'shots'/('r6d_'+label+'.png')),scale='css')
    g.punctuation(g.p.locator('body').inner_text())

def dodge(g):
    p=g.p
    stage(g,0)
    g.visible('#dodgeTip','붉게 빛날 때 구르면 완벽 회피, HP가 조금 찹니다.')
    if g.phone:
        g.visible('#roll.point')
        p.screenshot(path=str(ROOT/'.work/r6d_tip.png'),scale='css')
    p.evaluate("""()=>{
      const g=__game.inspect(),e=g.foes[0]
      g.p.x=e.x;g.p.z=e.z+1.42;g.p.hp=60;g.companion.wait=15;e.timer=.74
      g.p.hints.fieldDodge=true
      document.getElementById('dodgeTip').hidden=true
      document.getElementById('roll')?.classList.remove('point')
    }""")
    g.wait("s.foes[0].state==='ready'&&s.foes[0].timer<.46")
    if not g.phone:
        g.k('f');p.mouse.click(615,385,button='right')
        assert g.s()['hp']==60 and not g.s()['slash'] and not g.s()['roll']
    g.wait("s.foes[0].timer<.155")
    if g.phone:g.click('roll')
    else:g.k('Shift')
    g.wait('s.perfectDodges===1&&s.slow>0',2000)
    g.visible('.float.heal','+5.6 HP')
    assert g.s()['hp']==65.6
    p.wait_for_timeout(155)
    save(g,('phone' if g.phone else 'pc')+'_dodge')
    g.wait('!s.roll')
    assert p.evaluate("JSON.parse(localStorage.getItem('ppel.quest.v3')).maxPerfectDodges===1")
    p.reload();g.click('resume');g.mode('play')
    assert g.s()['perfectDodges']==1
    # A normal pagehide saves again, so simulate a previous version on the next document.
    p.add_init_script("""{
       const key='ppel.quest.v3',old=JSON.parse(localStorage.getItem(key))
       if(old){delete old.perfectDodges;delete old.maxPerfectDodges
       old.parries=8;old.maxParries=8;localStorage.setItem(key,JSON.stringify(old))}
    }""")
    p.reload();g.click('resume');g.mode('play')
    assert g.s()['perfectDodges']==g.s()['maxPerfectDodges']==0
    print(g.tag,'dodge 60 to 65.6 of 112, save, resume and previous save OK')
    if g.phone:
        stage(g,4)
        p.evaluate('__game.teleport(0,56)')
        g.wait('Math.hypot(s.x-s.companion.x,s.z-s.companion.z)<3')
        p.wait_for_timeout(290)
        boxes=p.locator('#actions button:visible,#stick,#generator,#limit').evaluate_all('els=>els.map(e=>e.getBoundingClientRect().toJSON())')
        assert len(boxes)==11
        for j,a in enumerate(boxes):
            assert a['left']>=0 and a['top']>=0 and a['right']<=390 and a['bottom']<=844
            for b in boxes[:j]:
                assert a['left']>=b['right'] or a['right']<=b['left'] or a['bottom']<=b['top'] or a['top']>=b['bottom'],(a,b)
        save(g,'phone_buttons')
        print('11 controls and meters fit without overlap')

def checks(Game,browser):
    for phone in (False,True):
        g=Game(browser,'phone' if phone else 'pc')
        p=g.p
        g.click('start');g.mode('intro');g.k('Enter');g.mode('play')
        if 'boards' not in sys.argv:dodge(g)
        if not phone:
            stage(g,0)
            stage(g,2)
            stage(g,4)
            from r7 import test_poses
            test_poses(p)
            p.evaluate("""async()=>{
              const g=__game.inspect()
              g.mode='review';window.motion=await import('./test/motion.js')
              for(const id of ['notice','hud','veil','vfx'])document.getElementById(id).hidden=true
            }""")
            def size(w,h):
                p.set_viewport_size(dict(width=w,height=h))
                p.wait_for_timeout(85)
                p.evaluate('__game.inspect().display.reset()')
            if 'metrics' not in sys.argv:
                size(2560,328)
                for tag in ['side','back','front','fellow','sage','roll','smith']:
                    p.evaluate('tag=>motion.strip(__game.inspect(),tag)',tag)
                    if tag in ('roll','smith'):
                        p.screenshot(path=str(ROOT/'.work'/('r6d_'+tag+'.png')))
                    else:save(g,'run_'+tag)
                stage(g,1)
                p.evaluate('''()=>{
                   __game.inspect().mode='review'
                   for(const id of ['notice','hud','veil','vfx'])document.getElementById(id).hidden=true
                }''')
                for tag in ['top','cam']:
                    size(700,646)
                    p.evaluate('tag=>motion.combos(__game.inspect(),tag)',tag)
                    p.set_viewport_size(dict(width=2100,height=646))
                    p.locator('#lineup').screenshot(path=str(ROOT/'shots'/('r6d_combo_'+tag+'.png')))
            if 'preview' not in sys.argv:
                stats=p.evaluate('()=>motion.measure(__game.inspect())')
                print(stats)
                assert max(stats['angles'])<15 and not stats['hits']
                for row in stats['stats']:
                    assert row['mean']<2 and row['angle']<10 and row['count']>=10,row
        g.finish()
        if 'boards' in sys.argv:break

