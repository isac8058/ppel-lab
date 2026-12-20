import sys, time, json
from pathlib import Path
from r8bot import duel
from r8log import record
from checks import stage

def start(Game,b,phone=False,trace=False):
    g=Game(b,'phone' if phone else 'pc')
    if trace:g.p.evaluate(Path('test/r8trace.js').read_text())
    g.click('start');g.mode('intro');g.k('Enter');g.mode('play')
    return g

def run(Game,browser):
    args=sys.argv[1:]
    if 'oldcombat' in args:
        g=start(Game,browser)
        from playtest import formulas
        formulas(g)
        g.finish()
    if 'probe' in args:
        g=start(Game,browser,trace=True)
        g.p.evaluate('__game.final()')
        g.p.wait_for_timeout(430)
        duel(g);g.mode('dialog')
        for _ in range(4):g.k('e')
        g.mode('ending');g.click('continue');g.mode('farewell')
        record(g,'probe')
        g.finish()
    if 'seed' in args:
        seed=int(args[args.index('seed')+1])
        phone='phone8' in args
        g=Game(browser,'phone' if phone else 'pc')
        pilot='pilot' in args
        data=json.loads(Path('test/r8_gate_save.json' if pilot else 'test/r8b_botA5_gate.json').read_text(encoding='utf8'))
        assert data['zone']==-1 and not data['finished'] and data['cleared']==5
        assert not data.get('order')
        if pilot:assert all(data['unsealed'])
        else:assert not any(data['unsealed']) and not data['watched']
        # Only the deck is seeded. All stats and previous film coverage come from the journey.
        order=g.p.evaluate("""async ([state,seed])=>{
           const {drawOrder}=await import('./src/seals.js')
           let n=seed
           state.order=seed===0?[0,1,2,3,4]:drawOrder(()=>((n=(Math.imul(1664525,n)+1013904223)>>>0)/4294967296))
           localStorage.setItem('ppel.quest.v3',JSON.stringify(state))
           return state.order
        }""",[data,seed])
        g.p.reload();g.click('resume');g.mode('dialog')
        if phone:g.ctx.new_cdp_session(g.p).send('Emulation.setCPUThrottlingRate',{'rate':4})
        g.p.evaluate("""()=>{
          let last=0
          window.readiness={max:0,maxWaves:0,maxMinions:0,start:0,frames:0,fps:0}
          function read(t){
            let s=__game.state(),i=s.seal
            readiness.maxMinions=Math.max(readiness.maxMinions,s.minions)
            if(s.duel){
              readiness.maxWaves=Math.max(readiness.maxWaves,s.waves)
              if(!readiness.start)readiness.start=t
              else readiness.fps=1000*++readiness.frames/(t-readiness.start)
            }
            if(i>=0){
              const blocked=s.mp<[8,12,10,14,0][i]||s.cd[i]>0
              if(blocked){
                if(!last)last=t
                readiness.max=Math.max(readiness.max,(t-last)/1000)
              }else last=0
            }else last=0
            if(!s.duel||s.bossHP)requestAnimationFrame(read)
          }
          requestAnimationFrame(read)
        }""")
        from r8bot import home
        t,events=home(g)
        ready=g.p.evaluate('readiness')
        print('seed',seed,order,t,ready)
        result=dict(seed=seed,order=order,seconds=round(t,2),events=events,deaths=g.s()['deaths'],ready=ready)
        Path('test/r8b_seed'+str(seed)+'.json').write_text(json.dumps(result,indent=2))
        if phone:assert ready['fps']>=45
        assert (40<=t<=60 if pilot else t<=75) and not g.s()['deaths'] and ready['max']<5 and ready['maxMinions']<=8 and ready['maxWaves']==5
        g.finish()
    if 'logic' in args:
        g=start(Game,browser)
        print(g.p.evaluate("async()=> (await import('./test/r8check.js')).verify(__game.inspect())"))
        g.finish()
    if 'edge8b' in args:
        # Isolated coverage of a late dismissal and a boss reward at the level cap.
        from r8shots import arena
        g=start(Game,browser,trace=True)
        p=g.p
        arena(g,0)
        g.wait("s.playing==='boss'")
        p.evaluate("""async()=>{
            const g=__game.inspect()
            g.p.level=12
            const {damage}=await import('./src/combat.js')
            damage(g,g.boss,g.boss.max*10,0,'sword')
        }""")
        g.mode('dialog')
        p.wait_for_timeout(6400)
        g.k('e');g.mode('play')
        p.wait_for_timeout(550)
        sounds=p.evaluate("""()=>{const e=runTrace.events
            return e.slice(e.findIndex(x=>x.id==='heavy'&&!x.spatial)).map(x=>x.id)}""")
        print('Maximum level, delayed dismissal',sounds)
        assert sounds[:4]==['heavy','get','unlock','hum'] and 'level' not in sounds and sounds.count('unlock')==1
        g.finish()
        # Open a single remaining book at the gate and watch the full film.
        g=Game(browser,'phone')
        p=g.p
        save=json.loads(Path('test/r8b_B2_gate.json').read_text(encoding='utf8'))
        save['unsealed'][0]=False
        save['watched']={}
        p.evaluate("s=>localStorage.setItem('ppel.quest.v3',JSON.stringify(s))",save)
        p.reload();g.click('resume');g.mode('dialog')
        for _ in range(3):g.k('e')
        g.visible('.choiceBook',g.ko['spellsList'][0])
        g.click('readBook');g.mode('book')
        from r8bot import film
        film(g,0)
        g.click('close');g.mode('play')
        assert all(g.s()['unsealed'])
        print('Phone film at sage, return to gate OK')
        g.finish()
    if 'plates8b' in args:
        from r8bshots import capture
        capture(Game,browser)
    if 'plates8' in args:
        from r8shots import capture
        capture(Game,browser)
    if 'perf8' in args:
        for phone in (False,True):
            g=start(Game,browser,phone)
            c=g.ctx.new_cdp_session(g.p)
            g.p.evaluate('__game.final()')
            if phone:c.send('Emulation.setCPUThrottlingRate',{'rate':4})
            t=g.p.evaluate("""()=>new Promise(done=>{
              let begin,n=0,peak=0
              function mark(now){
                if(!begin)begin=now
                else n++
                let s=__game.state()
                peak=Math.max(peak,s.calls)
                if(now-begin>=30000)done([n*1000/(now-begin),peak,s.deaths,s.quality])
                else requestAnimationFrame(mark)
              }
              requestAnimationFrame(mark)
            })""")
            print('Duel 30s',phone,t)
            if phone:c.send('Emulation.setCPUThrottlingRate',{'rate':1})
            g.finish()
            assert t[0]>=(45 if phone else 50)
