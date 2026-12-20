"""Render 12 evenly spaced frames from the shipped renderer and inspect rig data."""
import sys,base64
from checks import stage,ROOT
from r7 import test_poses
args=sys.argv[1:]

def run(Game,browser):
    def start(phone):
        g=Game(browser,'phone' if phone else 'pc')
        g.click('start');g.mode('intro');g.k('Enter');g.mode('play')
        return g
    g=start(False)
    p=g.p
    if 'rollcheck' in args:
        from r6e import measure
        p.evaluate("async()=>{window.seq=await import('./test/roll.js')}")
        for i in range(-1,5):
            if i>=0:stage(g,i)
            measure(g)
    for i in range(5):
        stage(g,i)
        if 'grades' in args:
            ground=p.evaluate("async()=> (await import('./test/posture.js')).grades(__game.inspect())")
            print("Road",ground)
            assert ground['clear']>=25
    p.evaluate("()=>{ __game.inspect().mode='review' }")
    if 'stats' in args:
        test_poses(p)
        r=p.evaluate("async()=> (await import('./test/motion.js')).measure(__game.inspect(),true)")
        print('slip',[(i['name'],i['count'],round(i['mean'],4),round(i['max'],4),round(i['angle'],3)) for i in r['stats']])
        print('angles',r['angles'],'hits',r['hits'],r['frames'])
        print('overlap',r['faults'])
        n=sum(s['count'] for s in r['stats'])
        print('contacts',n,'weighted slip',sum(s['count']*s['mean'] for s in r['stats'])/n)
        assert max(r['angles'])<15 and not r['hits'] and r['frames']==53480
        assert all(s['mean']<2 and s['angle']<10 and s['count']>=10 for s in r['stats'])
    if 'rig' in args:
        result=p.evaluate("async()=> (await import('./test/rig.js')).verify(__game.inspect())")
        print(result)
        assert not result['disconnected'] and not result['indirect'] and not result['badKnee'] and not result['badElbow']
        assert 7<=result['pelvis']<=10 and min(result['hands']+result['pitch41'])>=8
        assert result['transitions']>=15 and not result['transitionOver']
        if result['over6']:
            print("Full trajectory exceeds 6 cm in",result['over6'],"frame pairs including the swing, recovery, flight and roll")
        if 'strict' in args:print('Full trajectory is informational. Only transition boundaries are graded.')
    if 'r6h' in args and 'poses' in args:
        metric=p.evaluate("async()=> (await import('./test/posture.js')).measure(__game.inspect())")
        print('Posture',metric)
        assert not metric['failed'],metric['failed']
    revision='r6h' if 'r6h' in args else 'r6g'
    def plate(g,tag):
        module='stance' if revision=='r6h' else 'plates'
        out=g.p.evaluate("async tag=>(await import('./test/"+module+".js')).plate(__game.inspect(),tag)",tag)
        (ROOT/'shots'/(revision+'_'+tag+'.png')).write_bytes(base64.b64decode(out.split(',')[1]))
        print(tag,flush=True)
    if 'plates' in args:
        p.set_viewport_size(dict(width=540,height=520));p.wait_for_timeout(80)
        p.evaluate('__game.inspect().display.reset()')
        tags=[a for a in args[args.index('plates')+1:] if a!='camera']
        if not tags and revision=='r6h':
            tags=['stance','idle','hit','cast','cast_front','cast_back','fightmove_side','fightmove_back','run_side','run_back','run_front','walk_back']
            tags+=['slash'+str(n)+'_'+d for n in range(1,4) for d in ('side','back')]
        if not tags:
            tags=[a+'_'+d for a in ('run','walk') for d in ('side','back','front')]
            tags+=['idle','startstop','hit','cast','shout','fall','fellow','sage','smith']
            tags+=['slash'+str(n)+'_'+d for n in range(1,4) for d in ('side','back')]
            tags+=['roll_'+d for d in ('right','left','back','front')]
            tags+=['enemy_'+a for a in ('slime','bat','mushroom','drone','wolf')]+['boss']
        for tag in tags:plate(g,tag)
    g.finish()
    if 'camera' in args:
        for phone in [False,True]:
            g=start(phone)
            stage(g,0)
            g.p.evaluate("""()=>{__game.teleport(0,37);__game.inspect().mode='review'}""")
            tags=(['fight'] if phone else ['fight','run']) if revision=='r6h' else ('run','combo')
            for k in tags:plate(g,g.tag+'_'+k)
            g.finish()
