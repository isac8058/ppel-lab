import {resolveSwing,advanceHits,roll,treasure,hurt,stagger,damage,attack,effects} from '../src/combat.js'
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
     stepPlayer(g,.101);eq(prior,e.hp,"not yet at centre");stepPlayer(g,.064)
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
 {
   const g=setup(),p=g.p,e=g.foes[0]
   function target(a,d){
     const heading=a*Math.PI/180
     return {...e,x:d*Math.sin(heading),z:d*Math.cos(heading)}
   }
   p.angle=0
   g.foes=[target(0,3.9),target(61,.7),target(-58,2.2),target(179,.2),target(20,2.5)]
   attack(g)
   eq(p.angle,-58*Math.PI/180,'closest eligible forward enemy')
   p.angle=p.slash=0;g.foes=[target(40,4.001),target(-60.01,1)]
   attack(g);eq(p.angle,0,'outside assist')
   for(const combo of [1,2,3]){
     g.freeze=0;p.angle=p.slash=0;p.chain=1;p.combo=combo-1
     const edge=Math.acos(combo===3?-.46:.09)*180/Math.PI
     const radius=combo===3?4.04:3.45
     g.foes=[target(0,1.83),target(edge-.1,radius-.01),target(-edge+.1,2.17),
       target(edge+.1,2),target(-edge-.1,2),target(0,radius+.01)]
     const sparks=[]
     g.fx.spark=v=>sparks.push(v)
     g.resolveSwing=()=>resolveSwing(g)
     attack(g)
     for(let i=0;i<15;i++)stepPlayer(g,1/60)
     eq(g.foes.map(f=>Number(f.hp<2000)).join(''),'111000','sector '+combo)
     eq(sparks.length,3,'one strike per foe')
     eq(Math.atan2(sparks[0].x,sparks[0].z)*180/Math.PI,(combo===2?1:-1)*(edge-.1),'leading edge')
     eq(Math.atan2(sparks[1].x,sparks[1].z),0,'centre spark')
   }
   result.push('forward aim, distance and both edges of all three sectors, spark order OK')
 }
 for(const mobile of [false,true])for(const extra of [-.12,0,.001]){
   const g=setup(),p=g.p,e=g.foes[0],attackId={}
   g.mobile=mobile;p.hp=51;g.resolveSwing=()=>resolveSwing(g)
   for(let i=0;i<2;i++)g.hazards.push({delay:(mobile?.25:.2)+extra,attack:attackId,test:()=>true})
   roll(g)
   eq(p.perfect,extra<=0,'roll window');eq(p.hp,extra<=0?56:51,'recovery')
   if(extra>0)continue
   eq(g.slow,.4,'slow');eq(p.perfectDodges,1,'once per wave')
   p.roll=p.immune=0;roll(g);eq(p.hp,56,'no repeat')
   p.roll=0;attack(g);stepPlayer(g,.17)
   eq(2000-e.hp,18,'counter');eq(g.freeze,.11,'crit stop');eq(p.perfect,false,'spent')
   stepPlayer(g,.09);eq(2000-e.hp,18,'one strike')
 }
 result.push('dodge 200 and 250 ms inclusive, outside by 1 ms, 5% HP once, x2 once, 400 ms slow OK')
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
 for(const zone of [0,1,2,3,4])for(const avoid of [false,true]){
   const g=setup(),p=g.p,e=g.boss=g.foes[0]
   Object.assign(p,{zone,stage:7,hp:70})
   Object.assign(e,{boss:true,phase:0,state:'idle',timer:0,poise:100,breaks:0,max:e.hp,stagger:0,swing:0})
   updateEnemies(g,.01)
   const mark=g.hazards[0]
   eq(mark.mesh.material.color.getHex(),0xff1735,'red');eq(mark.delay,[1.1,.79,.53,.67,.35][zone],'signature warning')
   eq(mark.test(p),true,'in field');updateEnemies(g,mark.delay-.11)
   if(avoid)roll(g)
   updateEnemies(g,.12)
   eq(e.poise,100,'wait for counter')
   eq(p.hp,avoid?75:70-(5+zone)*1.8*[1.5,1,1,1,.6][zone],'signature damage')
   eq(p.hitsTaken,avoid?0:1,'boss contact')
   if(avoid){
     p.roll=0;g.resolveSwing=()=>resolveSwing(g)
     attack(g);stepPlayer(g,.17);eq(e.poise,52,'counter stagger')
   }
 }
 result.push('five boss strikes, red warning, direct damage, dodge then critical stagger 48 OK')
 for(const side of [0,2]){
   const g=setup(),p=g.p,e=g.foes[0]
   Object.assign(e,{state:'ready',timer:.055,x:side,angle:0,attack:{},z:-2.1})
   p.hp=98;g.input.x=1;roll(g)
   eq(p.perfect,!side,'leap transverse distance')
   eq(p.hp,side?98:100,'cap')
   eq(p.angle,Math.PI/2,'roll follows movement input')
   let distance=0
   g.world.move=(o,x,z)=>{distance+=Math.hypot(x,z);o.x+=x;o.z+=z}
   for(let i=0;i<12;i++)stepPlayer(g,.039)
   eq(distance,4.95,'one roll')
   g.input.x=0;stepPlayer(g,.039)
   eq(distance,4.95,'no movement on landing')
 }
 result.push('leap direction, recovery cap, sideways input, exact roll distance, no drift OK')
 const full=setup()
 for(let i=0;i<39;i++)damage(full,full.foes[0],.1,0)
 eq(full.p.special,.975,'39 hits')
 damage(full,full.foes[0],.1,0)
 eq(full.p.special,1,'meter')
 result.push('40 hits full all five first cuts once and charged cuts x2.5 poise loss at least 54 OK')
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
