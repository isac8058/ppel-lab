from pathlib import Path
import json,itertools,statistics,sys,math
from math import hypot
mean=statistics.mean

def summary(data):
    stats=[]
    for q in data[:5]:
        frames=q['frames']
        speed=[];length=[]
        gap=[];timing=[]
        for a,b in zip(frames,frames[1:]):
            dt=b[1]-a[1]
            if not 0<dt<.075:continue
            x,z,px,pz=a[2:6]
            d=hypot(x-px,z-pz)
            gap.append(d*dt);timing.append(dt)
            if a[6]!='idle' or not d:continue
            step=(b[2]-x,b[3]-z)
            r=(step[0]*(px-x)+step[1]*(pz-z))/d
            if .00001<r and hypot(*step)<dt*10:
                speed.append(r);length.append(dt)
        acts=q['actions']
        intervals=[b[1]-a[1] for a,b in zip(acts,acts[1:])]
        hits=max([1]+[(a[4] or 0)+1 for a in acts])
        stats.append([round(q['end']-q['start'],2),round(sum(speed)/sum(length),3) if length else 0,round(sum(gap)/sum(timing),3),
             round(mean(intervals),3) if intervals else None,round(mean(a[3] for a in acts),3),hits])
        print(q['kind'],stats[-1],[(a[2],round(a[1]-frames[0][1],2),a[4]) for a in acts])
    return stats
def check(tag):
    before=summary(json.loads(Path('test/r8_before.json').read_text(encoding='utf8'))['battles'])
    current=tag.startswith('botA')
    d=json.loads(Path('test/r8b_'+tag+'.json' if current else 'test/r8_'+tag+'.json').read_text(encoding='utf8'))
    results=summary(d if isinstance(d,list) else d['battles'])
    counts={}
    for i,j in itertools.combinations(range(len(results)),2):
        diff=[max(x,y)>min(x,y)*1.3 for x,y in zip(results[i][1:],results[j][1:])]
        counts[str(i+1)+str(j+1)]=sum(diff)
    print('pair counts',counts)
    if current or tag=='after':
        Path('test/r8b_metrics.json' if current else 'test/r8_metrics.json').write_text(json.dumps(dict(before=before,after=results,pairs=counts),indent=2))
        assert min(counts.values())>=2 and results[3][2]>=9
        assert all(x[0]*1.1>=y[0] for x,y in zip(before,results))
        if current:
            assert all(v[0]<=1.1*ref for v,ref in zip(results,[38.45,39.76,33.09,40.31,57.7]))
            assert not any(r.endswith('.mp4') for r in d['requests'])
        assert not any('/models/'+s+'.glb' in r for r in d['requests'] for s in ['hero','sage','helper','smith']+['fellow'+str(i) for i in range(7)])
        print('Final seconds',d['battles'][5]['end']-d['battles'][5]['start'])
if __name__=='__main__':check(sys.argv[1] if len(sys.argv)>1 else 'after')
