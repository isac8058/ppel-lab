from r8shots import sheet,snap,arena
from r8 import start
from pathlib import Path
import sys,json
from PIL import ImageStat

def render(g,script,arg=None,delay=100):
    g.p.evaluate('async arg=>{const g=__game.inspect(),p=g.p,b=g.boss;'+script+'}',arg)
    return snap(g,delay)
def average(im):
    return [round(x,2) for x in ImageStat.Stat(im).mean[:3]]
def studio(g):
    g.p.evaluate("""async()=>{
        window.gallery=await import('./test/r8stage.js')
        window.fx8=await import('./test/r8step.js')
        window.seals8=await import('./src/seals.js')
    }""")
def dimensions(g):
    return g.p.evaluate("""async()=>{
      const T=await import('three'),g=__game.inspect(),b=g.boss
      g.scene.updateMatrixWorld(true)
      g.cam.updateMatrixWorld(true)
      function bounds(body){
         const v=new T.Vector3()
         let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity
         body.traverseVisible(o=>{
           if(!o.isMesh||o.name==='Outline')return
           const pos=o.geometry.attributes.position
           for(let j=0;j<pos.count;j++){
             v.fromBufferAttribute(pos,j).applyMatrix4(o.matrixWorld).project(g.cam)
             let x=innerWidth*(1+v.x)/2,y=innerHeight*(1-v.y)/2
             left=Math.min(left,x);right=Math.max(right,x)
             top=Math.min(top,y);bottom=Math.max(bottom,y)
           }
         })
         return {left,top,right,bottom,width:right-left,height:bottom-top,pct:100*(right-left)/innerWidth}
      }
      const result={scale:b.actor.root.scale.x,distance:Math.hypot(g.p.x-b.x,g.p.z-b.z),bounds:bounds(b.actor.body)}
      if(b.kind==='golem'){
        result.shield=bounds(b.actor.body.getObjectByName('golemArmL'))
        result.hero=bounds(g.hero.root)
      }
      return result
    }""")
def phone(g):
    studio(g)
    p=g.p
    arena(g,1)
    pictures=[]
    log=[]
    def take(ids,ms=360):
        pictures.append(snap(g,ms))
        result=p.evaluate("""ids=>{
          const g=__game.inspect(),m=g.hero.root
          const rect=id=>{
            let e=document.getElementById(id),r=e.getBoundingClientRect()
            if(e.hidden||r.width===0||r.height===0)throw Error(id+' hidden')
            return [r.left,r.top,r.right,r.bottom]
          }
          const head=m.position.clone();head.y+=2.45
          head.applyMatrix4(g.scene.matrixWorld).project(g.cam)
          const target=Math.min(innerHeight*(1-head.y)/2,rect('limit')[1])
          return {target,bar:rect('boss'),msg:ids.map(rect)}
        }""",ids)
        print(result)
        for a in result['msg']:
            assert a[3]<result['target'] and a[1]>result['bar'][3] and a[0]>=0 and a[2]<=390
        log.append(result)
    take(['introBoss'],590)
    p.evaluate('__game.final()')
    p.wait_for_function("document.getElementById('spell0').classList.contains('lit')")
    take(['hint'],360)
    p.evaluate("""()=>{const g=__game.inspect();gallery.scene(g,0,0);g.p.unsealed[0]=false
      gallery.scene(g,0,1);gallery.scene(g,0,2)}""")
    take(['notice','hint'],360)
    sheet('phone',pictures,3,390)
    p.evaluate("""()=>{let g=__game.inspect();gallery.scene(g,1,0);g.mode='play'}""")
    g.k('1')
    take(['notice'],245)
    Path('test/r8b_phone.json').write_text(json.dumps(log,indent=2))
    g.finish()
def capture(Game,browser):
    if 'onlyphone' in sys.argv:return phone(start(Game,browser,True))
    g=start(Game,browser);p=g.p
    studio(g)
    stats={}
    for i,key in enumerate(['king','golem','mist','wraith','tyrant']):
        arena(g,i)
        first=render(g,"gallery.scene(g,arg,0);p.z=-56;b.x=0;b.z=-66;gallery.paint(g)",i)
        stats[key]=dict(rgb=average(first))
        if i in (1,3):
            view=render(g,"gallery.scene(g,arg,0);p.z=arg===1?-62:-54;b.x=0;b.z=-66;gallery.paint(g)",i)
            stats[key].update(dimensions(g))
            print(key,stats[key])
            box=stats[key]['bounds']
            assert box['top']>0 and box['bottom']<720 and box['left']>0 and box['right']<1280
            if i==1:
                assert all(stats[key]['shield'][d]>stats[key]['hero'][d] for d in ('width','height'))
            else:assert box['pct']>=20 and abs(stats[key]['distance']-12)<.01
            frames=[view]
            picks=[1,4,10] if i==1 else [2,7,11]
            for j in range(1,12):
                p.evaluate('([i,j])=>gallery.scene(__game.inspect(),i,j)',[i,j])
                if j in picks:frames.append(snap(g,110))
            sheet(key,frames,2,880)
    p.evaluate("""async()=>{
      const g=__game.inspect()
      await g.actor.prepare({cleared:5,sword:4},g.books)
      Object.assign(g.p,{zone:-1,cleared:5,met:true,level:11,sword:4,books:[0,1,2,3,4],opened:[0,1,2,3,4],hp:220,mp:100,unsealed:[],shown:[true,true,true,true,true]})
      g.mode='play';g.enter(-1);seals8.introduction(g)
    }""")
    for _ in range(3):g.k('e')
    g.visible('#readBook');g.visible('#goGate')
    p.wait_for_function("document.getElementById('dodgeTip').hidden")
    sealed=[snap(g,380)]
    g.click('readBook');g.check_book(0)
    g.click('close');g.click('goGate');g.mode('play')
    p.evaluate('__game.final()')
    shots=[];views=[]
    for i in range(5):
        shots.append(render(g,'gallery.scene(g,arg,0)',i))
        if i in (0,3):
            views.append(render(g,"p.z=-56;b.x=0;b.z=-66;gallery.paint(g)"))
            lit=p.evaluate("__game.inspect().arena.lamps.filter(l=>l.gem.material.color.r+l.gem.material.color.g+l.gem.material.color.b>1).length")
            print('lit',lit);assert lit==i
    stats['decay']=dict(rgb=average(views[0]))
    print(stats)
    Path('test/r8b_visual.json').write_text(json.dumps(stats,indent=2))
    sheet('arena',views,1,1240,['신세계의 문   ·   산화 인장','세 인장을 깬 뒤   ·   잡음 인장'])
    sheet('final_seals',shots,1,970,[n+' 인장' for n in g.ko['seals']])
    for bonus in [False,True]:
        im=render(g,"gallery.scene(g,0,0);p.unsealed=Array(5).fill(arg);gallery.scene(g,0,1);gallery.scene(g,0,2)",bonus,410)
        sealed.append(im)
    sheet('sealed',sealed,1,1050,['현자의 제안','봉인 상태로 인장 파괴','영상 시청 후 인장 파괴'])
    render(g,"gallery.scene(g,5,0);p.z=-57;gallery.paint(g)")
    frames=[]
    for j in range(6):
        frames.append(render(g,'gallery.kill(g,arg)',j))
    sheet('final_kill',frames,2,860)
    g.finish()
    phone(start(Game,browser,True))
