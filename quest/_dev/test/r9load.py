from playtest import Game
from r8 import start
from checks import benchmark
from pathlib import Path
import json

def load(browser,output='test/r9_load.json'):
    log=[]
    for phone in [False,True]:
        benchmark(Game,browser,phone)
        g=start(Game,browser,phone)
        p=g.p
        p.evaluate('__game.final()')
        if phone:g.ctx.new_cdp_session(p).send('Emulation.setCPUThrottlingRate',{'rate':4})
        # Keep both waves alive to measure the full encounter load.
        p.evaluate("""async()=>{
          const g=__game.inspect()
          const {waves}=await import('./src/enemies.js')
          g.p.immune=90
          g.boss.pendingWaves.push(4)
          waves(g,0);waves(g,0)
          g.display.reset()
        }""")
        g.wait('s.minions===8')
        trial=p.evaluate("""()=>new Promise(done=>{
          let start,n=0,minions=8,peak=0,seen=0
          const g=__game.inspect()
          function tick(t){
            if(!start)start=t
            else n++
            peak=Math.max(peak,g.calls)
            minions=Math.min(minions,g.foes.filter(e=>e.minion&&e.hp>0).length)
            if(g.boss?.seen&&g.boss?.hp&&g.mode==='play')seen++
            const duration=t-start
            if(duration>=30000)done({n,duration,fps:1000*n/duration,peak,minions,seen,level:g.display.level})
            else requestAnimationFrame(tick)
          }
          requestAnimationFrame(tick)
        })""")
        print('final with eight minions',phone,trial)
        log.append(trial)
        g.finish()
        assert trial['minions']==8 and trial['seen']>=trial['n'] and trial['fps']>=(45 if phone else 55)
    Path(output).write_text(json.dumps(log,indent=2))
    print('PASS')
