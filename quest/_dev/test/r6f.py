from checks import ROOT,stage
import sys

def save(g,name):
    g.p.screenshot(path=str(ROOT/'shots'/('r6f_'+name+'.png')),scale='css')
    g.punctuation(g.p.locator('body').inner_text())

def compare(g):
    p=g.p
    p.set_viewport_size(dict(width=1500,height=578))
    p.evaluate("""async()=>{
      const g=__game.inspect(),{charge,chargeTime}=await import('./src/special.js')
      g.mode='review'
      const row=document.createElement('div')
      row.style='display:flex;position:fixed;inset:0;background:#0b142a;align-items:center;z-index:300'
      document.body.append(row)
      g.p.special=g.p.held=0
      g.ui.setup()
      const hud=document.getElementById('hud')
      hud.hidden=false
      for(let i=0;i<3;i++){
        if(i)chargeTime(g,8)
        else charge(g,20)
        g.ui.tick()
        if(hud.dataset.rank!==String(i+1)||hud.querySelector('#spell0 .stars').textContent!=='★'.repeat(i+1))throw Error('Wrong stars')
        const cell=document.createElement('div')
        cell.style='position:relative;width:500px;height:100%;background:radial-gradient(ellipse at 50% 44%,'+['#503929','#542633','#3f215d'][i]+',#0b1c30 65%);border-right:1px solid #a4d8ca38'
        row.append(cell)
        const sample=hud.cloneNode(false)
        sample.style='position:absolute;overflow:visible'
        cell.append(sample)
        for(const id of ['limit','actions']){
          const elem=document.getElementById(id).cloneNode(true)
          for(const b of elem.querySelectorAll('button'))if(b.id!=='spell0')b.remove()
          elem.style='position:absolute;left:50%;bottom:auto;right:auto;transform:translate(-50%,-50%) scale('+(id==='limit'?1.94:3.3)+');top:'+(id==='limit'?447:249)+'px'
          sample.append(elem)
        }
        const header=document.createElement('div')
        header.style='position:absolute;width:100%;top:39px;text-align:center;color:#fff6c9;font:bold 28px Malgun Gothic'
        header.textContent=(i+1)+'단계  ·  '+(8+2*i)+'타'
        cell.append(header)
      }
      for(const a of row.getAnimations({subtree:true})){a.pause();a.currentTime=487}
    }""")
    save(g,'charge')

def arena(g):
    p=g.p
    stage(g,0)
    p.evaluate("""()=>{
       const g=__game.inspect()
       g.p.defeated=[0,1,2,3,4]
       g.commit();g.enter(0,true)
       __game.teleport(0,-57.3)
       g.p.special=1;g.p.held=16
       g.companion.wait=20
    }""")
    g.mode('dialog');g.click('next');g.mode('play')
    p.evaluate("""()=>{
       const g=__game.inspect()
       g.pitch=g.mobile?.68:.52
       g.boss.timer=6
    }""")
    g.wait("s.minions===4")
    g.visible('#adds','졸개 4')
    p.wait_for_timeout(556)
    save(g,g.tag+'_minions')
    if g.phone:g.click('spell0')
    else:g.k('1')
    g.mode('skill');g.mode('play')
    g.wait("s.minions===0&&s.casts.length===1")
    g.visible('#together','4마리 한꺼번에')
    g.visible('#beats b','12 HIT')
    assert g.s()['casts'][0]['cleared']==4
    p.wait_for_timeout(168)
    save(g,g.tag+'_clear')
    assert p.evaluate("""()=>{
      const boxes=[...document.querySelectorAll('#beats b,#beats span,#together')].map(e=>e.getBoundingClientRect())
      return boxes.length===14&&boxes.every((a,i)=>a.left>=0&&a.right<=innerWidth&&boxes.slice(0,i).every(b=>a.right<=b.left||a.left>=b.right||a.top>=b.bottom||a.bottom<=b.top))
    }""")
    print(g.tag,'minions, 12 impacts, 4 cleared, text bounds OK')

def crowded(Game,browser):
    # Stress only. The unassisted timing run uses the normal keyboard path.
    g=Game(browser,'phone')
    p=g.p
    p.goto(p.url.replace('lang=ko','lang=en'))
    g.click('start');g.mode('intro');g.k('Enter');g.mode('play')
    g.ctx.new_cdp_session(p).send('Emulation.setCPUThrottlingRate',{'rate':4})
    stage(g,4)
    p.evaluate('''()=>{
      const g=__game.inspect()
      g.p.defeated=[0,1,2,3,4];g.p.special=1;g.p.held=16;g.commit()
      g.enter(4,true)
      __game.teleport(0,-60)
      g.companion.wait=60
    }''')
    g.mode('dialog');g.click('next');g.mode('play')
    p.evaluate('''()=>{
      const g=__game.inspect()
      g.p.immune=60;g.boss.hp=.64*g.boss.max
      g.boss.timer=30
    }''')
    g.wait('s.minions===8')
    g.visible('#adds','Minions 8')
    g.wait('s.rank===3')
    assert p.locator('#actions .stars').all_text_contents()==['★★★']*5
    assert p.evaluate('''()=>{
       const meter=document.querySelector('#generator').getBoundingClientRect()
       return document.querySelector('#limit').getBoundingClientRect().bottom < meter.top &&
         [...document.querySelectorAll('#actions .stars')].every(star=>star.getBoundingClientRect().top>meter.bottom)
    }''')
    p.screenshot(path=str(ROOT/'.work/r6f_crowd.png'),scale='css')
    stats=p.evaluate('''()=>new Promise(done=>{
      const t=performance.now(),g=__game.inspect()
      let frames=0,least=8,maxCalls=0
      function run(){
        const dt=performance.now()-t
        least=Math.min(least,g.foes.filter(e=>e.minion&&e.hp>0).length)
        maxCalls=Math.max(maxCalls,g.calls)
        frames++
        if(dt<10000)requestAnimationFrame(run)
        else done([frames*1000/dt,least,maxCalls])
      }
      requestAnimationFrame(run)
    })''')
    print('Eight minions CPU 4 fps %.2f, min count %d, peak draws %d'%tuple(stats))
    assert stats[1]==8
    g.click('spell4');g.mode('skill');g.mode('play')
    g.wait('s.minions===0&&s.casts.length===1')
    g.visible('#together','8 at once')
    g.visible('#beats b','12 HIT')
    g.visible('#adds','Minions 0')
    p.wait_for_timeout(200)
    p.screenshot(path=str(ROOT/'.work/r6f_eight.png'),scale='css')
    assert g.s()['casts'][0]['cleared']==8
    g.finish()

def checks(Game,browser):
    if 'crowd' in sys.argv:return crowded(Game,browser)
    for phone in (False,True):
        g=Game(browser,'phone' if phone else 'pc')
        g.click('start');g.mode('intro');g.k('Enter');g.mode('play')
        if not phone:
            for result in g.p.evaluate("async()=>(await import('./test/special.js')).checkSpecial()"):print(result)
        arena(g)
        if not phone:compare(g)
        g.finish()
