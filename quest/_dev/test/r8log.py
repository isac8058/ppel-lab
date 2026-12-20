import wave,json,base64
from pathlib import Path
def record(g,tag):
    p=g.p
    p.wait_for_timeout(300)
    a=p.evaluate('runTrace')
    a['requests']=g.requests
    Path('test/'+('r'+tag if tag.startswith('8b_') else 'r8_'+tag)+'.json').write_text(json.dumps(a,ensure_ascii=False),encoding='utf8')
    with wave.open(('test/r'+tag+'_ending.wav' if tag.startswith('8b_') else 'test/r8_ending_'+tag+'.wav'),'wb') as f:
        f.setparams((2,2,a['rate'],0,'NONE',''))
        t=a['end']
        while t<a['until']:
            f.writeframes(base64.b64decode(p.evaluate('([x,y])=>audioSlice(x,y)',[t,min(a['until'],t+3)])))
            t+=3
    print('trace',tag,a['until']-a['end'])
