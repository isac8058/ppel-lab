"""Same gallery camera and renderer as r6. Comparison sheets use the archived screenshots."""
from pathlib import Path
import json,sys,struct
from checks import stage
from r6 import close_view

root=Path(__file__).resolve().parents[1]
shots=root/'shots'
names=['hero','sage','smith','helper']+['fellow'+str(i) for i in range(7)]

def validate():
    for name in names:
        path=root/'assets/models'/(name+'.glb')
        data=path.read_bytes()
        length=struct.unpack_from('<I',data,12)[0]
        doc=json.loads(data[20:20+length])
        primitives=[p for mesh in doc['meshes'] for p in mesh['primitives']]
        triangles=sum(doc['accessors'][p['indices']]['count']//3 for p in primitives)
        print('GLB',name,triangles,len(data))
        assert len(data)<=900000 and 12000<=triangles<=20000
        assert all('NORMAL' in p['attributes'] for p in primitives)
    face=(root/'assets/art/faces.webp').read_bytes()
    assert face[:4]==b'RIFF' and face[8:12]==b'WEBP' and len(face)<=256000

def boards(browser,only=False):
    page=browser.new_page()
    # Local HTML layout avoids loading any of the source images into the game.
    def board(tag,entries,w,h,n):
        page.set_viewport_size({'width':w*n,'height':h*((len(entries)+n-1)//n)})
        cards=[]
        for title,file in entries:
            cards.append(f'<article><header>{title}</header><img src="{file.as_uri()}"></article>')
        balance='article:nth-last-child(-n+2){transform:translateX(50%)}' if tag=='concepts' else ''
        html=f"""<!doctype html><meta charset=utf-8><style>
        body{{margin:0;background:#e8eef3;display:grid;grid-template-columns:repeat({n},1fr)}}
        article{{width:{w-12}px;height:{h-12}px;margin:6px;background:white;overflow:hidden;border-radius:12px}}
        header{{height:40px;line-height:40px;font-family:Malgun Gothic,sans-serif;font-weight:700;
        font-size:18px;letter-spacing:1px;color:white;padding-left:20px;background:#28425b}}
        article:nth-child(even) header{{background:#216a73}}
        img{{display:block;width:100%;height:{h-52}px;object-fit:contain}}{balance}</style>"""
        path=root/'.work'/'r6c_sheet.html'
        path.write_text(html+''.join(cards),encoding='utf8')
        page.goto(path.as_uri())
        page.evaluate('Promise.all(Array.from(document.images,i=>i.decode()))')
        page.screenshot(path=str(shots/('r6c_'+tag+'.png')))
    board('concepts',[(label,root/'art_src/r6/gen'/(key+'.png')) for label,key in zip(
        ['용사','현자','대장장이','안내 헬퍼','에너지','마을 안내','바이오센서','AI','벚꽃','메모리','잉크 보급'],names)],780,505,3)
    if not only:
        for tag,w,h in [('hero',1440,660),('team',1610,390)]:
            board('compare_'+tag,[(label,shots/(v+'_'+tag+'.png')) for label,v in [('6회차','r6'),('6c 새 모델','r6c')]],w+12,h+52,2)
        board('vs_sheet',[('용사 설정 그림',root/'art_src/r6/gem_hero_sheet.jpg'),('게임 모델',shots/'r6c_hero.png')],1380,820,2)
    page.close()

def check_poses(g):
    sample=g.p.evaluate("""()=>{
       const g=__game.inspect(),a=g.actor('hero'),j=a.joint
       const p={x:0,z:0,angle:0,sword:0}
       function sample(t,state={}){
         a.pose({...p,...state},t)
         const uv=j.Face.material.map.offset
         return [Math.round(uv.x*2)+2*(2-Math.round(uv.y*3)),j.Cape.rotation.x,j.Hair.rotation.x]
       }
       return [sample(.4),sample(.4,{smile:true}),sample(.4,{cast:.3}),sample(.4,{flash:.1}),
         sample(3.91),sample(4.07),sample(7.76),sample(7.96),sample(.4,{walk:1.4})]
    }""")
    assert [s[0] for s in sample]==[0,1,2,3,4,0,4,0,0],sample
    assert abs(sample[8][1]-sample[0][1])>.2 and abs(sample[8][2]-sample[0][2])>.01,sample
    print('pose UV, two blinks, hair and cape OK')

def capture(Game,b):
    for phone in (False,True):
        g=Game(b,'phone' if phone else 'desktop')
        p=g.p
        def save(tag):
            p.screenshot(path=str(shots/f'r6c_{tag}.png'),scale='css')
            g.punctuation(p.locator('body').inner_text())
        g.click('start');g.mode('intro');g.k('Enter');g.mode('play')
        assert p.evaluate('()=>__game.inspect().hero.joint.Face.material.map.image.width===512&&__game.inspect().hero.joint.Face.material.map.image.height===512')
        if 'preview' not in sys.argv:
            prefix='phone_' if phone else 'pc_'
            p.wait_for_timeout(650)
            save(prefix+'village')
            close_view(p)
            stage(g,2)
            p.evaluate("""()=>{const g=__game.inspect(),e=g.foes[0]
               __game.teleport(e.x,e.z+(g.mobile?1.9:2.54),Math.PI);g.manual=g.time;g.yaw=Math.PI+(g.mobile?2.645:2.54);g.pitch=g.mobile?.085:.295
               g.companion.wait=4;e.timer=.7;g.display.reset()}""")
            g.wait("s.foes[0].state==='ready'&&s.foes[0].timer<.39")
            save(prefix+'battle')
            hp=g.s()['foes'][0]['hp']
            g.k('j')
            g.wait(f's.foes[0].hp<{hp}')
            p.wait_for_timeout(248)
            save(prefix+'swing')
        if not phone:
            stage(g,4)
            check_poses(g)
            for tag,w,h in [('hero',1440,660),('faces',1500,310),('team',1610,390),
                            ('mentors',1050,660),('guide',1200,600),('motion',2100,380),
                            ('back',1610,390),('blades',1440,650)]:
                p.set_viewport_size(dict(width=w,height=h))
                p.wait_for_timeout(140)
                p.evaluate("""async tag=>{
                   const g=__game.inspect()
                   g.display.reset()
                   ;(await import('./test/gallery.js')).gallery(g,tag)
                }""",tag)
                save(tag)
        g.finish()
        if 'preview' in sys.argv:break
    if 'preview' not in sys.argv:
        boards(b)
        validate()

if __name__=='__main__':
    import os
    from playwright.sync_api import sync_playwright
    os.environ['TMP']=os.environ['TEMP']=str(root/'.work')
    with sync_playwright() as p:
        b=p.chromium.launch()
        boards(b,True)
        b.close()
