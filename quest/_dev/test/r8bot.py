import json,time,math
from pathlib import Path

def film(g,i):
    g.click('poster');g.mode('video')
    g.p.wait_for_function("film.ended",timeout=100000)
    g.wait('s.unsealed['+str(i)+']')
    print('film',i,g.p.evaluate("film.duration"),g.p.evaluate('film.playbackRate'))
    g.click('close');g.mode('book')

def duel(g):
    p,k=g.p,g.k
    g.wait("s.duel&&s.mode==='play'")
    start=time.perf_counter()
    down=set()
    last=None
    log=[]
    def hold(key,needed):
        if needed and key not in down:p.keyboard.down(key);down.add(key)
        if not needed and key in down:p.keyboard.up(key);down.remove(key)
    while True:
        st=g.s()
        if st['mode']=='skill':
            g.mode('play')
            continue
        t=time.perf_counter()-start
        if not st.get('duel') or not st['bossHP']:break
        assert not st['dead'] and t<110,st
        i=st['seal']
        if 'debugduel' in __import__('sys').argv and int(t*10)%10==0:
            print('pos',st['z'],st['x'],st['angle'],st['foes'][-1],st['slash'],st['guard'],st['stage'],st['rank'],st['minions'],p.evaluate('[...__game.inspect().input.keys]'))
        if last!=i:
            print('seal',i,round(t,2),'HP',st['bossHP'],'hero',st['hp'],round(st['mp'],1),'waves',st['waves'])
            log.append([i,round(t,2),st['bossHP'],st['hp'],st['mp']])
            last=i
        charging=i==4 and st['charge']<1
        boss=st['foes'][-1]
        distance=math.hypot(boss['x']-st['x'],boss['z']-st['z'])
        hold('a',charging)
        hold('w',not charging and i<0 and distance>2.7)
        hold('j',not charging)
        if st['freeze'] or st['roll'] or st['slow']:p.wait_for_timeout(40);continue
        if charging:
            if not st['immune']:k('Shift')
        elif i>=0:
            if not st['cd'][i]:k(str(i+1))
        elif st['rank']:
            j=next((j for j in [3,0,2,1,4] if not st['cd'][j] and st['mp']>=[8,12,10,14,0][j] and (j!=4 or st['charge']==1)),None)
            if j is not None:k(str(j+1))
        elif not st['cd'][0] and st['mp']>=8:k('1')
        p.wait_for_timeout(68)
    for key in list(down):hold(key,False)
    print('Sovereign',round(t,2),'s',st['deaths'],'deaths')
    return t,log

def home(g):
    g.mode('dialog')
    for _ in range(3):g.k('e')
    if g.p.locator('#goGate').count():g.click('goGate')
    g.mode('play')
    g.walk('s.z<65.5')
    g.k('e')
    return duel(g)
