from r9plot import load,kinds
from r9stats import metrics
import math,json,sys
from pathlib import Path

def passage(data,shapes):
    results={}
    for path in data['paths']:
        k=path['kind']
        s=results.setdefault(k,dict(total=0,inside=0,deep=0,through=0,maxDepth=0))
        s['total']+=1
        depth=-10
        # Closest point on each relative path segment, not just its two endpoints.
        through=False
        for a,b,r in shapes[k]:
            pts=[(x-u-a,z-v-b) for x,z,u,v in path['points']]
            first,last=pts[0],pts[-1]
            closest=10
            for (x,z),(xx,zz) in zip(pts,pts[1:]):
                dx,dz=xx-x,zz-z
                t=max(0,min(1,-(x*dx+z*dz)/(dx*dx+dz*dz or 1)))
                closest=min(closest,math.hypot(x+dx*t,z+dz*t))
            depth=max(depth,r+.37-closest)
            if closest<r and first[0]*last[0]+first[1]*last[1]<0:through=True
        s['inside']+=int(depth>.37)
        s['deep']+=int(depth>.03)
        s['through']+=through
        s['maxDepth']=max(depth,s['maxDepth'])
    return results

if __name__=='__main__':
    patch='--r9b' in sys.argv
    first=load('original')
    last=json.loads(Path('test/r9b_r9.json').read_text(encoding='utf8')) if patch else load('after')
    result={}
    for name,trial in [('before',first),('after',last)]:
        table=passage(trial,last['shapes'])
        print(name,table)
        print('all',*[sum(q[k] for q in table.values()) for k in ['total','inside','deep','through']])
        stats=metrics(trial['route'])
        print(stats)
        result[name]=dict(passage=table,route=stats)
    scaled={k:[[x,z,r*.75 if k in ('slime','wolf','mushroom','bat','drone') else r] for x,z,r in shape] for k,shape in last['shapes'].items()}
    result['variants']=passage({'paths':last['variants']},scaled)
    print('extra paths',result['variants'])
    Path('test/r9b_results.json' if patch else 'test/r9_results.json').write_text(json.dumps(result,indent=2))
    print(last['dynamic'],last['village'],last['failures'],last['worst'])
    assert all(not t['deep'] for t in table.values())
    assert all(not t['deep'] for t in result['variants'].values())
    assert len(last['trapped'])==200 and not last['failures'] and last['worst']<=2
    assert not stats['acc']+stats['turn']+stats['error']+stats['camera']
    assert stats['minimum']>=1 and max(stats['stops'])<.5
    assert stats['meanSlip']<=.5 and stats['peakSlip']<=2
    assert last['village']['peak']<=30 and min(last['village']['turns'])>=.4
    assert all(abs(q['actual']/q['r']-1)<.1 for q in last['knock'])
    e=last['extra']
    assert all(s['vanished'] and s['passed'] and s['bursts']==1 for s in e['smoke'])
    assert e['stopped'] and e['rear']['behind'] and not e['rear']['blocked'] and e['rear']['reach'] and e['rear']['gap']>=-.03
    assert e['center']['step']<=.35001 and e['center']['body']==1 and e['center']['gap']>=-.03
    d=last['dynamic']
    assert .2<=d['blocked']['bounce']<=.3 and d['under']
    assert all(q['max']<=.03 and q['through']==0 and q['jump']*q['fps']<=21.001 for q in d['cases'])
    print('PASS')
