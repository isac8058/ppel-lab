"""Real keyboard playthrough, touch checks, formula and playback tests. Python 3.12."""
from pathlib import Path
import json,math,re,os,sys,subprocess,time,urllib.request
from playwright.sync_api import sync_playwright,Error
ROOT=Path(__file__).resolve().parents[1]
os.chdir(ROOT)
tmp=ROOT/'test/r8check/tmp'
tmp.mkdir(parents=True,exist_ok=True)
os.environ['TEMP']=os.environ['TMP']=str(tmp)
sys.stdout.reconfigure(encoding='utf-8',line_buffering=True)
port=int(os.environ.get('PPEL_TEST_PORT','8765'))
url=f'http://127.0.0.2:{port}/'
source=ROOT/'data_spellbooks_r3.json'
data=json.loads(source.read_text(encoding='utf8'))
books=sorted(data['spellbooks'],key=lambda b:b['order'])

def rounded(n):return math.floor(n+.5)
def expected(i,l,active):
    f=books[i]['impactFactor'] if active else 0
    return [rounded((6+l*2)*(1+f/10)),rounded(f*2),min(60,f*2.5),
            rounded((5+l*2)*(1+f/12)),rounded((10+l*3)*(1+f/10))][i]
class Game:
    def __init__(self,browser,tag):
        self.tag=tag
        self.phone=tag=='phone'
        w,h=(390,844) if self.phone else (1280,720)
        self.w,self.h=w,h
        self.ctx=browser.new_context(viewport={'width':w,'height':h},is_mobile=self.phone,has_touch=self.phone,device_scale_factor=3 if self.phone else 1)
        p=self.p=self.ctx.new_page()
        self.http=[];p.on('response',lambda r:self.http.append([r.status,r.url]) if r.status>=400 else None)
        self.errors=[];self.exceptions=[];self.requests=[];self.issues=[]
        p.on('request',lambda r:self.requests.append(r.url))
        def console(m):
            if m.type=='error':self.errors.append(m.text);print('ERROR',m.text)
        p.on('console',console)
        p.on('pageerror',lambda e:(self.exceptions.append(e.message),print(e.message,e.stack)))
        print(tag,f'{w}x{h} DPR {3 if self.phone else 1}')
        p.goto(url+'?test=1&lang=ko');p.wait_for_selector('#start')
        self.punctuation(p.evaluate(r"""async()=>Object.values((await import('./src/data/strings.js')).strings.ko).flat().join('\n')"""))
        self.k=p.keyboard.press
        self.home=p.evaluate("async()=> (await import('./src/config.js')).config.homeUrl")
        self.helpers,self.ko=p.evaluate("async()=>[(await import('./src/data/helpers.js')).helpers,(await import('./src/data/strings.js')).strings.ko]")
        brief=(ROOT/'brief_r4.md').read_text(encoding='utf8')
        for key in ['spellsList','descriptions','bosses','villains','counter','threat','defeat','problems']:
            for i,line in enumerate(self.ko[key]):
                if i==1 and key in ('spellsList','descriptions','counter'):
                    assert 'CuO' in line and '탄소' not in line
                else:assert line in brief,key
        for key in ['normal','author','heal','victory','directions','refill']:
            assert self.ko[key] in brief
        self.punctuation('\n'.join(h['name']+' '+h['roleKo'] for h in self.helpers))
    def s(self):return self.p.evaluate('__game.state()')
    def wait(self,expr,timeout=12000):
        try:self.p.wait_for_function('()=>{let s=__game.state();return '+expr+'}',timeout=timeout)
        except Error:
            print(expr,self.s());raise
    def mode(self,m):self.wait('s.mode==='+json.dumps(m))
    def click(self,id):
        el=self.p.locator('#'+id)
        if self.phone:el.tap(timeout=4000)
        else:el.click(timeout=4000)
    def punctuation(self,text):
        for f in books:text=text.replace(f['paperTitle'],'').replace(f['doi'],'')
        for line in text.splitlines():
            if re.search(r"""[-'"“”‘’:—–;]""",re.sub(r'\d+:\d+','',line)):self.issues.append(line)
    def shot(self,name,delay=0):
        if delay:self.p.wait_for_timeout(delay)
        if 'art' not in sys.argv and 'artcheck' not in sys.argv and name in ('ending','buttons','bag','village','professor') and self.tag in ('pc','phone','fps'):
            self.p.screenshot(path=str(ROOT/'test/r8check'/f'r6_{self.tag}_{name}.png'),scale='css')
        self.punctuation(self.p.locator('body').inner_text())
    def visible(self,selector,expected=''):
        el=self.p.locator(selector)
        assert el.is_visible() and expected in el.text_content(),(selector,expected,el.text_content())
        box=el.bounding_box()
        assert min(box['x'],box['y'])>=-1 and box['x']+box['width']<=self.w+1 and box['y']+box['height']<=self.h+1,(selector,box)
    def check_book(self,i,lang='ko',sealed=True):
        self.mode('book')
        self.p.wait_for_timeout(530)
        f=books[i];v=self.visible
        grade=['legendary','legendary','epic','epic','epic'][i]
        v('.folio.'+grade+' .if',format(f['impactFactor'],'.1f'))
        v('.if','(IF)')
        assert self.p.locator('.if svg').count()==int(sealed)
        v('.imprint',f"{f['journal']} · {f['year']}")
        assert self.p.locator('.left .sparks i').count()>0 if i<2 else self.p.locator('.left .sparks').count()==0
        assert self.p.locator('.page a').get_attribute('href')=='https://doi.org/'+f['doi']
        assert self.p.locator('.page a').get_attribute('target')=='_blank'
        v('.page.right h3',f['paperTitle'])
        if lang=='ko':
            v('.subtitle',f['filmTitle']['ko'])
            v('.left p',self.ko['descriptions'][i])
            v('.counter',self.ko['problems'][i])
            v('.left h2',self.ko['spellsList'][i])
        assert self.p.locator('#poster img').get_attribute('src')==data['videoBase']+f['stem']+'-'+lang+'.jpg'
        v('.folio');v('#poster')
        v('.measure',format(expected(i,self.s()['level'],not sealed),'g'))
    def finish(self):
        tag=self.tag
        print(tag,'HTTP failures',self.http)
        assert not self.http
        print(tag,'peak draws',self.s()['peak'])
        print(tag,'Korean punctuation',len(self.issues))
        print(tag,'console errors',len(self.errors),'uncaught',len(self.exceptions))
        assert not self.issues and not self.errors and not self.exceptions,(self.issues,self.errors,self.exceptions)
        assert all(not r.startswith('http') or r.startswith(url) for r in self.requests)
        assert url+'data_spellbooks_r3.json' in self.requests and url+'data_spellbooks.json' not in self.requests
        assert all('energy-storage-2' not in r for r in self.requests)
        self.ctx.close()
    def walk(self,condition):
        self.p.keyboard.down('w')
        self.wait(condition,26000)
        self.p.keyboard.up('w')
    def first(self,photos=False):
        self.mode("play")
        self.walk('s.z<71.9')
        self.k('e');self.mode('dialog')
        for i in range(7):
            if photos and i==4:self.shot('professor')
            self.k('e')
        self.mode('play')
        assert self.s()['met'] and self.s()['bookCount']==0
    def receive(self,i):
        self.mode('dialog')
        assert self.s()['bookCount']==i
        self.p.wait_for_function('document.querySelector(".conversation img")?.naturalWidth>0')
        self.visible('.conversation figcaption',self.s()['companion']['name'])
        h=next(h for h in self.helpers if h['region'] in (books[i]['region'],books[i]['id']))
        self.visible('.conversation figure small',h['roleKo'])
        assert self.p.locator('.conversation img').get_attribute('src')=='assets/art/faces.webp'
        assert self.p.locator('.conversation .cameo').get_attribute('data-model')==h['model']
        line=h['line'] if h.get('authorBook')==books[i]['id'] and h['line'] in ('author','writer') else 'normal'
        assert self.p.locator('.conversation p').text_content()==self.ko[line].format(role=h['roleKo'],name=h['name'],journal=books[i]['journal'])
        self.shot(f'helper{i+1}')
        if self.phone:self.click('next')
        else:self.k('e')
        self.mode('acquired')
        assert self.s()['books']==list(range(i+1))
        if self.tag=='pc':self.mode('book')
        elif self.phone:self.click('veil')
        else:self.k('e')
        self.check_book(i)
        self.shot(f'book{i+1}')
        if self.tag=='pc' and 'watch8b' in sys.argv:
            from r8bot import film
            watch=time.perf_counter()
            film(self,i)
            self.films=getattr(self,'films',0)+time.perf_counter()-watch
        if self.phone:self.click('close')
        else:self.k('e')
    def measure(self,place):
        fps,calls=self.p.evaluate("""() => new Promise(resolve=>{
          let start,count=0,peak=0
          function sample(t){
            if(!start)start=t
            else count++
            peak=Math.max(peak,__game.state().calls)
            if(t-start>=10000)resolve([count*1000/(t-start),peak])
            else requestAnimationFrame(sample)
          }
          requestAnimationFrame(sample)
        })""")
        print(f'{self.tag} {place} 10s {fps:.2f} fps draws {calls}')
        assert fps>=(30 if self.phone else 50)
def timing(browser):
    # Read state only. Input and portal menus are identical on the normal URL.
    g=Game(browser,'pc')
    g.films=0
    tag='B2' if 'watch8b' in sys.argv else 'botA6' if 'repeat8b' in sys.argv else 'botA5'
    if 'r9' in sys.argv:tag='r9'+os.environ.get('R9_RUN','A')
    p,k=g.p,g.k
    if 'r9' in sys.argv:p.evaluate(Path('test/r9trace.js').read_text(encoding='utf8'))
    if 'guardlog' in sys.argv:
        # Observe the rendered pose without overriding any input or simulation state.
        p.evaluate("""()=>{
          const log=window.guardTrace={frames:0,low:0,min:90,examples:[]}
          function read(){
            const g=__game.inspect(),p=g.p,f=g.hero?.frame
            if(g.mode==='play'&&p&&f&&!p.roll&&!p.slash&&!p.flash&&!f.hit&&!p.dead&&
               g.foes.some(e=>e.hp>0&&(e.x-p.x)**2+(e.z-p.z)**2<64)){
              const {chest:c,pelvis:h}=f.J
              const lean=Math.atan2(c.z-h.z,c.y-h.y)*180/Math.PI
              log.frames++;log.min=Math.min(log.min,lean)
              if(lean<10){
                log.low++
                if(log.examples.length<4)log.examples.push([+g.time.toFixed(3),lean,p.zone,p.guard,f.attack,p.cast,p.recovery,f.g.guard])
              }
            }
            if(g.mode!=='ending')requestAnimationFrame(read)
          }
          requestAnimationFrame(read)
        }""")
    if 'trace' in sys.argv:p.evaluate(Path('test/r8trace.js').read_text())
    g.shot('title',720)
    assert p.locator('.classic').get_attribute('href')==g.home
    start=time.perf_counter()
    rematch='rematch8b' in sys.argv
    if rematch:
        tag='rematch'
        data=Path('test/r8b_botA5_save3.json').read_text(encoding='utf8')
        p.evaluate("s=>localStorage.setItem('ppel.quest.v3',s)",data)
        p.reload();g.click('resume');g.mode('play')
    else:
        g.click('start');g.mode('intro');g.wait("s.playing==='newworld'");g.first(True);g.wait("s.playing==='field'")
        g.shot('village',225)
        g.walk('s.z<64.95')
        k('e');g.mode('travel');g.shot('map')
    last=time.perf_counter()
    print(f'village {last-start:.2f} s')
    for i,f in enumerate(books):
        if rematch and i!=3:continue
        if i:k('e');g.mode('travel')
        Path(f'test/r8b_{tag}_save{i}.json').write_text(p.evaluate("localStorage.getItem('ppel.quest.v3')"),encoding='utf8')
        assert p.locator('.compass button:disabled').count()==4-i
        k('e');g.wait(f's.zone==={i}&&s.mode==="play"')
        k('e');g.receive(i)
        assert g.s()['level']==1+2*i and g.s()['sword']==i
        if i==4:
            k('i');g.shot('bag');k('i')
        def approach(z):
            # Travel on foot between rolls. Start a roll only if the path
            # still has room to land before the next melee target.
            p.keyboard.down('w')
            while True:
                g.wait(f"s.z<{z+9}||(!s.slash&&!s.roll&&!s.immune&&!s.freeze&&!s.cast&&Math.cos(s.angle)<-.98)")
                if g.s()['z']<z+9:break
                k('Shift')
                g.wait('s.roll>0')
        approach(47)
        g.shot(f'{i+1}_before')
        for j in range(5):
            if j:approach(47-22*j)
            g.walk(f"Math.hypot(s.foes[{j}].x-s.x,s.foes[{j}].z-s.z)<3.24")
            if j==1 and not g.s()['rank']:
                k('1');g.mode('play')
            p.keyboard.down('j')
            g.wait(f's.defeated.length>{j}')
            p.keyboard.up('j')
        approach(-56)
        g.walk("s.mode==='dialog'")
        assert g.s()['level']==2+2*i
        begin=time.perf_counter()
        print(f"{f['id']} road {begin-last:.2f} s")
        k('e');g.mode('play')
        def fight():
            p.keyboard.down('j')
        fight()
        g.wait("s.foes.at(-1).state!=='idle'")
        g.wait(['s.oxide','s.forgot','s.mist','s.zones','s.cut'][i],18000)
        g.wait("s.playing==="+json.dumps('boss'))
        assert g.s()['companion'] and g.s()['bossHP']>0
        g.shot(f'attack{i+1}',520)
        cost=[8,12,10,14,0]
        def ready(st,j):
            return not st['cd'][j] and st['mp']>=cost[j] and (j!=4 or st['charge']>=1)
        if not g.s()['rank']:
            k(str(i+1))
            g.mode('play')
        while True:
            st=g.s()
            if st['mode']=='dialog':break
            assert time.perf_counter()-begin<110,st
            if st['mode']=='skill':g.mode('play');continue
            if i==1 and any(st['unsealed']) and not any(st[t] for t in ('roll','freeze','slow','immune','stagger')):
                # Roll past the empty flank while the shield faces the warning.
                b=st['foes'][-1]
                if b['wind']>.29 and math.hypot(b['x']-st['x'],b['z']-st['z'])<3.9:
                    p.keyboard.down('a');p.keyboard.down('w');k('Shift');p.keyboard.up('w');p.keyboard.up('a')
                    p.wait_for_timeout(50)
                    continue
            if i==2 and 'r9' in sys.argv:
                # Follow the real spirit after a blink and fight at sword range.
                boss=st['foes'][-1]
                chase=not st['roll'] and math.hypot(st['x']-boss['x'],st['z']-boss['z'])>1.45
                if chase:p.keyboard.down('w')
                else:p.keyboard.up('w')
            if i==3:
                boss=st['foes'][-1]
                dist=math.hypot(st['x']-boss['x'],st['z']-boss['z'])
                if boss['state']=='landed' or st['stagger'] or dist<5 or st['mp']<15:p.keyboard.down('j')
                else:p.keyboard.up('j')
            if st['rank'] and not st['roll'] and not st['freeze'] and (st['minions'] or st['held']>=8) and not (i in (1,2) and st['bossHP']<450 and not st['unsealed']):
                options=[i,3,0,2,1,4] if st['waves']==1 else [3,i,0,2,1,4]
                if not any(st['unsealed']) and i==3:
                    # Clear the second group before the next salvo reaches the last third.
                    options=[0,3] if st['waves']==2 and st['rank']==1 else [3]
                if not any(st['unsealed']) and i==2:options=[2] if not st['eye'] else []
                if not any(st['unsealed']) and i==1 and st['casts']:options=[]
                selected=next((j for j in options if j<=i and ready(st,j)),None)
                if selected is not None:
                    k(str(selected+1));g.mode('play')
                    continue
            if st.get('warnings') and not (st['roll'] or st['immune'] or st['slow'] or st['freeze']):
                warning=min(st['warnings'],key=lambda w:w['delay'])
                if warning['delay']<=.17 and (warning['type']!='leap' or st['hp']<68):
                    if i==1:p.keyboard.down('a');p.keyboard.down('w')
                    if i==3:
                        # Stay inside the 16 m ring when a backward roll would cross it.
                        yaw=p.evaluate('__game.inspect().yaw')
                        x,z=st['x'],st['z']+66
                        if math.hypot(x-4.95*math.sin(yaw),z-4.95*math.cos(yaw))>15.6:
                            key=['w','wd','d','ds','s','sa','a','aw'][round((yaw-math.atan2(-x,-z))*4/math.pi)%8]
                        else:key='s'
                        for direction in key:p.keyboard.down(direction)
                    k('Shift')
                    if i==1:p.keyboard.up('a');p.keyboard.up('w')
                    if i==3:
                        for direction in key:p.keyboard.up(direction)
                    p.wait_for_timeout(38)
                    continue
            if st['slow'] or st['freeze']:
                p.wait_for_timeout(40);continue
            if st['dead']:
                p.keyboard.up('j');g.wait('!s.dead')
                g.walk("s.mode==='dialog'");k('e');fight();continue
            if st['rank'] and i==2 and not st['roll'] and not st['eye'] and ready(st,2):
                k('3');g.mode('play');continue
            if st['rank'] or st['roll']:
                p.wait_for_timeout(30);continue
            if (i==2 or i>=3 and any(st['unsealed'])) and st['mp']>=20 and not st['eye'] and not st['cd'][2]:k('3')
            if st['mp']>=8 and not st['cd'][0] and (i==0 and (st['armorDown']<2 or st['oxide']) or i>0 and st['mp']>=28 and (i==4 or any(st['unsealed']))):k('1')
            if i==2 and 0<st['eye']<1.2 and st['mp']>=12 and not st['cd'][1]:k('2')
            if i==1 and st['forgot'] and st['mp']>=12 and not st['cd'][1]:k('2')
            if i==2 and st['mist'] and st['mp']>=10 and not st['cd'][2]:k('3')
            if i==3 and st['mp']<27 and not st['cd'][1] and st['mp']>=12:k('2')
            if i>=3 and st['mp']>=14 and not st['cd'][3]:k('4')
            if i==4 and st['charge']==1 and not st['cd'][4]:k('5')
            p.wait_for_timeout(55)
        if i==2 and 'r9' in sys.argv:p.keyboard.up('w')
        p.keyboard.up('j')
        end=time.perf_counter()
        if 'trace' in sys.argv:Path(f'test/r8b_{tag}_progress.json').write_text(json.dumps(p.evaluate("runTrace.battles")),encoding='utf8')
        if 'r9' in sys.argv:print('contacts',p.evaluate('r9'))
        print('waves',g.s()['waves'],'casts',g.s()['casts'],'hits',g.s()['hitsTaken'],'dodges',g.s()['perfectDodges'])
        assert g.s()['bossHP']==0 and g.s()['cleared']==i+1
        assert g.s()['waves']==3 and not g.s()['minions']
        assert g.s()['casts']
        print('largest release',max(c['cleared'] for c in g.s()['casts']))
        k('e');g.wait('s.restoring>0');g.wait("s.playing==='victory'")
        g.visible('#hint','해냈어요. 회로가 다시 이어졌어요.')

        g.wait('!s.restoring')
        g.shot('after')
        # The spirit may fall on the far side of the arena.
        for step in range(60):
            st=g.s()
            dx,dz=st['portal'][0]-st['x'],st['portal'][1]-st['z']
            if math.hypot(dx,dz)<4.4:break
            yaw=p.evaluate('__game.inspect().yaw')
            keys=['w','wd','d','ds','s','sa','a','aw'][round((yaw-math.atan2(dx,dz))*4/math.pi)%8]
            for key in keys:p.keyboard.down(key)
            p.wait_for_timeout(150)
            for key in keys:p.keyboard.up(key)
        if i<4:
            k('e');g.mode('dialog');k('e');g.mode('forge')
            if i==2:g.shot('mxene')
            g.mode('play');assert g.s()['sword']==i+1
        k('e');g.wait('s.zone===-1')
        now=time.perf_counter()
        print(f"{f['id']} {now-last:.2f} s including boss {end-begin:.2f} s level {g.s()['level']}")
        last=now
        if rematch:return g.finish()
        if 'trace' in sys.argv:
            from r8blog import capture
            capture(g,tag,i)
    Path(f'test/r8b_{tag}_gate.json').write_text(p.evaluate("localStorage.getItem('ppel.quest.v3')"),encoding='utf8')
    from r8bot import home
    duration,log=home(g)
    g.mode('dialog')
    for _ in range(4):k('e')
    g.mode('ending')
    g.shot('ending')
    p.screenshot(path=f'test/r8b_{tag}_ending.png',scale='css')
    g.visible('.ending .total','모은 마법력 '+('95.2' if tag.startswith('B') else '0.0'))
    assert p.locator('.ending a').first.get_attribute('href')==g.home
    p.wait_for_function("Array.from(document.querySelectorAll('.portraits img')).filter(i=>i.naturalWidth).length===7")
    g.click('continue');g.mode('farewell')
    now=time.perf_counter()
    st=g.s()
    if 'trace' in sys.argv:
        from r8log import record
        record(g,'8b_'+tag)
    if 'r9' in sys.argv:
        contact=p.evaluate('r9')
        print('contacts',contact)
        Path(f'test/{tag}_contacts.json').write_text(json.dumps(contact,indent=2))
    print(f"final return dialogue {now-last:.2f} s")
    print(f"total {now-start:.2f} s video panel {g.films:.2f} s excluding films {now-start-g.films:.2f} s game clock {st['elapsed']:.2f} s deaths {st['deaths']} hits {st['hitsTaken']} perfectDodges {st['perfectDodges']}")
    if 'guardlog' in sys.argv:
        trace=p.evaluate('window.guardTrace')
        print('combat inclination',trace)
        assert trace['frames']>0 and trace['low']==0
    assert st['perfectDodges']>0 and st['perfectDodges']==st['maxPerfectDodges']
    assert (all(st['unsealed']) if tag.startswith('B') else not any(st['unsealed'])) and st['finished'] and st['kills']==31 and st['level']==11
    assert len(set(r for r in g.requests if r.endswith('.mp4')))==(5 if tag.startswith('B') else 0)
    print(f"full scenes {st['cutSeconds']:.2f} s max combo {st['maxCombo']} chests {sum(st['chests'])} opened {len(st['opened'])}")
    assert all(st['shown']) and sum(st['chests'])==5 and st['materials']==1
    print('four smith upgrades used four extra materials, one left OK')
    assert all(x['full'] for x in st['scenes'])
    for scene in ['intro','skill','forge','arrival','contact']:
        events=[x['t'] for x in st['scenes'] if x['kind']==scene]
        print(f'{scene} full {len(events)} duration {sum(events):.2f} s')
        assert len(events)>=(5 if scene=='skill' else 4 if scene=='forge' else 1)
    print('five acquisitions and five restorations full OK')
    g.click('explore');g.mode('play')
    g.finish()
    assert st['deaths']==0 and (40<=duration<=60 if tag.startswith('B') else now-start<=430 and duration<=75)

def playback(browser):
    g=Game(browser,'film')
    p,k=g.p,g.k
    g.click('start');g.first()
    g.walk('s.z<64.95');k('e');g.mode('travel');k('e')
    g.wait('s.zone===0');k('e');g.receive(0)
    k('i');g.click('slot0');g.check_book(0)
    g.click('poster');g.mode('video');assert g.s()['paused'] and not g.s().get('playing')
    p.wait_for_function('film.currentTime>.55 && film.seekable.length && film.seekable.end(0)>film.duration-.15')
    clock=g.s()['elapsed']
    duration=p.evaluate('film.duration')
    p.evaluate('film.currentTime=film.duration-1.2')
    p.wait_for_function('film.ended',timeout=6000)
    assert g.s()['elapsed']==clock and not any(g.s()['unsealed'])
    print(f'film seek to {duration-1.2:.2f} s stayed sealed')
    g.click('close');g.wait("s.playing==='field'&&!s.paused");print('film music pause and resume OK');g.check_book(0);k('e');k('i');g.walk('s.z<60')
    def arrow(active):
        hp=g.s()['foes'][0]['hp']
        k('k')
        g.wait(f's.foes[0].hp<={hp-expected(0,1,active)}')
        n=hp-g.s()['foes'][0]['hp']
        assert n==expected(0,1,active)
        return n
    before=arrow(False)
    k('i');g.click('slot0');g.click('poster')
    p.wait_for_function('film.currentTime>.1')
    clock=g.s()['elapsed']
    assert p.evaluate("film.playbackRate===1 && film.currentTime<1")
    g.shot('playing')
    start=time.perf_counter()
    p.wait_for_function('film.ended',timeout=int(1000*duration+20000))
    elapsed=time.perf_counter()-start
    assert elapsed>duration-1 and g.s()['elapsed']==clock and g.s()['unsealed'][0]
    g.shot('unlocked',1460)
    g.visible('#unseal',format(books[0]['impactFactor'],'.1f'))
    g.click('close');g.check_book(0,sealed=False);g.click('close')
    g.visible('.total strong',format(books[0]['impactFactor'],'.1f'))
    g.click('close');g.wait('s.cd[0]===0')
    # Use a fresh target for the larger hit. Finish the wounded slime with a sword.
    g.walk('Math.hypot(s.foes[0].x-s.x,s.foes[0].z-s.z)<3.2')
    p.keyboard.down('j');g.wait('s.defeated.length===1');p.keyboard.up('j')
    g.walk('s.z<39')
    hp=g.s()['foes'][1]['hp']
    k('1');g.wait(f's.foes[1].hp<={hp-expected(0,1,True)}')
    after=hp-g.s()['foes'][1]['hp']
    assert after==expected(0,1,True)
    p.reload();g.click('resume');g.mode('play')
    assert g.s()['unsealed'][0] and g.s()['watched']
    k('i');g.visible('.total strong','21.8');g.shot('saved')
    print(f'film 1x {duration:.2f} s ended clock paused unlock saved arrow {before} to {after} expected {expected(0,1,True)}')
    g.finish()

def formulas(g):
    # Exercise the actual spell and damage handlers with isolated combatants.
    result=g.p.evaluate("""async()=>{
      const {cast,projectiles}=await import('./src/magic.js')
      const {player,stepPlayer}=await import('./src/player.js')
      const {damage,hurt,revive,advanceHits}=await import('./src/combat.js')
      const {loadSpellbooks,rarity,collectedPower}=await import('./src/items.js')
      const {gain}=await import('./src/player.js')
      const books=await loadSpellbooks(),noop=()=>{}
      const test={sound:{play:noop},ui:{float:noop,toast:noop,showPower:noop,hint:noop},
        fx:{ring:noop,lightning:noop,spark:noop,remove:noop,beam:noop},scene:{add:noop},world:{move:noop,blocks:[]},
        books,input:{keys:new Set(),reset:noop,x:0,y:0},yaw:Math.PI,s:{},time:0,commit:noop,enter:noop}
      const cases=[]
      for(const active of [false,true]){
        const vals=[],costs=[],cds=[]
        for(let i=0;i<5;i++){
          const p=test.p=player({level:10,books:[0,1,2,3,4],unsealed:Array(5).fill(active),hp:105,mp:94})
          const foe={hp:999,x:0,z:71,boss:true,seen:true}
          test.arrows=[];test.foes=[foe];test.hazards=[];p.charge=1
          for(let j=0;j<=200;j++){test.time=j/60;if(j===92)p.hp=62;stepPlayer(test,1/60)}
          cast(test,i)
          const count=test.arrows.length
          for(let j=0;j<100;j++){advanceHits(test,1/60);projectiles(test,1/60)}
          if(i===1)vals.push(p.hp-105)
          else if(i===2){
            vals.push(p.crit)
            if(p.eye!==8)throw Error('Eye duration')
            const random=Math.random
            try{Math.random=()=>.01;damage(test,foe,10,0)}finally{Math.random=random}
            if((999-foe.hp)!==(active?103:36))throw Error('Crit multiplier')
          }else if(i===3){
            if(count!==3)throw Error('Bolt count')
            vals.push((999-foe.hp)/3)
          }else vals.push(999-foe.hp)
          costs.push(94-p.mp);cds.push(p.cd[i])
        }
        cases.push({vals,costs,cds,total:collectedPower(test)})
      }
      const p=test.p=player({level:10,gold:73,hp:1,zone:3})
      hurt(test,10,0);revive(test,2)
      if(p.gold!==73||p.hp!==208||p.mp!==94||p.z!==66||p.zone!==3)throw Error('Revive')
      gain(test,10000)
      if(p.level!==12||[10,15,20].map(rarity).join()!=='rare,epic,legendary')throw Error('Cap or rarity')
      return cases
    }""")
    for active,case in enumerate(result):
        want=[expected(i,10,active) for i in range(5)]
        assert case['vals']==want and case['costs']==[8,0,10,14,0] and case['cds']==[.6,15,14,4,10]
        assert round(case['total'],1)==round(sum(b['impactFactor'] for b in books)*active,1)
        print(g.tag,'Lv 10','unsealed' if active else 'sealed',case['vals'],'expected',want,'IF',format(case['total'],'.1f'))
    print(g.tag,'MP cooldown crit x2 revive gold cap 12 OK')
    for line in g.p.evaluate("async()=> (await import('./test/battles.js')).checks()"):
        print(g.tag,line)

def quick(browser,phone,measure=True):
    g=Game(browser,'phone' if phone else 'fps')
    p,k,c=g.p,g.k,g.click
    formulas(g)
    if phone:g.shot('title',500)
    c('en');assert p.title()=='PPEL Quest'
    c('ko');c('guide');c('close');c('sound');c('sound')
    c('start');g.mode('play')
    if measure:g.measure('village')
    def tp(x,z):
        p.evaluate('([x,z])=>__game.teleport(x,z)',[x,z])
        p.wait_for_timeout(84)
    def use():
        if phone:c('use')
        else:k('e')
    def next_line():
        if phone:c('next')
        else:k('e')
    if phone:
        session=g.ctx.new_cdp_session(p)
        def touch(id,dy=0):
            box=p.locator('#'+id).bounding_box()
            x,y=box['x']+box['width']/2,box['y']+box['height']/2
            session.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y+dy}]})
        def release():session.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
        touch('stick',-40);g.wait('s.z<71.9');release()
    else:g.walk('s.z<71.9')
    use()
    for j in range(7):next_line()
    g.mode('play')
    assert g.s()['met'] and not g.s()['books']
    for x,z,key in [(-2.65,62.65,'guide'),(-1.92,74.7,'refill')]:
        tp(x,z+.48);use();g.mode('dialog')
        p.wait_for_function('document.querySelector(".conversation img")?.naturalWidth>0')
        g.visible('.conversation figcaption')
        g.visible('.conversation p','광장의 차원문' if key=='guide' else 'HP와 MP')
        next_line();g.mode('play')
    tp(0,64.63)
    for i,f in enumerate(books):
        use();g.mode('travel')
        c('zone'+str(i));g.wait(f's.zone==={i}')
        use();g.receive(i)
        if measure:g.measure(f['id'])
        assert p.locator('.spell:visible').count()==i+1
        if not phone:
            tp(0,56)
            g.shot(f'{i+1}_before',160)
        if i==4 and phone:
            tp(0,56)
            g.wait('Math.hypot(s.x-s.companion.x,s.z-s.companion.z)<3');g.shot('buttons',250)
            boxes=p.locator('#actions button:visible,#stick,#generator,#limit').evaluate_all('els=>els.map(e=>e.getBoundingClientRect().toJSON())')
            assert len(boxes)==11
            for j,a in enumerate(boxes):
                assert a['left']>=0 and a['top']>=0 and a['right']<=390 and a['bottom']<=844
                for other in boxes[:j]:
                    assert a['left']>=other['right'] or a['right']<=other['left'] or a['bottom']<=other['top'] or a['top']>=other['bottom'],(a,other)
        for j in range(5):
            e=g.s()['foes'][j]
            tp(e['x'],e['z']+2.51)
            if j==1 and phone:c('spell0');g.mode('play')
            if phone:touch('hit')
            else:p.keyboard.down('j')
            g.wait(f's.defeated.length>{j}')
            if phone:release()
            else:p.keyboard.up('j')
        if i==4 and phone:
            tp(0,-20)
            touch('stick',-53);g.wait('s.charge===1');release()
        tp(0,-62.2);g.mode('dialog')
        g.visible('.motive',g.ko['villains'][i])
        g.visible('.dialog p',g.ko['threat'][i])
        next_line();g.mode('play')
        g.wait(['s.oxide','s.forgot','s.mist','s.zones','s.cut'][i],18000)
        g.wait("s.playing==="+json.dumps('boss'))
        p.locator('#hint').wait_for(state='visible',timeout=2900)
        g.visible('#hint',g.ko['counter'][i])
        g.shot(f'attack{i+1}',640)
        if phone and i==4:
            c('spell4');g.wait('s.charge===0&&s.cut>0')
        if i==3:
            if phone:c('spell3')
            else:k('4')
            g.mode('play')
        g.wait('s.bossHP<'+str(p.evaluate("async i=>(await import('./src/data/regions.js')).regions[i].hp",i)),4500)
        g.wait('!s.slash&&!s.freeze')
        p.evaluate('__game.setBossHP(1)')
        boss=g.s()['foes'][-1]
        tp(boss['x'],boss['z']+2.4)
        if phone:c('hit')
        else:k('j')
        g.mode('dialog');g.visible('.dialog p',g.ko['defeat'][i]);next_line()
        g.wait('s.restoring>0')
        g.wait("s.playing==='victory'")
        if i==0 and phone:
            g.shot('recovery',2750);g.wait('!s.restoring')
        else:use()
        tp(*g.s()['portal'])
        if i<4:
            use();g.mode('dialog');next_line();g.mode('forge');k('Space');g.mode('play')
        use();g.wait('s.zone===-1')
    g.mode('dialog')
    for _ in range(3):next_line()
    g.visible('.dialog p',g.ko['needBook'])
    g.visible('.choiceBook',g.ko['spellsList'][0])
    c('readBook');g.check_book(0)
    c('close');c('goGate')
    g.mode('play')
    p.evaluate("""async()=>{const g=__game.inspect()
       g.sound.endBattle()
       ;(await import('./src/quests.js')).finish(g)
    }""")
    g.mode('dialog')
    for _ in range(4):next_line()
    g.mode('ending')
    p.wait_for_function("Array.from(document.querySelectorAll('.portraits img')).filter(i=>i.naturalWidth).length===7")
    assert p.locator('.portraits figcaption').count()==7
    assert p.locator('.portraits img').evaluate_all("els=>new Set(els.map(e=>e.offsetTop)).size")==(2 if phone else 1)
    g.visible('.credits')
    g.shot('ending')
    c('continue');g.mode('farewell');c('explore');g.mode('play');c('bag')
    assert p.locator('.slots button.known').count()==5
    g.visible('.total strong','0.0')
    for i,f in enumerate(books):g.visible(f'#slot{i} small',format(f['impactFactor'],'.1f'))
    if phone:g.shot('bag')
    c('close')
    p.goto(url+'?test=1&lang=en')
    c('resume');g.mode('play')
    assert g.s()['sword']==4 and g.s()['finished']
    c('bag')
    for i,f in enumerate(books):
        c('slot'+str(i));g.check_book(i,'en')
        c('poster');g.mode('video')
        assert p.locator('video').get_attribute('src')==data['videoBase']+f['stem']+'-en.mp4'
        assert p.locator('track').get_attribute('src')==data['videoBase']+f['stem']+'.en.vtt'
        clock=g.s()['elapsed']
        p.wait_for_function('film.currentTime>.1')
        assert g.s()['elapsed']==clock
        c('close');g.mode('book');c('close')
    c('close');k('Shift');g.wait('s.roll>0 && s.immune>0')
    k('Escape');g.mode('modal');k('Escape');g.mode('play')
    print(g.tag,'boss music 1 to 5 victory after each boss OK')
    print(g.tag,'5 portraits roles lines gifts boss dialogue tips and 7 credits OK')
    if phone:print('phone 11 controls and meter bounds no overlaps full charge cast during cut OK')
    print(g.tag,'five books KO EN posters DOI tracks resume OK')
    g.finish()

def main():
    server=subprocess.Popen([sys.executable,'test/serve.py',str(port)],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    try:
        for _ in range(140):
            if server.poll() is not None:raise RuntimeError('HTTP 8765 unavailable')
            try:
                with urllib.request.build_opener(urllib.request.ProxyHandler({})).open(url,timeout=.3) as r:
                    if r.status==200 and r.read()==(ROOT/'index.html').read_bytes():break
            except OSError:time.sleep(.1)
        else:raise RuntimeError('Game server did not return index.html')
        with sync_playwright() as p:
            opts=dict(args=['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11','--enable-webgl'])
            try:b=p.chromium.launch(**opts)
            except Error as e:
                print(e)
                b=p.chromium.launch(executable_path=r'C:\Program Files\Google\Chrome\Application\chrome.exe',**opts)
            print('Chromium',b.version)
            if 'regress' in sys.argv:
                import r6d,r6e,r6f
                for suite in (r6d,r6e,r6f):suite.ROOT=ROOT/'test'/'r8check'
                for folder in ('shots','.work'):(ROOT/'test'/'r8check'/folder).mkdir(parents=True,exist_ok=True)
            if 'oldviews' in sys.argv:
                print('Pre-edit measurements', (ROOT/'test/r8_iou_before.json').read_text(encoding='utf8'))
            if 'views' in sys.argv:
                from r8views import views
                g=Game(b,'views')
                views(g,False);g.finish()
            if 'r8' in sys.argv:
                from r8 import run
                run(Game,b)
            if len(sys.argv)==1 or 'r6' in sys.argv:
                from r6 import checks
                checks(Game,b)
            if 'r6c' in sys.argv or 'r7' in sys.argv:
                from r7 import capture
                capture(Game,b)
            if 'r6f' in sys.argv:
                from r6f import checks as special
                special(Game,b)
            if 'r6e' in sys.argv:
                from r6e import checks as rolls
                rolls(Game,b)
            if 'r6g' in sys.argv or 'r6h' in sys.argv:
                from r6g import run
                run(Game,b)
            if 'r6d' in sys.argv:
                from r6d import checks as movement
                movement(Game,b)
            if 'fallback' in sys.argv:
                from art import fallback
                fallback(Game,b)
            if 'art' in sys.argv:
                from art import capture
                capture(Game,b)
            for name in ['rules','shots','portrait','performance','mobileperf']:
                if len(sys.argv)==1 and name!='mobileperf' or name in sys.argv:
                    from checks import extra
                    extra(Game,b,name)
            if len(sys.argv)==1 or 'timing' in sys.argv:timing(b)
            if len(sys.argv)==1 or 'film' in sys.argv:playback(b)
            for mode in ('fps','phone'):
                if len(sys.argv)==1 or mode in sys.argv:quick(b,mode=='phone','fast' not in sys.argv)
            t=b.new_page();initial_files=set()
            t.on('request',lambda r:initial_files.add(r.url[len(url):] or 'index.html') if r.url.startswith(url) else None)
            t.goto(url);t.wait_for_selector('#start')
            assert not any('music/' in f or 'assets/art/' in f or 'assets/models/' in f for f in initial_files)
            print('initial music, models and artwork requests 0')
            gpu=t.evaluate("""()=>{const g=document.querySelector('canvas').getContext('webgl2')
              return g.getParameter(g.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)}""")
            print(gpu)
            assert t.evaluate('typeof window.__game')=='undefined'
            print('normal URL test API absent')
            b.close()
            size=source.stat().st_size+(ROOT/'index.html').stat().st_size+sum(f.stat().st_size for d in ['vendor','src','assets/models','assets/sfx'] for f in (ROOT/d).rglob('*') if f.is_file())
            archived=['hero','sage','smith','helper']+['fellow'+str(i) for i in range(7)]
            old=sum((ROOT/'assets/models'/(n+'.glb')).stat().st_size for n in archived if (ROOT/'assets/models'/(n+'.glb')).is_file())
            size-=old
            media_cast=sum(f.stat().st_size for f in (ROOT/'assets/art/cast').iterdir() if f.is_file())
            size+=media_cast
            print('cast including coordinates',media_cast,'archived GLB excluded',old)
            initial=sum((ROOT/f).stat().st_size for f in initial_files)
            print('initial bytes',initial);assert initial<=4500000
            media=sum((ROOT/data['videoBase']/(f['stem']+suffix)).stat().st_size
                      for f in books for lang in ('ko','en') for suffix in ('-'+lang+'.jpg','.'+lang+'.vtt'))
            media+=sum(f.stat().st_size for f in (ROOT/'assets/helpers').glob('*.jpg'))
            media+=sum(f.stat().st_size for f in (ROOT/'assets/music').glob('*.mp3'))
            webp=list((ROOT/'assets/art').glob('*.webp'))
            art_size=sum(f.stat().st_size for f in webp)
            print('artwork WebP',len(webp),'bytes',art_size,'source PNG excluded')
            media+=art_size
            print('total bytes without MP4',size+media,'with archived models',size+media+old)
            assert size+media+old<=18000000
            print('PASS')
    finally:
        server.terminate()
        server.wait(timeout=5)
if __name__=='__main__':main()
