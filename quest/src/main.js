import {beginMotion} from './bodies.js'
import {drawOrder,introduction} from './seals.js'
import {maxHP,maxMP} from './player.js'
import {display} from './display.js'
import {director} from './scenes.js'
import {roll,treasure,threats,resolveSwing,advanceHits} from './combat.js'
import {cease} from './ultimate.js'
import {station,accompany,poseHelpers} from './companions.js'
import * as T from 'three'
import {buildWorld} from './world.js'
import {cameraSilhouette} from './solids.js'
import {player,stepPlayer,models,gain} from './player.js'
import {attack,effects,revive,bearing} from './combat.js'
import {cast,projectiles} from './magic.js'
import {loadSpellbooks} from './items.js'
import {rank,minions,chargeTime,aura} from './special.js'
import {populate,updateEnemies,waves} from './enemies.js'
import {interact,quest,finish} from './quests.js'
import {save} from './save.js'
import {makeUI} from './ui.js'
import {loader} from './icons.js'
import {horde} from './horde.js'
import {Sound} from './audio.js'
import {inhabitants} from './life.js'
import {clamp,regions,entrance,at,restored} from './data/regions.js'

const view=document.getElementById('view')
// A computer with a touch screen still has a mouse or a touchpad as its main
// pointer. Only a finger as the main pointer selects the phone settings.
const phone=Math.min(innerWidth,innerHeight)<600&&navigator.maxTouchPoints>0||matchMedia('(pointer:coarse)').matches
const g={universe:new T.Scene(),scene:new T.Group(),restoring:0,cam:new T.PerspectiveCamera(55,1,.08,525),time:0,p:player(),mode:'loading',
 sound:new Sound(),foes:[],arrows:[],hazards:[],started:false,fps:0,calls:0,yaw:Math.PI,pitch:.41,
 mobile:phone,touch:phone}
let renderer,last=0,since=0,frames=0,saveTimer=0
function resize(){
 g.display.resize()
}
function controls(){
 const keys=new Set(),input={x:0,y:0,keys,press,stick,reset}
 let pointer
 function reset(){
   keys.clear();pointer=null;input.x=input.y=0
   const thumb=document.querySelector('#stick i');if(thumb)thumb.style.transform=''
 }
 function press(c){
   if(g.director.skip())return
   if(g.mode==='acquired')return g.ui.back()
   if(g.finishing)return
   if(g.freeze&&/^(Digit|KeyK|KeyL|Shift)/.test(c)){g.pending=c;return}
   if(g.mode==='dialog'&&['KeyE','Enter','Space'].includes(c)){interact(g);return}
   if(c==='Escape'){if(g.mode==='play')g.ui.menu();else g.ui.back();return}
   if(g.mode==='bag'&&(c==='Tab'||c==='KeyI')){g.ui.play();return}
   if(g.mode==='travel'&&c==='KeyE'){g.enter(Math.min(g.p.cleared,regions.length-1));return}
   if((g.mode==='book'||g.mode==='acquired'||g.mode==='forge')&&c==='KeyE'){g.ui.back();return}
   if(g.mode!=='play'||g.p.dead)return
   if(g.restoring){if(c==='KeyE')interact(g);return}
   keys.add(c)
   if(/^Digit[3-5]$/.test(c))cast(g,+c.at(-1)-1)
   switch(c){
     case 'KeyJ':g.attack(true);break
     case 'Digit1':case 'KeyK':cast(g,0);break
     case 'Digit2':case 'KeyL':cast(g,1);break
     case 'ShiftLeft':case 'ShiftRight':
       roll(g);break
     case 'Tab':case 'KeyI':g.ui.bag();break
     case 'KeyE':interact(g)
   }
 }
 function stick(el){
   function change(e){
     const r=el.getBoundingClientRect(),x=e.clientX-r.left-r.width*.5,y=e.clientY-r.top-r.height*.5
     const d=Math.max(r.width*.35,Math.hypot(x,y))
     input.x=x/d;input.y=-y/d;el.firstElementChild.style.transform='translate('+input.x*32+'px,'+(-input.y*32)+'px)'
   }
   el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);change(e)}
   el.onpointermove=e=>{if(el.hasPointerCapture(e.pointerId))change(e)}
   el.onlostpointercapture=()=>{input.x=input.y=0;el.firstElementChild.style.transform=''}
 }
 // Follow the hand. Touch shows the sticks and a key or the mouse hides them.
 function hand(touch){
   if(g.touch===touch||g.mobile)return
   g.touch=touch
   if(g.started&&g.mode==='play'){reset();g.ui.setup()}
 }
 addEventListener('keydown',e=>{
   if(/^(Key[WASDJKLE]|Arrow|Digit)/.test(e.code))hand(false)
   g.sound.unlock()
   if(g.director.active)e.preventDefault()
   if(e.code==='Tab'&&g.started)e.preventDefault()
   if(!e.repeat)press(e.code)
 })
 addEventListener('keyup',e=>keys.delete(e.code))
 addEventListener('pointerdown',e=>{
   if(e.pointerType!=='pen')hand(e.pointerType==='touch')
   g.sound.unlock()
   if(!e.target.closest('.email')&&g.director.skip()){e.stopImmediatePropagation();e.preventDefault()}
 },{capture:true})
 addEventListener('blur',reset);addEventListener('pagehide',()=>save(g))
 document.addEventListener('visibilitychange',()=>{if(document.hidden){save(g);reset();if(g.mode==='play')g.ui.menu();document.getElementById('film')?.pause()}})
 view.oncontextmenu=e=>e.preventDefault()
 view.onpointerdown=e=>{
   if(g.mode!=='play'||e.pointerType==='touch'&&e.clientX<innerWidth*.38)return
   if(e.pointerType==='mouse'&&e.button!==0)return
   view.setPointerCapture(e.pointerId);pointer={x:e.clientX,y:e.clientY,drag:false,id:e.pointerId}
 }
 view.onpointermove=e=>{
   if(!pointer||pointer.id!==e.pointerId)return
   let dx=e.clientX-pointer.x,dy=e.clientY-pointer.y
   if(!pointer.drag&&Math.hypot(dx,dy)<3)return
   g.manual=g.time;pointer.drag=true;pointer.x=e.clientX;pointer.y=e.clientY
   g.yaw-=dx*.006;g.pitch=clamp(g.pitch+dy*.005,-.11,1)
 }
 view.onpointerup=e=>{
   if(pointer?.id===e.pointerId&&!pointer.drag&&e.pointerType==='mouse'&&e.button===0)g.attack(true)
   pointer=null
 }
 view.onpointercancel=()=>pointer=null
 return input
}
const worlds=new Map()
function switchWorld(zone){
 g.sound.clear()
 if(g.arena)g.scene.remove(g.arena.group)
 if(g.world)g.scene.remove(g.world.scene)
 if(!worlds.has(zone))worlds.set(zone,buildWorld(g.mobile,zone))
 g.world=worlds.get(zone);g.world.activate();g.scene.add(g.world.scene)
 g.world.scene.visible=!g.p?.duel
 if(g.p?.duel)g.scene.add(g.arena.group)
 g.universe.fog=g.world.fog
 // Each portal leads to a radial path in its own local coordinate system.
 const a=regions[zone]?.angle||0,r=zone<0?0:224
 g.scene.rotation.y=-a;g.scene.position.set(r*Math.sin(a),0,zone<0?-67:-r*Math.cos(a))
 g.scene.updateMatrixWorld(true)
}
async function start(data){
 if(g.mode==='loading')return
 g.mode='loading'
 g.sound.resumeField()
 g.sound.unlock()
 if(!data){
   g.director.art('intro_lab')
   g.director.art('newworld_sky')
   g.sound.song('newworld')
 }
 try{
   await g.actor.prepare(data,g.books)
   if(!g.hero){
     for(const name of ['hero','sage','smith']){g[name]=g.actor(name);g.scene.add(g[name].root)}
     g.life=inhabitants(g)
   }
 }catch(e){g.ui.title();g.ui.toast(g.s.fail);return}
 g.p=player(data);g.started=true;saveTimer=0
 g.freeze=g.slow=g.trauma=g.red=g.shock=g.trail=g.cutSeconds=0
 g.finishing=g.pending=g.act=g.ghost=null;g.halt=0;g.sceneLog=[];g.display.reset()
 if(data?.duel&&!data.finished&&data.cleared===5)return enterDuel()
 g.p.duel=false
 enter(g.p.zone,true)
 if(!data){
   g.director.run('intro',4.85,()=>{g.sound.song('field');g.ui.play();g.ui.arrive(-1)})
 }else{
   g.sound.song('field')
   if(g.p.zone<0&&g.p.cleared===regions.length&&!g.p.finished)introduction(g)
 }
}
async function enterDuel(){
 const {p}=g
 if(p.cleared!==5||p.finished)return
 g.ui.panel('loading',loader)
 try{
   const [module]=await Promise.all([import('./arena.js'),g.actor.forFinal(),g.actor.forLand(4,g.books)])
   g.arena??=module.circuitCourt()
 }
 catch{g.ui.play();g.ui.toast(g.s.fail);return}
 p.order??=new URLSearchParams(location.search).get('test')==='1'?[0,1,2,3,4]:drawOrder()
 Object.assign(p,{duel:true,zone:4,defeated:[0,1,2,3,4],x:0,z:-56,angle:Math.PI,hp:maxHP(p),mp:maxMP(p),dead:0,fall:0,immune:1,flash:0})
 g.freeze=g.slow=0
 enter(4,true)
 g.sound.song('final');g.sound.play('boss',.68,1,g.boss,true)
 g.ui.introBoss(5)
}
// Prepare the spell shaders while a place opens so the first cast does not
// stall. Each place has its own lights and needs its own set once.
// Only these groups. They hold no lights, so the light count stays right.
const ready=new Set()
function warm(place){
 if(ready.has(place))return
 ready.add(place)
 g.display.warm(g.scene.children.filter(o=>/^(Shaders|Spells|Particles|Horde)$/.test(o.name)))
}
function enter(zone,resume=false){
 const p=g.p
 if(zone>p.cleared||zone>=regions.length)return
 const loading=g.actor.forLand(zone,g.books)
 if(loading){
   g.ui.panel('loading',loader)
   return loading.then(()=>enter(zone,resume),()=>{g.ui.play();g.ui.toast(g.s.fail)})
 }
 if(zone>=0||p.books.length)g.director.art('grimoire_page')
 if(zone>=0)g.director.art('manga_hero')
 if(zone===regions.length-1||p.cleared===regions.length){
   g.director.art('cert_paper')
   g.director.art('newworld_sky')
 }
 if(!resume){
   Object.assign(p,at(zone<0?[0,64.5]:entrance),{angle:Math.PI,zone,defeated:[],portal:p.portals[zone]||null})
   if(zone<0&&p.cleared===5&&!p.finished)p.z=69
   if(!g.sound.ending)g.sound.play('get')
 }
 Object.assign(p,{history:[],kicks:[],bump:null,perfect:false,contactPhase:null,recovery:0,buffer:0,winding:false,oxide:0,cut:0,forgot:0,slash:0,roll:0,eye:0,chain:0,cast:0,walk:0})
 cease(g);g.stroke=null;g.restoring=0;g.manual=-9;g.red=g.shock=g.trauma=0
 switchWorld(zone);g.world.place(p);g.director.clear();g.pending=null;p.streak=0;p.lastHit=-10
 for(const b of g.arrows)g.fx.remove(b.m)
 for(const h of g.hazards)g.fx.remove(h.mesh)
 g.hazards=[];g.arrows=[];g.hits=[];g.fx.step(99)
 g.yaw=Math.PI;g.pitch=.41
 g.people=[];g.locals=[];populate(g);g.horde.reset();g.horde.prepare(zone);station(g);g.settleTown();g.commit();warm(p.duel?'duel':zone);g.ui.setup();g.ui.play()
 if(!p.duel)g.ui.arrive(zone)
 if(zone>=0&&!p.books.includes(zone))g.ui.hint(1)
}
function frame(ms){
 const real=last?Math.max(0,(ms-last)*.001):0;last=ms
 if(document.hidden)return
 const active=g.mode==='play',dt=Math.min(.06,real),p=g.p
 const stopped=g.freeze>0,slow=!stopped&&g.slow>0
 const delta=stopped?0:slow?dt*.25:dt
 if(g.started&&!p.finished&&!['video','modal'].includes(g.mode)&&!stopped&&!slow&&!g.director.active)p.elapsed+=real
 if(g.director.active){
   if(g.hero?.mask)g.hero.mask.level.value=0
   g.director.step(real)
   g.sound.listen(g.cam,p,g.time,false)
   return
 }
 if(!g.started||active)g.time+=delta
 if(g.mode==='acquired')g.cutSeconds+=real
 if(active){
   if(g.restoring)g.cutSeconds+=Math.min(g.restoring,dt)
   if(stopped)g.freeze=Math.max(0,g.freeze-real)
   else if(slow){
     g.slow=Math.max(0,g.slow-real)
     if(!g.slow&&g.finishing){const fn=g.finishing;g.finishing=null;fn();return}
   }
   g.shock=Math.max(0,g.shock-real);g.red=Math.max(0,g.red-real)
   for(const e of g.foes){
     if(e.flash>0){e.flash=Math.max(0,e.flash-real);e.actor.pose(e,g.time)}
   }
   if(p.duel&&g.finishing){
     g.boss.fall=Math.min(1,1-g.slow/1.2)
     g.boss.actor.pose(g.boss,g.time)
     g.horde.step(dt);g.fx.step(dt);render(dt,real);return
   }
   if(!g.halt){chargeTime(g,dt);waves(g,dt);advanceHits(g,dt)}
   if(delta&&!g.freeze){
     if(g.pending){const code=g.pending;g.pending=null;g.input.press(code);if(g.director.active)return}
     simulate(delta)
     // The army of a fallen boss flies off at full speed in the slow moment.
     if(g.finishing&&g.mode==='play')g.horde.step(dt-delta)
   }
   g.fx.ambience(dt);g.fx.step(dt);g.director.effects(dt)
 }
 render(dt,real)
 frames++
 if(ms-since>=750){g.fps=Math.round(1000*frames/(ms-since));since=ms;frames=0}
}
function simulate(dt){
   beginMotion(g,dt)
   if(!g.p.dead&&g.people.length)g.walkTown(dt)
   if(g.restoring){
     g.restoring=Math.max(0,g.restoring-dt)
     if(g.restoring<=2&&g.restoring+dt>2)g.ui.hint(3)
     updateEnemies(g,dt);g.horde.step(dt);accompany(g,dt)
   }else if(g.p.dead){g.horde.step(dt);revive(g,dt)}
   else{
     stepPlayer(g,dt)
     if(g.freeze||g.finishing&&g.p.duel)return
     // Only the hero moves while time stands still.
     if(g.halt)return
     treasure(g)
     if(g.p.stage===2&&g.p.z<62)g.ui.hint(1)
     if(g.mode==='play'&&!g.p.dead)projectiles(g,dt)
     if(g.mode==='play'&&!g.p.dead)updateEnemies(g,dt)
     if(g.mode==='play')g.horde.step(dt)
     if(g.mode==='play')accompany(g,dt)
   }
   saveTimer+=dt
   if(saveTimer>=30){save(g);saveTimer=0}
}
function render(dt,real){
 if(g.mode==='play'||!g.started||g.mode==='dialog'){
   const p=g.started?g.p:g.preview
   // Reacquire the boss after a charge unless the player is aiming manually.
   if(g.mode==='play'&&g.boss?.seen&&g.boss.hp>0&&g.boss.state!=='charge'&&g.time-(g.manual||-9)>1.7){
     const delta=bearing(p,g.boss)-g.yaw
     g.yaw+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-dt*7.4))
     if(!g.p.walk&&!g.p.slash&&!g.p.roll)g.p.angle=bearing(p,g.boss)
   }
   // A leaping boss stays in the picture. The view rises and widens with it.
   const sky=g.started?Math.max(0,...g.foes.map(e=>e.boss&&e.seen&&e.hp>0?Math.min(6,e.lift||0):0)):0,seen=g.cam.userData
   seen.sky=(seen.sky||0)+(sky-(seen.sky||0))*(1-Math.exp(-dt*(sky>(seen.sky||0)?7:4)))
   g.world.camera(g.cam,p,g.yaw,g.pitch+(g.restoring?.185*Math.sin(g.restoring*.785):0),!g.started,g.mode==='dialog'&&p.stage===2,dt)
   const k=restored(p)?1-g.restoring/3.2:p.zone<0?1:0
   if(g.hero){
     p.guard=g.mode==='play'&&p.zone>=0&&(g.foes.some(e=>e.hp>0&&
       (e.boss&&e.seen||(e.x-p.x)**2+(e.z-p.z)**2<64))||g.horde.near(8))
     p.strikeYaw=g.stroke?.angle
     p.talking=g.mode==='dialog'
     g.talkClock=(g.talkClock||0)+(p.talking?dt:0)
     g.hero.pose(g.ghost?{...p,...g.ghost}:p,g.time+g.talkClock);aura(g,p)
     cameraSilhouette(g.hero,g.cam.userData.heroFade)
     poseHelpers(g);g.life(p,g.time,k,!g.started)
   }
   if(p.duel)g.arena.update(g)
   else g.world.lightScene(p,g.cam,g.time,!g.started,k,g.display.level)
   if(g.trauma>0&&g.mode==='play'){
     const amp=.027*g.trauma**2
     if(g.sound.settings.shake){g.cam.rotateZ(amp*Math.sin(last*.085));g.cam.rotateX(amp*Math.cos(last*.124));g.cam.rotateY(amp*Math.sin(last*.157))}
     g.trauma=Math.max(0,g.trauma-dt*1.95)
   }
   g.sound.listen(g.cam,p,g.time,g.started&&g.mode==='play')
   g.display.draw(real)
   g.ui.tick()
 }
}
function expose(){
 if(new URLSearchParams(location.search).get('test')!=='1')return
 window.__game={
  inspect:()=>g,
  final:async()=>{
    if(!g.started)await start({zone:-1,met:true,finished:true,cleared:5,sword:4})
    g.ui.panel('loading','')
    Object.assign(g.p,{level:11,sword:4,books:[0,1,2,3,4],unsealed:Array(5).fill(true),shown:Array(5).fill(true),
      cleared:5,met:true,finished:false,seals:0,order:null})
    await g.actor.prepare(g.p,g.books)
    return enterDuel()
  },
  panners:()=>g.sound.positions(),
  state:()=>({...g.p,seal:g.boss?.seal,open:g.boss?.open,rank:rank(g.p),minions:minions(g).length,horde:g.horde.count,chain:g.horde.chain,waves:g.boss?.waves||0,casts:g.boss?.casts||[],freeze:g.freeze,slow:g.slow,cutSeconds:g.cutSeconds,scenes:g.sceneLog,sceneProgress:g.director.progress,
   music:g.sound.name,playing:g.sound.active?.name,paused:g.sound.paused,settings:g.sound.settings,
   quality:g.display.level,ratio:g.display.pixelRatio,blade:g.hero?.tier,poise:g.boss?.poise,stagger:g.boss?.stagger,history:undefined,prior:g.p.history[0]?.hp,restoring:g.restoring,mode:g.mode,fps:g.fps,calls:g.calls,quest:g.p.stage,bookCount:g.p.books.length,
   companion:g.companion?{x:g.companion.x,z:g.companion.z,name:g.companion.data.name}:null,
   armorDown:g.boss?.stripped,mist:g.boss?.mist,zones:g.hazards.filter(h=>h.type==='noise'&&h.delay<=0).length,
   warnings:threats(g).map(h=>({delay:h.delay,type:h.type})),bossHP:g.boss?.hp??0,time:g.time,peak:g.peak||0,foes:g.foes.map(({kind,x,z,hp,state,boss,seen,timer,wind})=>({kind,x,z,hp,state,boss,seen,timer,wind}))}),
  teleport:(x,z,angle=Math.PI)=>{Object.assign(g.p,{x,z,angle});g.manual=-9;g.yaw=angle;g.pitch=.41;g.input.reset()},
  giveXP:n=>gain(g,n),
  giveMaterials:(gold,...ores)=>{g.p.gold+=gold;g.p.ores=ores;g.commit()},
  setBossHP:n=>{if(g.boss?.hp)g.boss.hp=clamp(n,1,g.boss.max)}
 }
}
async function init(){
 renderer=new T.WebGLRenderer({canvas:view,antialias:false,powerPreference:'high-performance'})
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
 g.display=display(g,renderer);addEventListener('resize',resize)
 g.universe.add(g.scene);g.scene.add(g.cam);switchWorld(-1)
 ;[g.actor,g.books]=await Promise.all([models(),loadSpellbooks()])
 g.enterDuel=enterDuel;g.enter=enter;g.town=()=>{switchWorld(-1);for(const e of g.foes)g.scene.remove(e.actor.root);g.fx.step(99);for(const h of g.hazards)h.mesh.visible=false;for(const b of g.arrows)b.m.visible=false;g.horde.reset()};g.fx=effects(g.scene,g);g.horde=horde(g);g.input=controls();g.ui=makeUI(g);g.director=director(g);g.preview=player()
 g.attack=buffer=>attack(g,buffer);g.resolveSwing=()=>resolveSwing(g);g.start=start;g.commit=()=>{g.p.stage=quest(g.p);g.world.sync(g.p);save(g)}
 g.ui.title();expose()
 renderer.setAnimationLoop(frame)

}
init().then(()=>{try{sessionStorage.removeItem('questReload')}catch{}},e=>{console.error(e);window.loadFailed?.(/webgl/i.test(e?.message))})
