"""Read the first-to-last-frame battle clocks, as in the eighth round."""
from pathlib import Path
from r8metrics import summary
from itertools import combinations
import sys, json, re

def check(name):
    tag='r9'+name
    data=json.loads(Path('test/r8b_'+tag+'.json').read_text(encoding='utf8'))
    contacts=json.loads(Path('test/'+tag+'_contacts.json').read_text(encoding='utf8'))
    log=Path('test/'+(tag if name.startswith('b_') else 'r9_'+name)+'.log').read_text(encoding='utf-8-sig')
    assert 'PASS' in log and 'console errors 0 uncaught 0' in log and 'HTTP failures []' in log
    total=float(re.search(r'total ([0-9.]+) s video panel 0.00 s.*deaths 0',log)[1])
    assert total<=430 and not any(r.endswith('.mp4') for r in data['requests'])
    assert not any('/models/'+s+'.glb' in r for r in data['requests'] for s in ['hero','sage','helper','smith']+['fellow'+str(i) for i in range(7)])
    stats=summary(data['battles'])
    counts=[sum(max(x,y)>min(x,y)*1.3 for x,y in zip(a[1:],b[1:])) for a,b in combinations(stats,2)]
    final=float(re.search(r'Sovereign ([0-9.]+) s 0 deaths',log)[1])
    print('Final trace',round(data['battles'][5]['end']-data['battles'][5]['start'],2),'controller',final)
    times=[s[0] for s in stats]+[final]
    limits=[33.01,36.97,31.89,39.45,56.17,54.70]
    print('total',total,'battle durations',times,'maximum', [round(x*1.1,3) for x in limits])
    print('pairs',counts,'wraith',stats[3][2],'contacts',contacts)
    assert min(counts)>=2 and stats[3][2]>=9
    assert all(t<=b*1.1 for t,b in zip(times,limits))
    assert contacts['frames']>0 and not any(contacts[k] for k in ('overspeed','hero','deep'))
    if 'withHelper' in contacts:
        assert contacts['withHelper']>0 and contacts['near']==0 and contacts['between']==0
    assert all(contacts['events'].get(k) for k in ('charge','landed','blink'))
    print('PASS')

if __name__=='__main__':check(sys.argv[1] if len(sys.argv)>1 else 'complete')
