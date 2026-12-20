"""Browser measurements and game captures. The original baseline is read only."""
import base64,json,math,os,sys
from pathlib import Path
os.environ.setdefault('PPEL_TEST_PORT','8920')
from r9 import main,Game,start

def verify(result):
    before=json.loads(Path('test/r10_before.json').read_text())
    def smooth(x):
        x=min(1,max(0,x))
        return x*x*(3-2*x)
    for index,row in enumerate(result['gait']):
        v,l=row['speed'],row['l']
        k=l/(1.712*.53)
        speed=v/math.sqrt(k)
        target=1.79*k*(.82+.53*smooth(speed/3)+.81*smooth((speed-2.9)/2.7))/2.16
        # Compare to the capped target on the new rig. Old recordings
        # can still be checked against their original reference.
        if 'ratesCapped' in result:
            H,scale=result['ratesCapped'][index]
            u=v/scale
            target=max(target,(.82+.53*smooth(u/3)+.81*smooth((u-2.9)/2.7))*H/2.15*scale*.5)
        print(row['name'],v,l,row['hz'],row['step'],row['air'],row['maxSlip'])
        assert abs(row['hz']*target/v-1)<.1 and row['contacts']>0
        assert row['slip']<=.5 and row['maxSlip']<=2
        assert not (row['over'] or row['reverse'] or row['release'])
        if v>=5:assert .25<=row['air']<=.45
    for plain,q in result['blade']:
        assert q['ahead']>0 and q['above']>0 and max(map(abs,q['x']))<=.45
        assert q['angle'][0]>=20 and q['angle'][1]<=45
    for a,b in zip(result['attack'],before['attack']):
        assert all(u['damage']==v['damage'] for u,v in zip(a,b))
        assert a[12:]==b[12:] and len(a)==31 and a[-1]['damage']>0
    for r in result['extra']['routes']:
        print(r)
        assert r['frames']==1800 and r['town'] and r['travel']>=167
        assert not any(r[k] for k in ['low','through','undocked','free','long','reverse'])
        assert r['mean']<=.5 and r['peak']<=2
        assert all(q['turn']>90 for q in r['replants'])
    for r in result['extra']['duels']:
        print(r)
        assert r['run'] and r['distance']<8 and r['kill']>r['enter']
        assert r['draw']<=.25 and 1.5<=r['wait']<=1.54 and 0<r['sheathe']<=.4
        assert not (r['wrong'] or r['hidden'] or r['free'] or r['through'])
    assert all(not q['changed'] for q in result['extra']['pause'])
    print('PASS')

def run(browser):
    mode=sys.argv[1]
    g=start(Game,browser,mode=='phone')
    p=g.p
    p.evaluate("""async()=>{
      const g=__game.inspect()
      g.mode='review'
      await Promise.all([0,1,2,3,4].map(i=>g.actor.forLand(i,g.books)))
      window.qa=await import('./test/r10.js')
      window.game=g
    }""")
    if mode in ('after','metrics'):
        path=Path('test/r10_after.json')
        result=p.evaluate("()=>qa.measure(game)")
        path.write_text(json.dumps(result,indent=2))
        verify(result)
    if mode in ('after','shots','phone'):
        path=Path('test/r10_frames')
        path.mkdir(exist_ok=True)
        if mode=='phone':
            for tag in ('land','boss'):
                p.evaluate("async tag=>qa.row(game,tag,4,true)",tag)
                p.screenshot(path=str(path/(tag+'.png')),scale='device')
        else:
            for name,tier in [('side',0),('side',4),('helper',0),('town',0),('land',4),('boss',4)]+[(n,4) for n in ['tiers','back','draw','return','attack','drawGame','returnGame','attackGame']]:
                w,h=(960,540) if name in ('town','land','boss') or name.endswith('Game') else (640,544)
                p.set_viewport_size(dict(width=w,height=h))
                uri=p.evaluate("([tag,tier])=>qa.row(game,tag,tier)",[name,tier])
                (path/('after'+name+str(tier)+'.png')).write_bytes(base64.b64decode(uri.split(',')[1]))
                print(name,tier)
    if mode=='boards':
        for name in ('run_side','run_game','draw','draw_attack','combat_run','sheath_tiers','helper_run','phone','gait_graph'):
            uri=p.evaluate("tag=>qa.board(tag)",name)
            Path('shots/r10_'+name+'.png').write_bytes(base64.b64decode(uri.split(',')[1]))
            print(name)
    g.finish()

if __name__=='__main__':
    if sys.argv[1]=='load':
        from r9load import load
        main(lambda b:load(b,'test/r10_load.json'))
    else:main(run)
