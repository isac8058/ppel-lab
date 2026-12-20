"""Visual checks for the five optional WebP assets."""
from checks import stage, ROOT


def snap(g, name, review=False):
    folder = '.work/r7'
    g.p.screenshot(path=str(ROOT/folder/f'r6_art_{name}.png'), scale='css')
    g.punctuation(g.p.locator('body').inner_text())


def capture(Game, browser):
    for phone in (False, True):
        g = Game(browser, 'phone' if phone else 'desktop')
        p = g.p
        assert not any('/assets/art/' in r for r in g.requests)
        g.click('start')
        g.mode('intro')
        for threshold, name in [(.16,'intro_lab'),(.681,'intro_sky')]:
            g.wait(f's.sceneProgress>{threshold}')
            snap(g, ('phone_' if phone else '') + name, phone)
        g.mode('play')
        assert len({r for r in g.requests if '/assets/art/' in r and '/cast/' not in r}) == 3
        for i in ([4] if phone else range(5)):
            stage(g,i)
            p.wait_for_function("['manga_hero','grimoire_page'].every(k=>__game.inspect().director.art(k).naturalWidth>0)")
            if i == 0 or phone:
                p.evaluate('i=>__game.inspect().ui.book(i)',i)
                g.check_book(i)
                g.visible('.folio.illustrated')
                snap(g,'phone_book' if phone else 'book',phone)
                g.click('close')
                g.mode('play')
            g.k(str(i+1))
            g.mode('skill')
            g.wait('s.sceneProgress>.485')
            snap(g,'phone_skill' if phone else f'skill{i+1}')
            g.mode('play')
        p.evaluate("""async()=>{const g=__game.inspect()
          Object.assign(g.p,{cleared:5,maxCombo:42,elapsed:362,opened:[0,1,2,3,4]})
          g.sound.endBattle();g.enter(-1);(await import('./src/quests.js')).finish(g)
        }""")
        g.mode('arrival')
        g.k('Enter')
        g.mode('dialog')
        for _ in range(4):g.click('next')
        g.mode('ending')
        g.visible('#certificate')
        p.wait_for_function("Array.from(document.querySelectorAll('.portraits img')).filter(i=>i.naturalWidth).length===7")
        paths=[r.split('/assets/art/')[1] for r in g.requests if '/assets/art/' in r]
        assert set(paths)=={f.name for f in (ROOT/'assets/art').glob('*.webp')}|{'cast/'+f.name for f in (ROOT/'assets/art/cast').iterdir()},paths
        assert p.evaluate("""async()=>Object.keys((await import('./src/config.js')).config.art).every(k=>{
          const im=__game.inspect().director.art(k)
          return im.complete&&im.naturalWidth>0
        })""")
        p.evaluate("""async()=>{
          const g=__game.inspect(),doc=document.documentElement,initial=doc.lang
          const {certificate}=await import('./src/certificate.js')
          const {strings}=await import('./src/data/strings.js')
          try{
            for(const lang of ['ko','en']){
              const paper=document.createElement('canvas'),c=paper.getContext('2d'),labels=[]
              doc.lang=lang
              c.fillText=function(text,x,y,max){
                const {a,d,e,f}=c.getTransform(),m=this.measureText(text)
                const w=Math.min(m.width,max)*a/2
                labels.push({text:String(text),x:x*a+e,y:y*d+f,w,
                  top:y*d+f-m.actualBoundingBoxAscent,bottom:y*d+f+m.actualBoundingBoxDescent})
              }
              certificate({s:strings[lang],director:g.director,p:{...g.p,maxPerfectDodges:123}},paper)
              const row=labels.find(t=>/^(Perfect dodges|완벽 회피) +123$/.test(t.text))
              if(!row||labels.some(t=>t!==row&&Math.abs(t.x-row.x)<t.w+row.w&&
                 t.bottom>row.top&&t.top<row.bottom))throw Error('Dodge row collision '+lang)
            }
          }finally{doc.lang=initial}
        }""")
        print(g.tag,'KO EN certificate dodge row clear')
        snap(g,'phone_certificate' if phone else 'certificate')
        with p.expect_download() as dl:g.click('download')
        assert dl.value.path().read_bytes()[:8] == bytes.fromhex('89504e470d0a1a0a')
        g.click('continue')
        g.mode('farewell')
        g.visible('.email a')
        g.visible('#copy')
        snap(g,'phone_contact' if phone else 'contact',phone)
        print(g.tag,'initial art 0, intro 2 and faces, all 6 ready, book and certificate PNG OK')
        g.finish()


def fallback(Game, browser):
    # Delay all five requests, then repeat with undecodable WebP responses.
    for late in (True,False):
        tag='late' if late else 'invalid'
        g=Game(browser,tag)
        p=g.p
        held={}
        def intercept(route):
            if late:
                held[route.request.url.rsplit('/',1)[1]]=route
            else:
                route.fulfill(status=200,content_type='image/webp',body=b'invalid')
        p.route('**/assets/art/*.webp',lambda r:r.continue_() if r.request.url.endswith('faces.webp') else intercept(r))
        g.click('start')
        g.mode('intro')
        g.wait('s.sceneProgress>.12')
        snap(g,tag+'_lab',True)
        g.wait('s.sceneProgress>.67')
        snap(g,tag+'_town',True)
        g.mode('play')
        stage(g,4)
        p.evaluate('__game.inspect().ui.book(4)')
        g.check_book(4)
        assert p.locator('.folio.illustrated').count()==0
        snap(g,tag+'_paper',True)
        if late:
            assert len(held)==5
            held.pop('grimoire_page.webp').continue_()
            p.wait_for_selector('.folio.illustrated')
        g.click('close')
        g.mode('play')
        g.k('5')
        g.mode('skill')
        g.wait('s.sceneProgress>.5')
        snap(g,tag+'_skill',True)
        g.mode('play')
        p.evaluate("""async()=>{const g=__game.inspect()
            g.p.cleared=5;g.sound.endBattle();g.enter(-1);(await import('./src/quests.js')).finish(g)
        }""")
        g.mode('arrival')
        g.k('Space')
        g.mode('dialog')
        for _ in range(4):g.k('e')
        g.mode('ending')
        g.visible('#certificate')
        snap(g,tag+'_certificate',True)
        before=p.locator('#certificate').evaluate('c=>c.toDataURL()')
        if late:
            held.pop('cert_paper.webp').continue_()
            p.wait_for_function("before=>document.querySelector('#certificate').toDataURL()!==before",arg=before)
        g.click('continue')
        g.mode('farewell')
        g.visible('.email a')
        snap(g,tag+'_contact',True)
        for route in held.values():route.continue_()
        if late:
            p.wait_for_function("""async()=>Object.keys((await import('./src/config.js')).config.art)
                .every(k=>__game.inspect().director.art(k).naturalWidth>0)""")
        else:
            assert p.evaluate("""async()=>Object.keys((await import('./src/config.js')).config.art)
                .every(k=>{const img=__game.inspect().director.art(k);return img.complete&&!img.naturalWidth})""")
        print(tag,'art fallback all 5 OK')
        g.finish()
