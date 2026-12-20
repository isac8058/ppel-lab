import * as T from 'three'
import {rank,chargeTime,minions} from '../src/special.js'
import {populate,updateEnemies,waves} from '../src/enemies.js'
import {damage,advanceHits,effects,roll} from '../src/combat.js'
import {cast,value} from '../src/magic.js'
import {player} from '../src/player.js'
import {regions,dist} from '../src/data/regions.js'
import {strings} from '../src/data/strings.js'

const noop=()=>{}
function eq(actual,want,key){
 if(actual!==want&&!(Math.abs(actual-want)<1e-6))throw Error(key+' got '+actual+' expected '+want)
}
function arena(zone){
 const p=player({zone,x:0,z:-63,books:[0,1,2,3,4],defeated:[0,1,2,3,4],mp:90,hp:70,stage:7,charge:1})
 const scene=new T.Group()
 const g={scene,p,fx:effects(scene),mode:'play',time:0,foes:[],arrows:[],hazards:[],chimes:0,cleared:[],scores:[],
   actor:()=>({root:new T.Group(),pose:noop}),world:{move(o,x,z){o.x+=x;o.z+=z}},
   sound:{play:(key,v,r,who)=>{if(key==='chime'){eq(who,undefined,'centred');g.chimes++}}},
   s:strings.ko,ui:{showPower:noop,toast:noop,hint:noop,float:noop,impacts:(hit,n)=>g.scores.push(n),together:n=>g.cleared.push(n)},
   input:{keys:new Set(),x:0,y:0},commit:noop}
 populate(g)
 Object.assign(g.boss,{timer:60,seen:true})
 return g
}

export function checkSpecial(){
 const notes=[]
 {
   const g=arena(0),{p,boss}=g
   boss.seen=false;chargeTime(g,20);eq(p.special,0,'outside combat')
   boss.seen=true
   chargeTime(g,19.5);eq(p.special,.975,'combat rate')
   damage(g,boss,1,0);eq(rank(p),1,'bonus')
   chargeTime(g,7.999);eq(rank(p),1,'before eight')
   damage(g,boss,1,0);eq(rank(p),1,'no boost when full')
   chargeTime(g,.001);eq(rank(p),2,'eight')
   chargeTime(g,7.999);eq(rank(p),2,'before sixteen')
   chargeTime(g,.001);eq(rank(p),3,'sixteen')
   chargeTime(g,60);eq(rank(p),3,'cap');eq(g.chimes,1,'single chime')
   p.special=p.held=0
   for(let i=0;i<1200;i++)chargeTime(g,1/60)
   eq(rank(p),1,'twenty seconds');eq(g.chimes,2,'second fill')
   p.special=.375;boss.seen=false
   g.ui.dialog=noop;updateEnemies(g,.016);eq(p.special,.375,'enter with meter')
   notes.push('20 s charge, bonus 0.5 s, hold 8 and 16 s, one centred chime, carry OK')
 }
 for(let zone=0;zone<5;zone++){
   const g=arena(zone),b=g.boss,p=g.p
   waves(g,2.999);eq(minions(g).length,0,'before 3')
   waves(g,.001);eq(minions(g).length,4,'first')
   updateEnemies(g,.48)
   for(const e of minions(g)){
     eq(dist(e,b),4.35,'ring')
     eq(e.hp,regions[zone].mobs[0].hp*.46,'minion HP')
     eq(e.actor.root.scale.x,.75,'scale')
   }
   b.hp=.661*b.max;waves(g,.1);eq(b.waves,1,'before 66')
   b.hp=.66*b.max;waves(g,.1);eq(minions(g).length,8,'second')
   b.hp=.33*b.max;waves(g,.1);eq(b.waves,2,'queue at cap')
   for(const e of minions(g).slice(0,4))damage(g,e,9999,0)
   eq(p.kills,0,'no road credit');eq(p.xp,0,'no XP');eq(p.defeated.length,5,'quest count')
   waves(g,.03);eq(minions(g).length,8,'third');eq(b.waves,3,'33')
   waves(g,10);eq(b.waves,3,'no repeats')
   damage(g,b,99999,0)
   eq(minions(g).length,0,'boss death');eq(p.cleared,zone+1,'exit')
   eq(g.hazards.length,0,'warnings cleared')
   const dodge=arena(zone)
   waves(dodge,3)
   const e=minions(dodge)[0]
   Object.assign(e,{x:0,z:-64.1,rise:0,timer:0})
   updateEnemies(dodge,0)
   eq(e.state,'ready','red warning')
   eq(dodge.hazards[0].mesh.material.color.getHex(),0xff132e,'warning color')
   updateEnemies(dodge,e.timer-.14)
   roll(dodge);eq(dodge.p.perfectDodges,1,'perfect');eq(dodge.p.hp,75,'heal');eq(dodge.p.special,.025,'dodge bonus')
 }
 notes.push('All bosses, 3 s, 66%, 33%, 8 cap, victory cleanup, dodge and no road credit OK')
 for(let zone=0;zone<5;zone++)for(const level of [1,2,3]){
   const g=arena(zone),p=g.p,b=g.boss
   const range=level===3?15:12,n=[0,8,10,12][level]
   waves(g,3);b.hp=b.max*.66;waves(g,.02)
   const group=minions(g)
   group[0].z=p.z+range;group[0].x=p.x
   group[1].z=p.z+range+.01;group[1].x=p.x
   p.special=1;p.held=(level-1)*8
   const before=b.hp,base=value(g,zone===1||zone===2?0:zone)*(zone===3?3*6.2:1)
   cast(g,zone)
   eq(rank(p),0,'spent');eq(p.held,0,'hold reset')
   damage(g,group[0],99999,0)
   for(let k=1;k<n-1;k++)advanceHits(g,.112)
   eq(g.scores.length,n-1,'penultimate beat')
   eq(minions(g).length,8,'no early deaths')
   advanceHits(g,.112)
   eq(g.scores.length,n,'hit count');eq(g.cleared.join(','),'7','all in range')
   eq(minions(g).length,1,'one beyond radius');eq(group[1].hp>0,true,'outside')
   eq(before-b.hp,base*2.5*[0,1,1.5,2][level],'total damage')
   eq(b.poise,100-[0,54,72,90][level],'poise loss')
   eq(p.special,0,'no special feedback')
 }
 notes.push('5 spells by 3 ranks, 8/10/12 beats, damage, stagger, 12/15 m edges and simultaneous finish OK')
 return notes
}
