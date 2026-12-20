from r9 import main,Game,start
import json
from pathlib import Path
def run(browser):
    g=start(Game,browser)
    p=g.p
    p.evaluate("""async()=>{
      const g=__game.inspect()
      g.mode='review'
      await Promise.all([0,1,2,3,4].map(i=>g.actor.forLand(i,g.books)))
    }""")
    for tag,fn in [('rig','verify'),('posture','measure'),('motion','measure')]:
        a=p.evaluate("async()=> (await import('./test/"+tag+".js'))."+fn+"(__game.inspect(),true)")
        Path("test/r10b_"+tag+".json").write_text(json.dumps(a,indent=2))
        print(tag,str(a)[:1800])
    g.finish()
if __name__=='__main__':main(run)
