import {introduction,gate} from './seals.js'
import {at,dist,points,restored,arena,regions} from './data/regions.js'
import {canForge,forge} from './items.js'
import {maxHP,maxMP} from './player.js'
export function quest(p){
 if(p.duel)return 7
 if(!p.met)return 0
 if(p.zone<0)return p.finished?6:1
 if(!p.books.includes(p.zone))return 2
 if(restored(p))return canForge(p)?4:5
 return p.defeated.length<regions[p.zone].mobs.length?3:7
}
export function target(g){
 const p=g.p,obj=points(p)
 return [obj.sage,obj.gate,g.companion,g.foes.find(e=>e.hp&&!e.boss),obj.smith,obj.portal,obj.gate,g.boss][p.stage]||at(arena)
}
export function nearby(g){
 const p=g.p,all=points(p)
 if(p.duel)return
 if(p.zone<0){
   const local=g.locals.find(h=>dist(p,h)<2.3&&dist(p,h)<dist(p,all.gate))
   if(local)return local
   if(dist(p,all.gate)<4&&p.met)return 'gate'
   if(dist(p,all.sage)<3.9)return 'sage'
   if(dist(p,all.smith)<3.5)return 'smith'
   if(dist(p,all.gate)<4)return 'gate'
 }else{
   if(p.stage===2&&dist(p,g.companion)<5.6)return g.companion
   if(all.smith&&canForge(p)&&dist(p,all.smith)<7.65)return 'smith'
   if(all.portal&&dist(p,all.portal)<6.25)return 'portal'
 }
}
export function finish(g){
 const {p,ui,s}=g

 g.director.run('arrival',4.32,()=>ui.dialog('sage',[s.openedGate,...s.final,s.entry],()=>{
   p.finished=true;g.sound.accent('level',.56,1);ui.ending();g.commit()
 }))
}
export function interact(g){
 const {p,ui,s}=g
 if(g.mode==='dialog')return ui.advance()
 if(g.mode!=='play'||p.dead)return
 if(g.restoring){g.restoring=0;g.boss.fall=1;g.boss.actor.root.visible=false;g.fx.step(99);g.ui.hint(3);return}
 const who=nearby(g)
 function learn(i){
   if(!p.books.includes(i))p.books.push(i)
   g.sound.play('get');g.commit();ui.acquired(i)
 }
 if(p.zone<0&&p.cleared===5&&!p.finished){
   if(who==='gate')return gate(g)
   if(who==='sage')return introduction(g)
 }
 if(who==='sage'){
   if(!p.met)ui.dialog(who,s.intro,()=>{p.met=true;g.commit();ui.play()})
   else ui.dialog(who,[p.finished?s.final[1]:s.again])
 }
 if(who==='gate')p.met?ui.travel():ui.toast(s.tasks[0])
 if(who==='smith')ui.dialog(who,[canForge(p)?s.trade:s.visit],()=>canForge(p)?forge(g):ui.play())
 if(who?.data){
   const h=who.data,book=g.books[p.zone]
   const line=book?(['author','writer'].includes(h.line)&&h.authorBook===book.id?s[h.line]:s.normal):h.line==='guide'?s.directions:s.refill
   const role=document.documentElement.lang==='ko'?h.roleKo:h.roleEn
   const text=line.replace('{name}',h.name).replace('{role}',role).replace('{journal}',book?.journal||'')
   ui.dialog(h,[text],()=>{
     if(book)return learn(p.zone)
     if(h.line==='refill'){
       p.hp=maxHP(p);p.mp=maxMP(p);g.fx.ring(p,3,0x86ffec,.9);g.sound.play('get');g.commit()
     }
     ui.play()
   })
 }
 if(who==='portal'){
   g.enter(-1)
   if(p.cleared===regions.length&&!p.finished)introduction(g)
 }
}
