import {updateEnemies} from '../src/enemies.js'
import {projectiles} from '../src/magic.js'
import {advanceHits} from '../src/combat.js'

export function advance(g,t){
 while(t>0){
   const d=Math.min(t,1/60)
   g.time+=d;g.shock=Math.max(0,g.shock-d);g.red=Math.max(0,g.red-d)
   g.p.slash=Math.max(0,g.p.slash-d)
   g.p.cast=Math.max(0,g.p.cast-d)
   g.boss.flash=Math.max(0,g.boss.flash-d)
   projectiles(g,d);advanceHits(g,d);updateEnemies(g,d);g.fx.step(d);t-=d
 }
}
