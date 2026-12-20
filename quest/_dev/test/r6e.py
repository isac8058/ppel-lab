from checks import ROOT,stage
import sys

def recovery(g):
    p=g.p
    p.evaluate('''()=>{
        const g=__game.inspect()
        __game.teleport(0,60)
        const effect=g.fx.rollDust
        window.dust=[]
        g.fx.rollDust=o=>{dust.push(o.z);effect(o)}
    }''')
    if g.phone:g.click('roll')
    else:g.k('Shift')
    g.wait('s.roll>0&&s.roll<.325')
    s=g.s()
    assert abs(s['immune']-s['roll']-.24)<.0001
    assert p.evaluate('!__game.inspect().hero.blade.visible')
    g.wait('s.roll<.16')
    if g.phone:g.click('hit')
    else:g.k('j')
    g.wait('!s.roll&&s.slash>0',1500)
    assert abs(g.s()['z']-55.05)<.0001
    assert p.evaluate('__game.inspect().hero.blade.visible')
    trail=p.evaluate('dust')
    assert len(trail)==4 and all(x>y for x,y in zip(trail,trail[1:]))
    g.wait('!s.immune&&!s.slash')
    print(g.tag,'4 dust positions, roll 4.95 m and sword on recovery OK')

def measure(g):
    result=g.p.evaluate('seq.measure(__game.inspect())')
    print('zone',g.s()['zone'],result)
    assert result['samples']==8800 and result['quads']>=7*8800
    assert result['normalDegrees']<1 and result['gapCm']<3
    assert result['left']==result['right']==10
    assert not result['reflections'] and not result['over']

def checks(Game,browser):
    for phone in (False,True):
        g=Game(browser,'phone' if phone else 'pc')
        p=g.p
        g.click('start');g.mode('intro');g.k('Enter');g.mode('play')
        p.evaluate("async()=>{window.seq=await import('./test/roll.js')}")
        if not phone and 'preview' not in sys.argv and 'flow' not in sys.argv:measure(g)
        stage(g,0)
        recovery(g)
        if 'flow' in sys.argv:
            g.finish()
            continue
        # Begin the capture in a fresh field, without the recovery test's attack.
        stage(g,0)
        def save(name):
            p.screenshot(path=str(ROOT/'shots'/('r6e_'+name+'.png')),scale='css')
            g.punctuation(p.locator('body').inner_text())
        p.evaluate('''()=>{
          const g=__game.inspect()
          __game.teleport(0,54)
          if(g.mobile)g.pitch=.73
          g.p.hints.fieldDodge=true
          document.getElementById('dodgeTip').hidden=true
          document.getElementById('roll')?.classList.remove('point')
        }''')
        p.wait_for_timeout(400)
        if not phone:p.keyboard.down('d')
        if phone:g.click('roll')
        else:g.k('Shift')
        g.wait('s.roll>0')
        if not phone:p.keyboard.up('d')
        p.evaluate('''()=>new Promise(resolve=>{
          const g=__game.inspect()
          function still(){
            if(g.p.roll>(g.mobile?.263:.29))return requestAnimationFrame(still)
            g.mode='review'
            resolve()
          }
          still()
        })''')
        assert 0<g.s()['roll']<.35
        save(g.tag+'_roll')
        if not phone:
            p.evaluate('''()=>{for(const id of ['notice','hud','veil','vfx'])document.getElementById(id).hidden=true}''')
            p.set_viewport_size(dict(width=2240,height=336))
            p.wait_for_timeout(95)
            p.evaluate('__game.inspect().display.reset()')
            for tag in ('right','left','back','front'):
                p.evaluate('tag=>seq.strip(__game.inspect(),tag)',tag)
                save('roll_'+tag)
            if 'preview' not in sys.argv:
                measure(g)
                for i in range(1,5):
                    stage(g,i)
                    measure(g)
        g.finish()
