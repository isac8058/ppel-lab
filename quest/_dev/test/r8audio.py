from pathlib import Path
import json,sys,wave,os
import numpy as np
os.environ['MPLCONFIGDIR']=str(Path('test/r8check/mpl').absolute())
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.ticker import MultipleLocator
plt.rcParams.update({'font.family':['Malgun Gothic','DejaVu Sans'],'font.size':11,'axes.unicode_minus':False})
def read(tag):
    current=tag.startswith('8b_')
    data=json.loads(Path('test/r'+tag+'.json' if current else 'test/r8_'+tag+'.json').read_text(encoding='utf8'))
    with wave.open('test/r'+tag+'_ending.wav' if current else 'shots/r8_ending_'+tag+'.wav') as w:
        rate=w.getframerate()
        y=np.frombuffer(w.readframes(w.getnframes()),dtype='<i2').astype(float).reshape(-1,2)/32768
    start=data['end']
    # Match the start to the last strike, which can precede the next render frame.
    if tag=='before':
        start=max(e['t'] for e in data['events'] if e['t']<=start+.02 and e['id']=='hit')
    else:
        start=next(e['t'] for e in data['events'] if e['t']>=start-.045 and e['id']=='heavy' and not e['spatial'])-.035
    duration=data['until']-start
    events=[]
    for e in data['events']:
        a,b=e['t']-start,e['end']-start
        if not (b>0 and a<duration):continue
        if tag!='before' and a<-.001:
            b=min(b,.054)
        events.append(dict(e,t=a,end=b,duration=b-a))
    music=[[t-start,level/.45,mode,song] for t,level,mode,song,fx in data['music'] if start-.01<=t<=data['until']]
    cues=[e for e in events if e['t']>=-.001]
    def overlap(seq):
        points=sorted([(max(0,e['t']),1) for e in seq]+[(min(duration,e['end']),-1) for e in seq])
        last,total,n=0,0,0
        for t,v in points:
            if n>1:total+=t-last
            n+=v;last=t
        return round(total,4)
    tracks=[dict(v,t=v['t']-start,end=v['end']-start) for v in data['tracks'] if v['end']>start and v['t']<start+duration]
    report=dict(count=len(events),starts=len(cues),overlap=overlap(events),cueOverlap=overlap(cues),
                ambient=sum(e['id'] in ['hum','flow','chime','step'] for e in cues),
                peak=round(float(20*np.log10(np.abs(y).max())),3),length=len(y)/rate,window=duration)
    print(tag,report)
    info=dict(report=report,events=events,music=music,tracks=tracks)
    Path('test/r8b_sound_'+tag+'.json').write_text(json.dumps(info,indent=1))
    return y,rate,info
def compare(after='after',kills=None):
    fig,axes=plt.subplots(3,2,figsize=(16,9.1),sharex=True,gridspec_kw={'height_ratios':[1,1,1.65]})
    fig.patch.set_facecolor('#f5f7fb')
    result=kills or [read('before'),read(after)]
    end=max(q['report']['window'] for _,_,q in result)
    for i,(y,r,q) in enumerate(result):
        color=['#b05232','#007d79'][i]
        report=q['report']
        x=np.arange(len(y))/r
        a,b,c=axes[:,i]
        title=('수정 전    다섯째 땅 마지막 타격' if i==0 else '수정 후    열화의 군주 마지막 타격')
        if kills:title=('수정 전' if i==0 else '수정 후')+'    산화 마왕 마지막 타격'
        a.set_title(title+'     ·     '+str(report['peak']).replace('-','−')+' dBFS',loc='left',fontsize=15,fontweight='bold',pad=13)
        stride=240;yy=y[:len(y)//stride*stride].reshape(-1,stride*2)
        a.fill_between(x[::stride][:len(yy)],yy.min(axis=1),yy.max(axis=1),color=color,lw=.32)
        a.set_ylim(-1,1);a.set_ylabel('출력 파형')
        n=r//20
        amp=20*np.log10(np.maximum(1e-6,np.sqrt((y[:len(y)//n*n].reshape(-1,2*n)**2).mean(axis=1))))
        b.plot(np.arange(len(amp))*.05,amp,color=color,lw=1.55)
        b.set_ylim(-65,0);b.set_ylabel('50 ms RMS   dBFS')
        ids=list(dict.fromkeys(e['id'] for e in q['events']))
        for e in q['events']:
            start=max(0,e['t'])
            c.barh(ids.index(e['id']),e['end']-start,left=start,height=.55,color='#778ba7' if e['t']<-.001 else color)
        c.set_yticks(range(len(ids)),labels=ids)
        c.set_ylim(len(ids)-.35,-1.2)
        z=c.twinx()
        t,v=zip(*[(t,v) for t,v,_,_ in q['music']])
        z.plot(t,v,color='#5062ba',lw=2,label='음악 상대 크기')
        z.set_ylim(0,1.15);z.set_yticks([0,.3,1]);z.tick_params(colors='#5062ba')
        c.set_xlabel('마지막 타격 뒤 시간   초')
        for ax in [a,b,c]:
            ax.set_axisbelow(True);ax.grid(True,color='#d5dfe9',lw=.7)
            ax.spines[:].set_visible(False);ax.tick_params(length=0,pad=7)
            ax.set_xlim(-.08,np.ceil(end))
            ax.xaxis.set_major_locator(MultipleLocator(1))
            ax.axvspan(report['window'],np.ceil(end),color='#eff1f5')
        z.spines[:].set_visible(False)
    fig.text(.066,.037,'회색 막대는 타격 전에 시작한 소리입니다. 파란 선은 음악 설정값을 1로 둔 상대 크기입니다. ',color='#364861')
    fig.subplots_adjust(left=.075,right=.97,top=.92,bottom=.13,hspace=.14,wspace=.21)
    fig.savefig('shots/r8b_kill_audio.png' if kills else 'test/r8b_ending_audio.png',dpi=135)
    if kills:return
    q=result[1][2];m=q['report']
    assert m['overlap']<.2 and m['cueOverlap']==m['ambient']==0 and m['peak']<-1
    cues=[e for e in q['events'] if e['t']>=-.001]
    assert all(not e['spatial'] for e in cues)
    assert [e['id'] for e in cues]==['heavy','unlock','level','spell']
    songs=[e for e in q['tracks'] if e['t']>=0]
    assert len(songs)==1 and songs[0]['id']=='newworld' and .45<=songs[0]['t']<.7
    for e in cues:
        values=[v for t,v,_,_ in q['music'] if e['t']+.05<t<e['end']-.03]
        assert values and max(abs(v-.3) for v in values)<.02,(e['id'],values)
    print('PASS')
if __name__=='__main__':compare(sys.argv[1] if len(sys.argv)>1 else 'after')
