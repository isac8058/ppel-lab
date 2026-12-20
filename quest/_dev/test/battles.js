// Isolated combat using the same handlers as active play. No timing run imports this module.
import * as T from 'three'
import {damage,effects,advanceHits} from '../src/combat.js'
import {cast,projectiles,spells,value} from '../src/magic.js'
import {player,stepPlayer,power,maxHP,maxMP} from '../src/player.js'
import {loadSpellbooks} from '../src/items.js'
import {populate,updateEnemies} from '../src/enemies.js'
import {accompany,station} from '../src/companions.js'
import {interact,quest} from '../src/quests.js'
import {regions,dist} from '../src/data/regions.js'
import {strings} from '../src/data/strings.js'
import {helpers} from '../src/data/helpers.js'

export async function checks(){
 const books=await loadSpellbooks(),result=[],noop=()=>{}
 function eq(name,got,want){
   if(typeof got==='number'&&Math.abs(got-want)<.00001||got===want)return
   throw Error(name+' expected '+want+' got '+got)
 }
 function setup(zone){
   const p=player({met:true,zone,level:10,hp:155,mp:60,stage:7,books:[0,1,2,3,4],z:-62.7,defeated:[0,1,2,3,4]})
   const scene=new T.Group()
   const g={p,scene,fx:effects(scene),s:strings.ko,books,time:0,mode:'play',foes:[],arrows:[],hazards:[],
     sound:{play:noop},ui:{hint:noop,toast:noop,float:noop,showPower:noop,say:noop,dialog:(who,text,next)=>next(),play:noop},
     actor:()=>({root:new T.Group(),pose:noop}),commit:()=>{p.stage=quest(p)},
     world:{blocks:[],move(o,x,z){o.x+=x;o.z+=z}},
     input:{keys:new Set(),x:0,y:0},yaw:Math.PI}
   populate(g);station(g)
   if(g.boss){g.boss.seen=true;g.boss.timer=0}
   return g
 }
 function frame(g,seconds){
   for(let j=0;j<Math.round(seconds*60);j++){
     g.time+=1/60;stepPlayer(g,1/60);updateEnemies(g,1/60);g.fx.step(1/60)
   }
 }
 function trigger(g){
   updateEnemies(g,0)
   const h=g.hazards[0]
   eq('warning',h.type,regions[g.p.zone].attacks[0])
   eq('delay',h.delay===[1.1,.79,.53,.67,.35][g.p.zone],true)
   while(!h.fired&&h.delay>0)updateEnemies(g,1/60)
   g.boss.timer=30
   // Start duration checks at the impact frame.
   eq('fired',h.fired,true)
 }
 function hit(g,source='sword'){
   const prev=g.boss.hp
   damage(g,g.boss,100,0,source)
   return prev-g.boss.hp
 }
 function shoot(g,i){
   const prev=g.boss.hp
   cast(g,i)
   for(let j=0;j<100;j++){advanceHits(g,1/60);projectiles(g,1/60)}
   return prev-g.boss.hp
 }
 {
   const g=setup(0),p=g.p
   eq('armor',hit(g),30)
   trigger(g);eq('oxide',p.oxide,5);eq('combined',hit(g),22.5)
   frame(g,1.03);eq('tick',p.hp,139.5)
   cast(g,0);eq('cure',p.oxide,0);eq('before impact',hit(g),45)
   for(let j=0;j<24;j++)projectiles(g,1/60)
   eq('duration',g.boss.stripped,6);eq('without armor',hit(g),150)
   g.boss.state='idle';frame(g,5.95);eq('still off',hit(g),100)
   frame(g,.1);eq('armor returns',hit(g),30)
   const other=setup(0);trigger(other);frame(other,5.06)
   eq('5 ticks',other.p.hp,131.5);eq('ends',other.p.oxide,0)
   result.push('armor 100 to 30, with oxidation and lodged bonus 22.5, HP loss 2 x 5 cure on cast armor off 6s then 30 OK')
 }
 {
   const g=setup(1),p=g.p
   p.eye=8;p.crit=39.5;p.mp=36
   for(let i=0;i<192;i++){
     g.time+=1/60;stepPlayer(g,1/60)
     if(i===70)p.hp=85
   }
   const saved=p.history[0]
   eq('age',g.time-saved.time>=3&&g.time-saved.time<3.02,true)
   const mp=p.mp
   trigger(g)
   eq('MP wave',p.mp,mp/2);eq('buff cleared',p.eye+p.crit,0)
   const after=p.mp;p.mp=11;cast(g,1);eq('insufficient',p.cd[1],0)
   p.mp=after;cast(g,1)
   for(const k of ['hp','mp','eye','crit'])eq('rewind '+k,p[k],saved[k])
   eq('MP required',spells[1].mp,12)
   result.push('oblivion MP '+mp.toFixed(2)+' to '+after.toFixed(2)+' rewind 3s HP '+p.hp+' MP '+p.mp.toFixed(2)+' buff restored OK')
 }
 {
   const g=setup(2)
   trigger(g);eq('attack reveal',hit(g),100);frame(g,1.51);eq('mist',hit(g),25)
   cast(g,2);updateEnemies(g,0)
   eq('reveal',g.boss.weak,true);eq('revealed',hit(g),100)
   result.push('mist 100 to 25 sensing weak spot 100 OK')
 }
 {
   const g=setup(3)
   trigger(g)
   eq('arrow',shoot(g,0),13);eq('sword unchanged',hit(g),100)
   eq('raw bolt',value(g,3),25);eq('bolt',shoot(g,3),75*6.2);eq('cleared',g.hazards.length,0)
   eq('restored',hit(g,'magic'),100)
   const active=setup(3)
   active.p.unsealed[3]=true;trigger(active)
   eq('antenna',shoot(active,3),3*value(active,3)*3.6)
   result.push('noise arrow 26 to 13 bolts 25 x 3 x 6.2 field cleared, unlocked antenna x 3.6 OK')
 }
 {
   const g=setup(4),p=g.p
   p.mp=0;cast(g,4);eq('empty',p.cd[4],0)
   // Charge on a clear lane beside the boss.
   g.input.keys.add('KeyD')
   for(let j=0;j<361;j++){g.time+=1/60;stepPlayer(g,1/60)}
   eq('charge',p.charge,1)
   g.input.keys.clear();p.x=0;p.z=-62.7;p.mp=0
   trigger(g);eq('power cut',p.cut,6)
   const before=g.boss.hp
   cast(g,4);for(let j=0;j<60;j++)advanceHits(g,1/60)
   eq('lightning',before-g.boss.hp,40);eq('spent',p.charge,0)
   p.roll=.45;frame(g,.2);eq('roll charges',p.charge>0,true)
   frame(g,5.8);eq('MP paused',p.mp,0)
   frame(g,.1);eq('MP resumes',p.mp,.18)
   result.push('power cut 6s MP 0 lightning 40 walk 6s roll charges regen resumes OK')
 }
 {
   const g=setup(-1)
   for(const h of g.locals){
     Object.assign(g.p,{x:h.x,z:h.z,hp:10,mp:1})
     interact(g)
     eq('village HP',g.p.hp,h.data.line==='refill'?maxHP(g.p):10)
     eq('village MP',g.p.mp,h.data.line==='refill'?maxMP(g.p):1)
   }
   eq('village helpers',g.locals.length,2)
 }
 for(let zone=0;zone<books.length;zone++){
   const g=setup(zone),p=g.p,h=g.companion,b=g.boss
   p.books=[];p.z=66;p.stage=2;p.defeated=[];p.hp=39;p.level=1
   station(g);let learned=-1,dialog=''
   g.ui.acquired=i=>learned=i
   g.ui.dialog=(who,lines,next)=>{dialog=lines[0];next()}
   interact(g);eq('gift',learned,zone)
   eq('helper name',dialog.includes(h.data.name),true)
   eq('author',dialog.includes('제1저자로 쓴 '+books[zone].journal),[2,4].includes(zone))
   p.hp=40;accompany(g,.01);eq('threshold',p.hp,40)
   p.hp=39;accompany(g,.01);eq('heal',p.hp,69)
   p.hp=30;accompany(g,.01);eq('once',p.hp,30)
   const z=h.z
   for(let i=0;i<120;i++){p.z-=.086;accompany(g,1/60)}
   eq('follow',z-h.z>8&&dist(h,p)<3,true)
   const target={x:p.x,z:p.z-2,hp:100}
   g.foes=[target];accompany(g,.05)
   eq('helper damage',100-target.hp,power(p)*.4)
   g.foes=[b];p.z=b.z+3;h.wait=0
   // Arrival outside the camera is followed by a run to assisting range.
   for(let i=0;i<180&&b.hp===b.max;i++)accompany(g,1/60)
   eq('helper boss damage '+[zone,h.x,h.z,b.x,b.z,dist(h,b),h.vx,h.vz],b.max-b.hp,power(p)*.4*(zone===1?.25:1))
   station(g);accompany(g,.05);eq('no reset',p.hp,30)
 }
 eq('roster',helpers.length,7)
 result.push('5 helpers gift follow damage 3.6 of 9 on mobs and bosses heal 39 to 69 once per region OK')
 result.push('2 village helpers directions and full HP MP OK')
 return result
}
