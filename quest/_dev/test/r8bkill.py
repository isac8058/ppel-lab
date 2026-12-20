"""Read the Web Audio source clock from a real journey. Check six seconds after each kill."""
import json, sys, wave
from pathlib import Path
from r8audio import np, compare

def read_kill(tag,i):
    name=f'test/r8b_{tag}_kill{i}'
    raw=json.loads(Path(name+'.json').read_text(encoding='utf8'))
    t=raw['t']
    if tag=='before':
        start=max(e['t'] for e in raw['events'] if e['t']<=t+.016 and e['id']=='hit')
    else:
        start=next(e['t'] for e in raw['events'] if e['id']=='heavy' and not e['spatial'] and e['t']>t)-.06
    events=[dict(e,t=e['t']-start,end=min(6,e['end']-start)) for e in raw['events']
            if e['end']>start and e['t']<start+6]
    music=[[at-start,level/.45,mode,song] for at,level,mode,song,fx in raw['music'] if 0<=at-start<=6]
    # A projectile or a skill can start in the same quantum as defeat.
    # Include its full fade in the total overlap. The reward lane starts with heavy.
    launches=[e for e in events if e['t']>=-.0001]
    cues=launches if tag=='before' else [e for e in launches if e['t']>=.0599]
    def overlap(seq):
        edge=sorted([(max(0,e['t']),1) for e in seq]+[(e['end'],-1) for e in seq])
        n=prev=total=0
        for x,delta in edge:
            if n>1:total+=x-prev
            n+=delta;prev=x
        return round(total,5)
    info=dict(count=len(events),starts=len(launches),overlap=overlap(events),cueOverlap=overlap(cues),
              ids=[e['id'] for e in cues],tails=[e['id'] for e in events if e not in cues],window=6,peak=None)
    y=None;r=raw['rate']
    if i==0:
        with wave.open(name+'.wav') as w:
            assert r==w.getframerate()
            w.setpos(round((start-t+.05)*r))
            y=np.frombuffer(w.readframes(6*r),dtype='<i2').astype(float).reshape(-1,2)/32768
        assert len(y)==r*6
        info['peak']=round(float(20*np.log10(np.abs(y).max())),3)
    print(tag,i,info)
    if tag!='before':
        assert info['overlap']<.2 and info['cueOverlap']==0
        assert info['ids'][:5]==['heavy','get','level','unlock','hum']
        assert all(e['id']=='forge' for e in cues[5:])
        assert all(not e['spatial'] for e in cues)
        assert all(e['end']<=.05 for e in events if e not in cues)
        assert not any(e['id'] in ('swing','hit','snap','cut') for e in launches)
        gap=min(b['t']-a['end'] for a,b in zip(cues,cues[1:]))
        assert gap>=.1
        info['gap']=round(gap,4)
        for e in cues[:4]:
            values=[v for t,v,_,_ in music if e['t']+.05<t<e['end']-.03]
            assert values and max(abs(v-.3) for v in values)<.02,(e['id'],values)
    return y,r,dict(report=info,events=events,music=music)

if __name__=='__main__':
    tag=sys.argv[1] if len(sys.argv)>1 else 'botA5'
    result=[read_kill('before',0)]+[read_kill(tag,i) for i in range(5)]
    Path('test/r8b_kills_'+tag+'.json').write_text(json.dumps([item[2]['report'] for item in result],indent=2))
    compare(kills=result[:2])
    print('PASS')
