"""Generate round 10b comparisons using the round 10 renderer and poses."""
import base64,json,os,sys
from pathlib import Path
os.environ.setdefault('PPEL_TEST_PORT','8935')
from r9 import main,Game,start
from r10 import verify

def verify_rates():
    def read(name):
        return json.loads(Path('test/'+name+'.json').read_text())
    def smooth(v):
        v=min(1,max(0,v))
        return v*v*(3-2*v)
    old=read('r10b_before_rates')
    new=read('r10b_after_rates')
    assert len(old)==len(new)==65
    changed=0
    for i,(r,q) in enumerate(zip(old,new)):
        name=q['name']
        assert name==r['name'] and r['speed']==q['speed']==[.5,2,4,5.6,7.6][i%5]
        h={'hero':2.15,'smith':2.21,'helper':1.95,'sage':2.52}.get(name,2.08)
        v=q['speed']/(.89 if i//5 in (9,10) else 1)
        length=(.82+.53*smooth(v/3)+.81*smooth((v-2.9)/2.7))*h/2.15
        expected=min(r['hz'],2*v/length)
        changed+=int(r['hz']>expected+1e-9)
        assert abs(q['hz']-expected)<1e-9 and abs(q['step']*q['hz']-q['speed'])<1e-9, q
        assert q['contacts'] and q['maxSlip']<1e-8 and not any(q[k] for k in ('over','reverse','release')), q
    baseline,after=read('r10_after'),read('r10b_after')
    for s,t in zip(baseline['attack'],after['attack']):
        assert s[12:]==t[12:] and [x['damage'] for x in s]==[x['damage'] for x in t]
    for key in ('hz','step','air','vertical','sway'):
        assert baseline['gait'][0][key]==after['gait'][0][key]
    verify(after)
    print('rates',len(new),'changed',changed,'contacts',sum(r['contacts'] for r in new),'PASS')

class Reference(Game):
    """Serve the four archived modules at their original relative URLs."""
    def __init__(self,browser,tag):
        super().__init__(browser,tag)
        modules=Path('test/r10b_frames/reference')
        assert len(list(modules.glob('*.js')))==4
        def archived(route):
            src=modules/route.request.url.rsplit('/',1)[1]
            route.fulfill(path=src,content_type='text/javascript')
        for js in modules.glob('*.js'):
            self.p.route('**/src/'+js.name,archived)
        self.p.reload()
        self.p.wait_for_selector('#start')

def run(browser):
    mode=sys.argv[1]
    g=start(Reference if mode.startswith('before') else Game,browser,mode.endswith('phone'))
    p=g.p
    p.evaluate("""async()=>{
      const g=__game.inspect()
      g.mode='review'
      await Promise.all([0,1,2,3,4].map(i=>g.actor.forLand(i,g.books)))
      window.qa=await import('./test/r10.js')
      window.game=g
    }""")
    old=mode.startswith('before')
    path=Path('test/r10b_frames')
    path.mkdir(exist_ok=True)
    prefix='before' if old else 'after'
    if mode=='skin':
        skin=p.evaluate("""async()=> (await import('./test/r10b.js')).skin(game.actor('hero'),await (await fetch('./assets/art/cast/hero.json')).json())""")
        Path('test/r10b_skin.json').write_text(json.dumps(skin))
    if mode in ['before','after','metrics']:
        data=p.evaluate("""async()=>{
          const items=[]
          for(const [n,s=1] of [['hero'],...Array.from({length:7},(_,i)=>['fellow'+i]),['helper'],['smith',.89],['hero',.89],['smith'],['sage']]){
            const l=await qa.leg(n)
            for(const v of [.5,2,4,5.6,7.6])items.push(qa.stride(game,n,v,l,s))
          }
          return items
        }""")
        Path('test/r10b_'+prefix+'_rates.json').write_text(json.dumps(data,indent=1))
        if not old:
            result=p.evaluate("()=>qa.measure(game)")
            Path('test/r10b_after.json').write_text(json.dumps(result,indent=1))
            verify(result)
    if mode.endswith('phone'):
        for tag,tier in [('land',0),('land',4),('boss',4)]:
            p.evaluate("async ([tag,t])=>qa.row(game,tag,t,true)",[tag,tier])
            p.screenshot(path=str(path/(prefix+tag+('' if tier else 'Wood')+'.png')),scale='device')
    if mode in ['before','after','shots']:
        for name,tier in [('side',i) for i in range(5)]+[('helper',0),('town',0),('town',4),('land',0),('land',4)]+[(n,4) for n in ['tiers','back','draw','return','drawGame','returnGame','attack']]:
            w,h=(960,540) if name in ('town','land','boss') or name.endswith('Game') else (640,544)
            p.set_viewport_size(dict(width=w,height=h))
            uri=p.evaluate("([tag,tier])=>qa.row(game,tag,tier,false,'fellow3')",[name,tier])
            (path/(prefix+name+str(tier)+'.png')).write_bytes(base64.b64decode(uri.split(',')[1]))
            print(name,tier)
    if mode=='boards':
        for name in ('sheath_side','sheath_game','draw','helper_run','phone','gait_graph'):
            uri=p.evaluate("async tag=>(await import('./test/r10b.js')).board(tag)",name)
            dst=path if name=='gait_graph' else Path('shots')
            (dst/('r10b_'+name+'.png')).write_bytes(base64.b64decode(uri.split(',')[1]))
    g.finish()
if __name__=='__main__':
    if sys.argv[1]=='verify':verify_rates()
    elif sys.argv[1]=='load':
        from r9load import load
        main(lambda b:load(b,'test/r10b_load.json'))
    else:main(run)
