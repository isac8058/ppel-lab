import math,json,statistics,sys
from pathlib import Path
def metrics(r,verbose=False):
    slip=[];turn=[];gap=[];err=[];acc=[]
    for i in range(1,len(r)):
        s,a=r[i],r[i-1]
        delta=s['heading']-a['heading']
        turn.append((abs(math.degrees(math.atan2(math.sin(delta),math.cos(delta))))*60,s['t']))
        if s['speed']>.8:err.append((s['error'],s['t']))
        acc.append((s['acc'],s['t']))
        gap.append((math.dist(s['p'],s['h']),s['t']))
        for f,q in zip(s['feet'],a['feet']):
            if max(q[2],f[2])<=.022:slip.append((100*math.dist(f[:2],q[:2]),s['t']))
    camera=sum(s['speed']/60 for s in r if 17.5<s['t']<=20.5)
    stops=[]
    for t,end in [(8,10),(17,17.5),(23.65,24.5)]:
        moving=[s['t'] for s in r if t<s['t']<=end and s['speed']>.0001]
        stops.append(round(max(moving+[t])+1/60-t,4))
    if verbose:
        for k,L,limit in [('slip',slip,2),('acc',acc,20),('turn',turn,600),('error',err,20),('distance',gap,4.5)]:
            print(k,'above',sum(x>limit for x,t in L),'max',sorted(L,reverse=True)[:6],'min',min(L))
        print('low gap',sorted(gap)[:8], 'stops',stops)
        print('slips',[(round(x,2),t) for x,t in slip if x>2][:30])
    return dict(peakAcc=max(acc)[0],acc=sum(x>20 for x,t in acc),peakTurn=max(turn)[0],turn=sum(x>600 for x,t in turn),
        peakError=max(err)[0],error=sum(x>20 for x,t in err),meanSlip=statistics.mean(x for x,t in slip),
        peakSlip=max(slip)[0],samples=len(slip),camera=camera,stops=stops,minimum=min(gap)[0],maximum=max(gap)[0])
if __name__=='__main__':
    for mode in sys.argv[1:]:
        r=json.loads(Path('test/r9_'+mode+'.json').read_text(encoding='utf8'))['route']
        print(mode,metrics(r,True))
