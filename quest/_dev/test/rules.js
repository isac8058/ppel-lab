import {resolveSwing,advanceHits,guard,parry,roll,treasure,hurt,stagger,damage,attack,effects} from '../src/combat.js'
import {cast,projectiles} from '../src/magic.js'
import {player,stepPlayer,power} from '../src/player.js'
import {buildWorld} from '../src/world.js'
import {updateEnemies} from '../src/enemies.js'
import {loadSpellbooks} from '../src/items.js'
import {grade} from '../src/certificate.js'
import * as T from 'three'

export async function rules(){
 const result=[],noop=()=>{},books=await loadSpellbooks()
 function eq(a,b,msg){if(a!==b&&!(Math.abs(a-b)<1e-7))throw Error(msg+' expected '+b+' got '+a)}
 function setup(){
   const p=player({x:0,z:0,books:[0,1,2,3,4],zone:0,level:1}),scene=new T.Group()
   const e={x:0,z:-2,kind:'slime',hp:2000,seen:true,angle:0,home:{x:0,z:-2},timer:4,actor:{root:{},pose:noop}}
   return {p,scene,time:0,foes:[e],fx:effects(scene),arrows:[],hazards:[],books,mode:'play',
     s:{},ui:{toast:noop,hint:noop,float:noop,showPower:noop},sound:{play:noop},
     commit:noop,input:{keys:new Set(),x:0,y:0},world:{blocks:[],move:noop},yaw:Math.PI}
 }
 {
   const g=setup(),p=g.p,e=g.foes[0]
   for(let i=0;i<3;i++){
     g.freeze=0;p.slash=0;const prior=e.hp
     attack(g)
     eq(prior,e.hp,'windup')
     g.resolveSwing=()=>resolveSwing(g)
     stepPlayer(g,.101)
     eq(prior-e.hp,power(p)*[1,1.13,1.5][i],'swing')
     eq(g.freeze,i===2?.11:.07,'pause')
     eq(e.flash,.08,'flash')
     g.time+=.4
   }
   eq(p.streak,3,'combo')
   g.time+=2.1;damage(g,e,1,0);eq(p.streak,1,'expiry');eq(p.maxCombo,3,'record')
   hurt(g,4,0);eq(p.immune,.6,'immune');stepPlayer(g,.599)
   eq(hurt(g,4,0),false,'early');stepPlayer(g,.002);eq(hurt(g,4,0),true,'after')
   result.push('hits 70 70 110 ms flash 80 ms finisher x1.5 combo 3 then 1 immune 600 ms OK')
 }
 for(const delay of [.151,.15,.01]){
   const g=setup(),e=g.foes[0]
   g.hazards.push({delay,test:()=>true})
   roll(g)
   eq(!!g.p.perfect,delay<=.15,'roll window')
   if(delay<=.15){
     eq(g.slow,.4,'dodge slow');g.p.roll=0;attack(g);resolveSwing(g)
     eq(2000-e.hp,18,'counter');eq(g.freeze,.11,'crit stop');eq(g.p.perfect,false,'spent')
   }
 }
 result.push('perfect dodge 151 ms miss 150 ms and 10 ms success x2 once 400 ms slow OK')
 {
   const g=setup(),e=g.boss=g.foes[0]
   Object.assign(e,{boss:true,poise:100,breaks:0,max:e.hp,stagger:0,swing:0})
   for(let i=0;i<2;i++){
     stagger(g,e,100);eq(e.stagger,3,'down')
     const hp=e.hp;damage(g,e,10,0);eq(hp-e.hp,15,'down damage')
     updateEnemies(g,2.99);eq(e.stagger,.01,'duration');updateEnemies(g,.01)
     eq(e.stagger,0,'recovery')
   }
   stagger(g,e,100);eq(e.stagger,0,'third')
   result.push('two staggers 3 s x1.5 third rejected OK')
 }
 {
   const g=setup(),p=g.p;p.z=13
   for(p.zone=0;p.zone<5;p.zone++){
     p.special=0;treasure(g);treasure(g)
     eq(p.gold,25*(1+p.zone),'gold');eq(p.materials,p.zone+1,'ore');eq(p.special,.5,'chest')
   }
   result.push('five chests once each 125 gold 5 ore 50 percent each OK')
 }
 for(let i=0;i<5;i++){
   const g=setup(),e=g.foes[0],p=g.p
   let cuts=0
   g.director={run:(kind,seconds,done)=>{cuts++;eq(seconds<=1.6,true,'cut cap');done()},burst:noop}
   function use(){
     p.charge=1;p.cd[i]=0;p.mp=40;cast(g,i)
     for(let j=0;j<130;j++){advanceHits(g,1/60);projectiles(g,1/60)}
   }
   const events=[]
   g.ui.impacts=(h,n,last)=>events.push([h.index,n,g.freeze,last])
   use();eq(events.length,4,'ordinary hits')
   eq(events[3][1]>events[2][1],true,'ordinary finisher')
   use();eq(cuts,1,'first only')
   events.length=0
   const prior=e.hp;e.boss=true;e.poise=100;p.special=1
   use();eq(cuts,2,'charged');eq(prior-e.hp,[8,8,8,21,13][i]*2.5,'special '+i)
   eq(e.poise<=46,true,'break damage')
   eq(events.length,8,'charged hits')
   eq(events[7][1]>events[6][1],true,'charged finisher')
 }
 for(const mobile of [false,true])for(const late of [false,true]){
   const g=setup(),p=g.p,e=g.foes[0];g.mobile=mobile;p.hp=51
   guard(g);stepPlayer(g,(mobile?.25:.2)+(late?.001:0))
   eq(parry(g,e),!late,'parry window')
   if(late){
     roll(g);eq(p.roll,0,'early lock')
     hurt(g,8,0);eq(p.hp,43,'early damage')
   }else{
     eq(p.hp,63,'heal');eq(g.slow,.35,'guard slow');eq(e.riposte,1.2,'counter time')
     attack(g);resolveSwing(g);eq(2000-e.hp,22.5,'riposte');eq(e.riposte,0,'spent')
   }
 }
 result.push('parry window 200 and 250 ms, 12 HP, early lock and x2.5 counter OK')
 for(const zone of [0,1,2,3,4])for(const defend of ['guard','roll','none']){
   const g=setup(),p=g.p,e=g.boss=g.foes[0]
   Object.assign(p,{zone,stage:7,hp:70})
   Object.assign(e,{boss:true,phase:0,state:'idle',timer:0,poise:100,breaks:0,max:e.hp,stagger:0,swing:0})
   updateEnemies(g,.01)
   const mark=g.hazards[0]
   eq(mark.red,zone<=1,'colour');eq(mark.delay,.9,'signature warning')
   eq(mark.test(p),true,'in field')
   updateEnemies(g,.79)
   if(defend==='guard')guard(g)
   if(defend==='roll')roll(g)
   updateEnemies(g,.12)
   const parried=zone<=1&&defend==='guard'
   eq(p.parries,+parried,'boss parry')
   eq(e.poise,parried?52:100,'boss poise')
   eq(p.hp,parried?82:defend==='roll'?70:70-(5+zone)*1.8,'signature damage')
   eq(p.hitsTaken,parried||defend==='roll'?0:1,'boss contact')
   if(parried){eq(e.state,'recoil','recoil');eq(g.hazards.length,0,'cancel field')}
 }
 result.push('five bosses guard, roll, direct damage, purple and red marks, poise loss 48 OK')
 const full=setup()
 for(let i=0;i<125;i++)damage(full,full.foes[0],.1,0)
 eq(full.p.special,1,'meter')
 result.push('125 hits full all five first cuts once and charged cuts x2.5 poise loss at least 54 OK')
 eq(grade({elapsed:420,deaths:0,maxCombo:30,opened:[1,2,3,4,5]}),'S','grade')
 for(const zone of [-1,0,1,2,3,4]){
   const g=setup(),world=g.world=buildWorld(false,zone),p=g.p
   p.zone=zone;p.books=zone<0?[]:[zone];world.sync(p)
   let tests=0
   function valid(){
     const {x,z}=p
     eq(world.valid(x,z),true,'inside obstacle '+zone)
     eq(zone<0?Math.abs(x)<=21&&z>=50&&z<=80:
      z<-51.45?Math.hypot(x,z+66)<15.25:Math.abs(x)<=4.65&&z<=69,true,'outside perimeter')
     if(zone>=0&&p.defeated.length<5)eq(z>-49,true,'gate')
   }
   for(const start of zone<0?[[0,76],[5,54],[-1,68],[0,56]]:[[0,66],[0,0],[0,-46],[0,-66]]){
     p.defeated=start[1]===-66?[0,1,2,3,4]:[]
     world.sync(p)
     for(let j=0;j<16;j++)for(const type of ['run','roll','knock']){
       const a=j*Math.PI/8
       Object.assign(p,{x:start[0],z:start[1],angle:a,immune:0,roll:0,hp:100})
       if(type==='run')world.move(p,70*Math.sin(a),70*Math.cos(a))
       if(type==='roll'){
         for(let i=0;i<5;i++){p.immune=0;roll(g);stepPlayer(g,.39);valid();p.roll=0}
       }
       if(type==='knock')for(let i=0;i<22;i++){p.immune=0;hurt(g,1,a);valid()}
       valid();tests++
     }
   }
   if(zone>=0){
     p.x=0;p.z=66;p.books=[];p.defeated=[];world.sync(p);world.move(p,0,-160)
     eq(p.z>61,true,'shrine gate')
     p.books=[zone];p.defeated=[1,2,3,4];world.sync(p);world.move(p,0,-160)
     eq(p.z>-49&&p.z<-48,true,'single survivor')
     p.defeated.push(0);world.sync(p);world.move(p,0,-17);eq(p.z<-65,true,'opened')
   }
   result.push((zone<0?'village':'land '+(zone+1))+' '+tests+' movement tests 16 directions run roll knockback OK')
 }
 return result
}
