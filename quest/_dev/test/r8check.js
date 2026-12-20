import {damage,attack,resolveSwing,advanceHits,roll,effects} from '../src/combat.js'
import {updateEnemies,populate,waves} from '../src/enemies.js'
import {gate,introduction,missing,sealTick,sealUp,illusions,drawOrder,segment} from '../src/seals.js'
import {cast,projectiles,spells} from '../src/magic.js'
import {player,stepPlayer} from '../src/player.js'
import {regions,dist} from '../src/data/regions.js'
import {chargeTime} from '../src/special.js'
import * as T from 'three'

export async function verify(live){
 const out=[],noop=()=>{}
 function check(x,msg){if(!x)throw Error(msg)}
 const books=[0,1,2,3,4]
 function area(zone,stage){
   const duel=stage!=null
   const p=player({x:0,z:-63,zone,level:11,stage:7,sword:4,mp:100,hp:220,books,defeated:books,duel,
     cleared:duel?5:zone,seals:stage,order:books,unsealed:books.map(()=>true),shown:books.map(()=>true)})
   const scene=new T.Group()
   const g={mode:'play',foes:[],p,scene,time:0,s:live.s,books:live.books,arrows:[],hazards:[],hits:[],fx:effects(scene),
     sound:{play:noop,clear:noop,endBattle:noop},input:{keys:new Set(),reset:noop,x:0,y:0},
     ui:{hint:noop,float:noop,toast:noop,showPower:noop,say:noop,impacts:noop,together:noop,dialog:(_,lines)=>g.lines=lines},
     actor:()=>({root:new T.Group(),pose:noop}),world:{blocks:[],move(o,x,z){o.x+=x;o.z+=z}},yaw:Math.PI,
     resolveSwing:()=>resolveSwing(g),attack:()=>attack(g),commit:noop}
   populate(g);g.boss.seen=true
   return g
 }
 {
   const g=area(0),b=g.boss
   b.timer=0;updateEnemies(g,0);updateEnemies(g,1.1)
   const pos={...b}
   for(let i=0;i<90;i++){damage(g,b,1,0);updateEnemies(g,1/60)}
   check(dist(b,pos)===0&&b.state==='stuck'&&!b.squash,'heavy')
   out.push('Embedded movement 0 m')
 }
 {
   const g=area(1),b=g.boss,before=b.hp
   damage(g,b,100,Math.PI)
   const front=before-b.hp
   damage(g,b,100,0)
   check(front===25&&before-b.hp-front===100,'guard')
   b.timer=0;updateEnemies(g,0);updateEnemies(g,.8)
   const hp=b.hp;damage(g,b,100,Math.PI)
   check(b.state==='exposed'&&hp-b.hp===100,'open shield')
   out.push('Shield front 25 rear 100 lowered 100')
 }
 {
   const g=area(2),b=g.boss,hp=b.hp
   illusions(g,b,2);damage(g,b.copies[0],200,0)
   check(!b.copies[0].hp&&b.hp===hp,'clone')
   b.blink=.01
   const prev={...b};updateEnemies(g,.01)
   check(dist(prev,b)>7.95&&dist(prev,b)<12.05,'teleport')
   out.push('Clone damage 0 and blink '+dist(prev,b).toFixed(2))
 }
 {
   const g=area(3),b=g.boss
   let sum=0
   for(let j=0;j<720;j++){g.time+=1/60;updateEnemies(g,1/60);sum+=dist(g.p,b)}
   check(sum/720>9,'range')
   out.push('Stationary target 12 s range '+(sum/720).toFixed(2))
 }
 {
   const g=area(4),b=g.boss;b.timer=0
   updateEnemies(g,0);updateEnemies(g,.21);roll(g)
   check(b.stagger===1.5&&g.p.perfect,'speed dodge')
   out.push('Perfect dodge stagger 1.5')
 }
 {
   for(const zone of [3,4]){
     const g=area(zone),b=g.boss,steps=[]
     b.timer=0
     let prior
     for(let j=0;j<360;j++){
       g.time+=1/60
       updateEnemies(g,1/60)
       if(b.attack!==prior){steps.push(g.time);prior=b.attack}
       if(b.state===(zone===3?'landed':'rest'))break
     }
     check(steps.length===3&&b.timer===(zone===3?2:1.2),'burst pattern')
     out.push(b.kind+' uninterrupted '+steps.map(t=>t.toFixed(2)).join(' ')+' rest '+b.timer)
   }
 }
 let matrix=[]
 for(const seal of books){
   let row=''
   for(const i of books){
     const g=area(4,seal),b=g.boss,p=g.p
     const full=b.hp
     p.charge=1
     cast(g,i)
     if(seal===3&&i===3)check(g.arrows.length===3,'missiles')
     for(let j=0;j<120;j++)projectiles(g,1/60)
     const opened=b.open===6
     check(opened===(seal===i),'pair '+seal+' '+i)
     check(full-b.hp===(opened?segment*.125:0),'bonus damage '+i)
     row+=opened?1:0
     if(!opened){
       const hp=b.hp;damage(g,b,1e6,0,'magic',3)
       check(b.hp===hp,'special leakage')
     }else{
       sealTick(g,b,6.01)
       check(b.seal===i&&!b.open&&p.mp>=spells[i].mp&&!p.cd[i],'refresh')
     }
   }
   matrix.push(row)
   const g=area(4,seal)
   const full=g.boss.hp
   let nudges=0
   g.ui.say=(h,t)=>{if(t===g.s.watchBoost)nudges++}
   g.p.unsealed[seal]=false
   g.ui.dialog=(_,lines,done)=>done()
   g.ui.offer=(i,open)=>{g.offered=i;open()}
   g.ui.book=i=>g.read=i
   g.enterDuel=()=>g.entered=true
   introduction(g)
   gate(g)
   check(g.entered&&g.read===seal&&g.offered===seal&&missing(g.p)===seal,'gate '+seal)
   for(let k=0;k<2;k++){
     g.p.charge=1;cast(g,seal)
     for(let j=0;j<120;j++)projectiles(g,1/60)
     check(g.boss.open===6&&g.boss.hp===full,'zero IF spell '+seal)
     sealTick(g,g.boss,6.01)
   }
   check(nudges===1,'one tip per game')
   for(const wrong of books.filter(j=>j!==seal)){
     g.p.unsealed[wrong]=false
     cast(g,wrong)
     check(!g.boss.open&&g.boss.hp===full,'sealed wrong spell')
   }
 }
 out.push('25 casts '+matrix.join(' ')+' bonus 150, sealed spells bonus 0 and gate 5/5, one tip on repeat')
 const g=area(4,0),hp=g.boss.hp
 g.input.keys.add('KeyJ')
 for(let j=0;j<3600;j++){
   const dt=1/60
   g.time+=dt;g.freeze=Math.max(0,(g.freeze||0)-dt)
   if(!g.freeze){stepPlayer(g,dt);updateEnemies(g,dt)}
   g.fx.step(dt)
 }
 check(g.boss.hp===hp&&!g.p.dead,'sword')
 out.push('60 s sword only '+hp+' to '+g.boss.hp)
 const retry=area(4,2)
 retry.p.charge=1;cast(retry,2);damage(retry,retry.boss,1e6,0)
 check(retry.p.seals===3&&retry.boss.hp===segment*3,'no overflow')
 populate(retry)
 check(retry.boss.seal===3&&retry.boss.hp===segment*3,'checkpoint')
 out.push('Checkpoint 3 and no spill damage')
 return out
}
