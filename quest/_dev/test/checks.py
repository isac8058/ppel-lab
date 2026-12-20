from pathlib import Path
import time,hashlib
ROOT=Path(__file__).resolve().parents[1]
def extra(Game,browser,name):
    if name=='mobileperf':
        benchmark(Game,browser,True)
        return
    if name=='performance':
        for phone in [False,True]:benchmark(Game,browser,phone)
        return
    if name=='portrait':
        mobile(Game,browser)
        return
    g=Game(browser,name)
    p,k=g.p,g.k
    if name=='rules':
        for s in p.evaluate("async()=> (await import('./test/rules.js')).rules()"):print(s)
        g.click('start');g.mode('intro');k('Space');g.mode('play')
        k('Escape');g.mode('modal')
        assert g.s()['settings']==dict(music=.45,sfx=.8,muted=False,shake=True,quality=0)
        for slider,val in [('music',.27),('sfx',.63)]:
            p.locator('#'+slider).fill(str(val))
        g.click('shake');p.select_option('#quality','2')
        assert g.s()['quality']==3
        g.click('go');g.click('sound');p.reload();p.wait_for_selector('#resume')
        assert g.s()['settings']==dict(music=.27,sfx=.63,muted=True,shake=False,quality=2)
        print('settings volume mute shake and quality saved OK')
        g.click('resume');g.mode('play')
        stage(g,0)
        p.evaluate('''()=>{const g=__game.inspect(),p=g.p,e=g.foes[0]
            p.z=e.z+2.3;p.x=e.x;e.hp=800;e.timer=2;p.angle=Math.PI
            g.attack()}''')
        out=p.evaluate("""()=>new Promise(resolve=>{
          let first
          function begin(){
            if(!__game.state().freeze)return requestAnimationFrame(begin)
            first=__game.state()
            read()
          }
          let n=0,ok=true
          function read(){
            const s=__game.state()
            if(s.freeze<=0)return resolve([n,ok])
            if(s.elapsed!==first.elapsed||s.time!==first.time||s.foes.some((v,i)=>v.x!==first.foes[i].x||v.z!==first.foes[i].z))ok=false
            n++;requestAnimationFrame(read)
          }
          begin()
        })""")
        assert out[0]>=2 and out[1],out
        print('hit stop simulation clock elapsed clock all enemy positions unchanged',out[0],'samples OK')
        k('1');g.mode('skill');p.mouse.click(245,245);g.mode('play');assert g.s()['shown'][0]
        g.wait('s.cd[0]===0');k('1');assert g.s()['mode']=='play'
        print('pointer skip casts spell once second use instant OK')
        print('blade GLB hashes',*[hashlib.sha256(f.read_bytes()).hexdigest()[:12] for f in sorted((ROOT/'assets/models').glob('sword*.glb'))])
        assert len({f.read_bytes() for f in (ROOT/'assets/models').glob('sword*.glb')})==5
        g.finish()
    else:shots(g)

def stage(g,i):
    g.p.evaluate("""i=>{
      const g=__game.inspect(),p=g.p
      Object.assign(p,{zone:-1,met:true,sword:i,cleared:i,level:2*i+2,hp:100+12*(2*i+1),mp:46+12*i,books:Array.from({length:i+1},(_,j)=>j),special:0,charge:1,cd:[0,0,0,0,0],defeated:[],hints:{hello:true,sealed:true}})
      g.freeze=0;g.slow=0;g.finishing=null;g.enter(i)
    }""",i)
    g.mode('play')
    g.wait(f's.blade==={i}')

def shot(g,label):
    g.p.screenshot(path=str(ROOT/'.work/r7'/f'r6_{label}.png'),scale='css')
    g.punctuation(g.p.locator('body').inner_text())

def shots(g):
    p,k=g.p,g.k
    g.click('start');g.mode('intro')
    g.wait("s.playing==='newworld'")
    g.wait('s.sceneProgress>.115');shot(g,'intro1')
    g.wait('s.sceneProgress>.405');shot(g,'intro2')
    g.wait('s.sceneProgress>.76');shot(g,'intro3')
    g.mode('play');g.wait("s.playing==='field'")
    for i in range(5):
        stage(g,i)
        p.evaluate('__game.teleport(0,37)')
        p.wait_for_timeout(240);shot(g,f'land{i+1}')
        if not i:
            p.evaluate('__game.teleport(0,-44)')
            p.wait_for_timeout(240);shot(g,'wall')
        p.evaluate("""()=>{const g=__game.inspect(),p=g.p
           p.x=0;p.z=29;p.special=0;p.charge=1;g.companion.wait=10
           const e=g.foes[1];e.hp=e.max=330;e.x=0;e.z=26.2;e.timer=3
        }""")
        k(str(i+1));g.mode('skill')
        g.wait('s.sceneProgress>.495');shot(g,f'skill{i+1}')
        g.mode('play');p.wait_for_timeout(239);shot(g,f'burst{i+1}')
        if i==0:
            p.wait_for_timeout(920)
            for j in range(2):
                p.evaluate("""j=>{const g=__game.inspect(),e=g.foes[1]
                  e.z=g.p.z-2.25;e.x=g.p.x;e.timer=3;g.p.perfect=!!j;g.p.combo=j?2:0;g.p.chain=.55
                }""",j)
                k('j');p.wait_for_timeout(151);shot(g,'hit'+str(j+1));p.wait_for_timeout(700)
            p.evaluate("""async()=>{const g=__game.inspect();(await import('./src/combat.js')).hurt(g,7,0)}""")
            p.wait_for_timeout(36);shot(g,'hurt')
        if i<4:
            p.evaluate("""()=>{const g=__game.inspect();g.p.ores[g.p.sword]=true;g.p.materials=1}""")
            p.evaluate("""async()=> (await import('./src/items.js')).forge(__game.inspect())""")
            g.mode('forge')
            if i==0:
                g.wait('s.sceneProgress>.16');shot(g,'forge0')
            g.wait('s.sceneProgress>.902');shot(g,'forge'+str(i+1))
            g.mode('play');assert g.s()['blade']==i+1 and g.s()['materials']==0
            assert g.s()['scenes'][-1]['full'] and g.s()['scenes'][-1]['t']<=3
        print('land',i+1,'model sword'+str(i),'first skill and burst OK')
    p.evaluate("""async()=>{const g=__game.inspect()
      Object.assign(g.p,{cleared:5,maxCombo:42,elapsed:362,opened:[0,1,2,3,4]})
      g.sound.endBattle();g.enter(-1);(await import('./src/quests.js')).finish(g)
    }""")
    g.mode('arrival');g.wait('s.sceneProgress>.36');shot(g,'arrival1')
    g.wait('s.sceneProgress>.85');shot(g,'arrival2')
    g.mode('dialog');k('e');k('e');k('e');k('e');g.mode('ending')
    g.wait("s.playing==='newworld'")
    shot(g,'fps_ending')
    with p.expect_download() as dl:g.click('download')
    assert dl.value.path().read_bytes()[:8]==bytes.fromhex('89504e470d0a1a0a')
    g.click('continue');g.mode('farewell')
    address=p.evaluate("async()=> (await import('./src/config.js')).config.contactEmail.address")
    assert p.locator('.email a').get_attribute('href')=='mailto:'+address
    shot(g,'contact')
    p.evaluate("Object.defineProperty(navigator,'clipboard',{value:{writeText:async value=>window.copied=value}})")
    g.click('copy')
    assert p.evaluate('window.copied')==address
    print('certificate PNG and contact link copy handler OK')
    g.finish()

def benchmark(Game,browser,phone):
    g=Game(browser,'phone' if phone else 'desktop')
    p=g.p
    g.click('start');g.mode('intro');g.k('Enter')
    if phone:g.ctx.new_cdp_session(p).send('Emulation.setCPUThrottlingRate',{'rate':4})
    stage(g,0)
    p.evaluate("""()=>{const g=__game.inspect();g.p.defeated=[0,1,2,3,4];g.commit()
      g.p.z=-62;g.p.hp=112;g.boss.hp=g.boss.max=9000;g.display.reset()}""")
    g.mode('dialog');g.k('e');g.mode('play');p.keyboard.down('j')
    metrics=p.evaluate("""()=>new Promise(resolve=>{
       const g=__game.inspect(),t0=performance.now(),levels=new Set()
       let n=0,peak=0
       function frame(){
         n++;peak=Math.max(peak,g.calls);levels.add(g.display.level)
         const dt=performance.now()-t0
         if(dt>=30000)resolve([n*1000/dt,peak,[...levels],g.display.pixelRatio,g.p.maxCombo])
         else requestAnimationFrame(frame)
       }
       requestAnimationFrame(frame)
    })""")
    p.keyboard.up('j')
    fps,peak,levels,ratio,combo=metrics
    print(g.tag,'30 s combat CPU',4 if phone else 1,f'fps {fps:.2f} peak draws {peak} auto {levels} ratio {ratio:.2f} combo {combo}')
    assert fps>=(45 if phone else 55) and combo>=10
    g.finish()
def mobile(Game,browser):
    g=Game(browser,'phone')
    p,k=g.p,g.k
    g.click('start');g.mode('intro');g.wait('s.sceneProgress>.39');shot(g,'phone_intro')
    p.touchscreen.tap(88,400);g.mode('play')
    stage(g,4);p.evaluate('__game.teleport(0,56)')
    p.wait_for_timeout(200);shot(g,'phone_field')
    p.evaluate('''()=>{const g=__game.inspect()
      g.p.defeated=[0,1,2,3,4];g.p.special=1;g.p.z=-62.2;g.commit()}''')
    g.mode('dialog');g.click('next')
    g.wait("s.playing==='boss'")
    p.wait_for_timeout(1650);shot(g,'phone_boss')
    g.click('spell4');g.mode('skill')
    g.wait('s.sceneProgress>.51');shot(g,'phone_skill')
    g.mode('play')
    g.wait('s.special<1')
    p.evaluate("""async()=>{const g=__game.inspect()
      Object.assign(g.p,{cleared:5,maxCombo:42,elapsed:362,opened:[0,1,2,3,4]})
      g.sound.endBattle();g.enter(-1);(await import('./src/quests.js')).finish(g)
    }""")
    g.mode('arrival');p.touchscreen.tap(100,440)
    for _ in range(4):g.click('next')
    g.mode('ending');g.visible('.credits');g.visible('#certificate')
    p.wait_for_function("Array.from(document.querySelectorAll('.portraits img')).filter(i=>i.naturalWidth).length===7")
    shot(g,'phone_ending')
    g.click('close');g.mode('contact');p.touchscreen.tap(116,548);g.mode('farewell')
    g.visible('.email a');shot(g,'phone_contact')
    g.click('explore');g.mode('play')
    g.click('menu');shot(g,'phone_settings');g.click('go')
    g.finish()
