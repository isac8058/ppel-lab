import {station,accompany,poseHelpers} from './companions.js'
import * as T from 'three'
import {buildWorld} from './world.js'
import {player,stepPlayer,models,gain} from './player.js'
import {attack,effects,revive,bearing} from './combat.js'
import {cast,projectiles} from './magic.js'
import {loadSpellbooks} from './items.js'
import {populate,updateEnemies} from './enemies.js'
import {interact,quest,finish} from './quests.js'
import {save} from './save.js'
import {makeUI} from './ui.js'
import {Sound} from './audio.js'
import {inhabitants} from './life.js'
import {clamp,regions,entrance,at,restored} from './data/regions.js'
import {strings} from './data/strings.js'

const view=document.getElementById('view')
const g={universe:new T.Scene(),scene:new T.Group(),restoring:0,cam:new T.PerspectiveCamera(55,1,.08,525),time:0,p:player(),mode:'loading',
 sound:new Sound(),foes:[],arrows:[],hazards:[],started:false,fps:0,calls:0,yaw:Math.PI,pitch:.41,
 mobile:Math.min(innerWidth,innerHeight)<600||navigator.maxTouchPoints>0}
let renderer,last=0,since=0,frames=0,saveTimer=0
function resize(){
 renderer.setPixelRatio(Math.min(devicePixelRatio,g.mobile?1.5:2))
 renderer.setSize(innerWidth,innerHeight,false)
 g.cam.aspect=innerWidth/innerHeight
 g.cam.updateProjectionMatrix()
}
function controls(){
 const keys=new Set(),input={x:0,y:0,keys,press,stick,reset}
 let pointer
 function reset(){
   keys.clear();pointer=null;input.x=input.y=0
   const thumb=document.querySelector('#stick i');if(thumb)thumb.style.transform=''
 }
 function press(c){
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
     case 'KeyJ':g.attack();break
     case 'Digit1':case 'KeyK':cast(g,0);break
     case 'Digit2':case 'KeyL':cast(g,1);break
     case 'ShiftLeft':case 'ShiftRight':
       if(!g.p.roll&&!g.p.immune){g.sound.play('roll');g.p.roll=.45;g.p.immune=.69;g.p.slash=0}break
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
 addEventListener('keydown',e=>{
   g.sound.unlock()
   if(e.code==='Tab'&&g.started)e.preventDefault()
   if(!e.repeat)press(e.code)
 })
 addEventListener('keyup',e=>keys.delete(e.code))
 addEventListener('pointerdown',()=>g.sound.unlock(),{capture:true})
 addEventListener('blur',reset);addEventListener('pagehide',()=>save(g))
 document.addEventListener('visibilitychange',()=>{if(document.hidden){save(g);reset();if(g.mode==='play')g.ui.menu();document.getElementById('film')?.pause()}})
 view.oncontextmenu=e=>e.preventDefault()
 view.onpointerdown=e=>{
   if(g.mode!=='play'||e.pointerType==='touch'&&e.clientX<innerWidth*.38)return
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
   if(pointer?.id===e.pointerId&&!pointer.drag&&e.pointerType==='mouse'&&e.button===0)g.attack()
   pointer=null
 }
 view.onpointercancel=()=>pointer=null
 return input
}
const worlds=new Map()
function switchWorld(zone){
 if(g.world)g.scene.remove(g.world.scene)
 if(!worlds.has(zone))worlds.set(zone,buildWorld(g.mobile,zone))
 g.world=worlds.get(zone);g.world.activate();g.scene.add(g.world.scene)
 g.universe.fog=g.world.fog
 // Each portal leads to a radial path in its own local coordinate system.
 const a=regions[zone]?.angle||0,r=zone<0?0:224
 g.scene.rotation.y=-a;g.scene.position.set(r*Math.sin(a),0,zone<0?-67:-r*Math.cos(a))
 g.scene.updateMatrixWorld(true)
}
function start(data){
 g.p=player(data);g.started=true;saveTimer=0
 enter(g.p.zone,true)
 if(g.p.zone<0&&g.p.cleared===regions.length&&!g.p.finished)finish(g)
}
function enter(zone,resume=false){
 const p=g.p
 if(zone>p.cleared||zone>=regions.length)return
 if(!resume){
   Object.assign(p,at(zone<0?[0,64.5]:entrance),{angle:Math.PI,zone,defeated:[],portal:p.portals[zone]||null})
   g.sound.play('get')
 }
 Object.assign(p,{history:[],oxide:0,cut:0,forgot:0,slash:0,roll:0,eye:0,chain:0,cast:0,walk:0})
 g.restoring=0;g.manual=-9
 switchWorld(zone)
 for(const b of g.arrows)g.fx.remove(b.m)
 for(const h of g.hazards)g.fx.remove(h.mesh)
 g.hazards=[];g.arrows=[];g.fx.step(99)
 g.yaw=Math.PI;g.pitch=.41
 populate(g);station(g);g.commit();g.ui.setup();g.ui.play()
 if(zone>=0&&!p.books.includes(zone))g.ui.hint(1)
}
function frame(ms){
 const real=Math.max(0,(ms-last)*.001),dt=Math.min(.06,real);last=ms
 if(g.started&&!g.p.finished&&!document.hidden&&!['video','modal'].includes(g.mode))g.p.elapsed+=real
 if(!g.started||g.mode==='play')g.time+=dt
 if(g.mode==='play'){
   if(g.restoring){
     g.restoring=Math.max(0,g.restoring-dt)
     if(g.restoring<=2&&g.restoring+dt>2)g.ui.hint(3)
     updateEnemies(g,dt);accompany(g,dt)
   }else if(g.p.dead)revive(g,dt)
   else{
     stepPlayer(g,dt)
     if(g.p.stage===2&&g.p.z<62){g.p.z=62;g.ui.hint(1)}
     if(g.mode==='play'&&!g.p.dead)projectiles(g,dt)
     if(g.mode==='play'&&!g.p.dead)updateEnemies(g,dt)
     if(g.mode==='play')accompany(g,dt)
   }
   g.fx.step(dt);saveTimer+=dt
   if(saveTimer>=30){save(g);saveTimer=0}
 }
 if(g.mode==='play'||!g.started||g.mode==='dialog'){
   const p=g.started?g.p:g.preview
   // Reacquire the boss after a charge unless the player is aiming manually.
   if(g.mode==='play'&&g.boss?.seen&&g.boss.hp>0&&g.boss.state!=='charge'&&g.time-(g.manual||-9)>1.7){
     const delta=bearing(p,g.boss)-g.yaw
     g.yaw+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-dt*7.4))
     if(!g.p.walk&&!g.p.slash&&!g.p.roll)g.p.angle=bearing(p,g.boss)
   }
   g.world.camera(g.cam,p,g.yaw,g.pitch+(g.restoring?.185*Math.sin(g.restoring*.785):0),!g.started,g.mode==='dialog'&&p.stage===2)
   const k=restored(p)?1-g.restoring/4:p.zone<0?1:0
   g.hero.pose(p,g.time);poseHelpers(g);g.life(p,g.time,k,!g.started)
   g.world.lightScene(p,g.cam,g.time,!g.started,k)
   renderer.render(g.universe,g.cam);g.calls=renderer.info.render.calls;g.peak=Math.max(g.peak||0,g.calls)
   g.ui.tick()
 }
 frames++
 if(ms-since>=750){g.fps=Math.round(1000*frames/(ms-since));since=ms;frames=0}
}
function expose(){
 if(new URLSearchParams(location.search).get('test')!=='1')return
 window.__game={
  state:()=>({...g.p,history:undefined,prior:g.p.history[0]?.hp,restoring:g.restoring,mode:g.mode,fps:g.fps,calls:g.calls,quest:g.p.stage,bookCount:g.p.books.length,
   companion:g.companion?{x:g.companion.x,z:g.companion.z,name:g.companion.data.name}:null,
   armorDown:g.boss?.stripped,mist:g.boss?.mist,zones:g.hazards.filter(h=>h.type==='noise'&&h.delay<=0).length,
   bossHP:g.boss?.hp??0,time:g.time,peak:g.peak||0,foes:g.foes.map(({kind,x,z,hp,state,boss,seen})=>({kind,x,z,hp,state,boss,seen}))}),
  teleport:(x,z,angle=Math.PI)=>{Object.assign(g.p,{x,z,angle});g.manual=-9;g.yaw=angle;g.pitch=.41;g.input.reset()},
  giveXP:n=>gain(g,n),
  giveMaterials:(gold,...ores)=>{g.p.gold+=gold;g.p.ores=ores;g.commit()},
  setBossHP:n=>{if(g.boss?.hp)g.boss.hp=clamp(n,1,g.boss.max)}
 }
}
async function init(){
 renderer=new T.WebGLRenderer({canvas:view,antialias:true,powerPreference:'high-performance'})
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
 resize();addEventListener('resize',resize)
 g.universe.add(g.scene);g.scene.add(g.cam);switchWorld(-1)
 ;[g.actor,g.books]=await Promise.all([models(),loadSpellbooks()])
 for(const name of ['hero','sage','smith']){g[name]=g.actor(name);g.scene.add(g[name].root)}
 g.life=inhabitants(g);g.enter=enter;g.town=()=>{switchWorld(-1);for(const e of g.foes)g.scene.remove(e.actor.root);g.fx.step(99);for(const h of g.hazards)h.mesh.visible=false;for(const b of g.arrows)b.m.visible=false};g.fx=effects(g.scene);g.input=controls();g.ui=makeUI(g);g.preview=player()
 g.attack=()=>attack(g);g.start=start;g.commit=()=>{g.p.stage=quest(g.p);save(g)}
 g.ui.title();expose()
 renderer.setAnimationLoop(frame)
}
init().catch(e=>{document.getElementById('veil').textContent=strings.ko.fail;console.error(e)})
