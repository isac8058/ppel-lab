"""Browser reproduction, original r9 regression fixture and camera strip."""
from pathlib import Path
import json,sys
from r9 import main,Game,start

def keyboard(browser):
    before='before' in sys.argv
    filename=Path('test/r9b_keys_'+('before' if before else 'after')+'.json')
    if before and filename.exists():raise ValueError('Baseline already exists')
    game=start(Game,browser)
    p=game.p
    p.evaluate("""async()=>{
      const g=__game.inspect()
      Object.assign(g.p,{zone:0,cleared:0,books:[0],met:true,defeated:[0,1,2,3,4],x:0,z:-60})
      await g.enter(0,true)
      g.p.stage=7
      Object.assign(g.boss,{seen:true,state:'stuck',timer:100,angle:0})
      const {contact}=await import('./src/bodies.js')
      window.trackOverlap=depth=>{
        const b=g.boss,p=g.p
        Object.assign(p,{roll:0,immune:0,bump:null,kicks:[]})
        __game.teleport(b.x,b.z+.18+1.76+.37-depth)
        const x=p.x,z=p.z,t=g.time
        const frames=window.testFrames=[]
        function record(){
          frames.push([g.time-t,Math.max(0,-contact(p,b).gap),Math.hypot(p.x-x,p.z-z),p.roll])
          if(g.time-t<.8)requestAnimationFrame(record)
        }
        record()
      }
    }""")
    log=[]
    for depth in [.9,1,1.15,1.3]:
        for key in ['s','s+roll','w']:
            p.evaluate('d=>trackOverlap(d)',depth)
            p.keyboard.down(key[0])
            if key=='s+roll':p.keyboard.press('Shift')
            p.wait_for_function('testFrames.at(-1)[0]>=.8')
            p.keyboard.up(key[0])
            frames=p.evaluate('testFrames')
            t=next((q[0] for q in frames if q[1]<=.03),None)
            log.append(dict(depth=depth,key=key,clear=t,frames=frames))
            print('keys',depth,key,'time',t,'end',frames[-1][:3])
            if not before:
                assert t is not None and t<=.5 and all(d<=.030001 for time,d,*_ in frames if time>=t)
                assert key!='s+roll' or any(f[3] for f in frames)
    filename.write_text(json.dumps(log))
    game.finish()
    print('PASS')

def baseline(browser):
    g=start(Game,browser)
    out=g.p.evaluate("""async()=> (await import('./test/r9.js')).run(__game.inspect(),'after')""")
    Path('test/r9b_r9.json').write_text(json.dumps(out,ensure_ascii=False),encoding='utf8')
    print('routes',len(out['paths']),len(out['variants']),'steps',len(out['route']),'traps',len(out['trapped']))
    g.finish()

def load(browser):
    from r9load import load
    load(browser,'test/r9b_load.json')

def shots(browser):
    from r9bshots import capture
    capture(browser)

if __name__=='__main__':
    main({'keys':keyboard,'regress':baseline,'shots':shots,'load':load}[sys.argv[1]])
