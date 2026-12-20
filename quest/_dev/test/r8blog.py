from pathlib import Path
import json,base64,wave
def capture(g,tag,index):
    p=g.p
    p.wait_for_function('i=>runTrace.battles[i].end && __game.inspect().sound.ctx.currentTime>=runTrace.battles[i].end+6.2',arg=index)
    data=p.evaluate("""i=>{
      const q=runTrace,t=q.battles[i].end
      return {rate:q.rate,t,events:q.events.filter(e=>e.end>t-.2&&e.t<t+6.1),
          music:q.music.filter(([s])=>s>=t-.2&&s<=t+6.1)}
    }""",index)
    key=f'test/r8b_{tag}_kill{index}'
    Path(key+'.json').write_text(json.dumps(data),encoding='utf8')
    if index:return
    with wave.open(key+'.wav','wb') as f:
        f.setparams((2,2,data['rate'],0,'NONE',''))
        t=data['t']-.05
        for j in range(3):
            f.writeframes(base64.b64decode(p.evaluate('([x,y])=>audioSlice(x,y)',[t+2.05*j,t+2.05*(j+1)])))
