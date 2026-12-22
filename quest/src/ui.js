import {portrait as cameo} from './portraits.js'
import {certificate} from './certificate.js'
import {helpers} from './data/helpers.js'
import * as T from 'three'
import {strings} from './data/strings.js'
import {regions,points,dist} from './data/regions.js'
import {maxMP,maxHP,power,need} from './player.js'
import {target,nearby} from './quests.js'
import {config,initialLanguage} from './config.js'
import {observeFilm} from './watch.js'
import {load,erase} from './save.js'
import {height} from './world.js'
import {plan,scale as townScale} from './villagemap.js'
import {icon,crest} from './icons.js'
import {blades,collectedPower} from './items.js'
import {spells,value} from './magic.js'
import {rank as specialRank,minions} from './special.js'
import {bearing,noisy} from './combat.js'
const $=id=>document.getElementById(id)
const btn=(id,text,cls='')=>`<button id="${id}" class="${cls}">${text}</button>`
const orb=(id,k,title)=>`<button class="orb" id="${id}" aria-label="${title}" title="${title}">${icon(k)}</button>`
const safe=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const on=(id,fn)=>{if($(id))$(id).onclick=fn}
const link='target="_blank" rel="noopener noreferrer"'
const view=$('veil'),hud=$('hud')
export function makeUI(g){
 let floats=[],advance,timeout,powerTimer,revealTimer,lang=initialLanguage,labels=[],back,stopWatching,hintTimer
 const s=()=>g.s
 function language(l){
   lang=l;g.s=strings[l];document.documentElement.lang=l;document.title=g.s.title
 }
 language(lang)
 function panel(mode,html,onBack){
   if(mode!=='play')$('vfx').hidden=true
   if(stopWatching){stopWatching();stopWatching=null}
   clearTimeout(revealTimer);view.onclick=null
   if($('spellPower'))$('spellPower').hidden=true
   g.mode=mode.split(' ')[0];g.sound.panel(g.mode);if(g.mode!=='skill')g.input.reset();back=onBack
   const video=$('film')
   if(video){video.pause();video.removeAttribute('src');video.load()}
   view.className=mode;view.hidden=mode==='play';view.innerHTML=html;view.scrollTop=0
   hud.hidden=!['play','dialog'].includes(mode)
   if(mode!=='play')$('notice').className=''
   on('close',back)
 }
 function soundButton(){return orb('sound',g.sound.muted?'mute':'sound',g.sound.muted?s().unmute:s().mute)}
 function bindSound(){
   on('sound',()=>{g.sound.muted=!g.sound.muted;$('sound').outerHTML=soundButton();bindSound()})
 }
 const langs=()=>`<div class="langs">${icon('globe')}${btn('ko','한국어',lang==='ko'?'chosen':'')}${btn('en','English',lang==='en'?'chosen':'')}</div>`
 function bindLang(fn){for(const l of ['ko','en'])on(l,()=>{language(l);fn()})}
 function title(){
   g.sound.song('');g.director.clear();if(g.started)g.town();g.started=false;hud.innerHTML='';floats=[];labels=[]
   const a=s(),has=load()
   panel('title',`<div class="top">${langs()}${soundButton()}</div>
    <div class="brand">${crest}<h1><span>PPEL</span> ${a.title.slice(5)}</h1><p>${a.sub}</p><small>${a.introTime}</small></div>
    <nav>${has?btn('resume',icon('play')+a.resume,'primary'):''}
    ${btn('start',(has?'':icon('play'))+a.start,has?'secondary':'primary')}${btn('guide',icon('pad')+a.guide,'bare')}<a class="button classic" href="${config.homeUrl}">${icon('globe')}${a.lab}</a></nav>`)
   on('start',()=>has?confirmNew():g.start());on('resume',()=>g.start(has))
   on('guide',()=>guide(title));bindLang(title);bindSound()
 }
 function confirmNew(){
   panel('modal',`<section><h3>${s().reset}</h3><footer>${btn('cancel',s().cancel)}${btn('new',s().start,'primary')}</footer></section>`,title)
   on('new',()=>g.start());on('cancel',title)
 }
 const close=()=>orb('close','close',s().close)
 function guide(done){
   const a=s(),t=g.touch,key=k=>'<kbd>'+k+'</kbd>'
   const pairs=[[a.move,t?a.stick:['W','A','S','D'].map(key).join('')],[a.look,t?a.tap:a.drag],[a.hit,t?icon('sword'):key('J')+' '+a.left],[a.spells,t?spells.map(e=>icon(e.icon)).join(''):[1,2,3,4,5].map(key).join('')],[a.roll,t?icon('roll'):key('Shift')],[a.use,t?icon('talk'):key('E')],[a.bag,t?icon('bag'):key('Tab')],[a.menu,t?icon('menu'):key('Esc')]]
   panel('modal',`<section>${close()}<h2>${icon('pad')}${a.guide}</h2>${pairs.map(([k,v])=>row(k,v)).join('')}<p class="hold">${a.hold}</p></section>`,done)
 }
 function row(k,v){return `<div class="row"><span>${k}</span><b>${v}</b></div>`}
 function play(){
   panel('play','');tick()
   if(g.p.zone===-1&&!g.p.hints.dodge&&g.p.met){
     g.p.hints.dodge=true;dodgeTip()
   }
   if(g.p.met&&!g.p.hints.hello){g.p.hints.hello=true;hint(0)}
   if(g.p.zone===0&&g.p.stage===3&&!g.p.defeated.length&&!g.p.hints.fieldDodge){
     g.p.hints.fieldDodge=true;dodgeTip()
   }
 }
 function dodgeTip(){
   const el=$('dodgeTip')
   el.textContent=lang==='ko'?'붉게 빛날 때 구르면 완벽 회피, HP가 조금 찹니다.':'Roll as it glows red for a perfect dodge and a little HP.'
   el.hidden=false
   $('roll')?.classList.add('point')
   setTimeout(()=>{el.hidden=true;$('roll')?.classList.remove('point')},4700)
 }
 function menu(){
   const a=s()
   const opts=g.sound.settings
   const range=(k,name)=>`<label>${name}<input id="${k}" type="range" min="0" max="1" step=".01" value="${opts[k]}"><output>${Math.round(opts[k]*100)}%</output></label>`
   panel('modal',`<section class="menu">${close()}<h2>${a.menu}</h2>${langs()}
     ${range('music',a.volume)}${range('sfx',a.soundFX)}
     <label>${a.quality}<select id="quality">${a.options.map((n,i)=>`<option value="${i}" ${opts.quality===i?'selected':''}>${n}</option>`).join('')}</select></label>
     <label>${a.shake}${btn('shake',opts.shake?a.on:a.off)}</label>
     ${btn('go',a.go,'primary')}${btn('guide',a.guide)}${btn('home',a.home)}</section>`,play)
   for(const k of ['music','sfx'])$(k).oninput=e=>{
     g.sound.change(k,+e.target.value);e.target.nextSibling.value=Math.round(e.target.value*100)+'%'
   }
   $('quality').onchange=e=>{g.sound.change('quality',+e.target.value);g.display.reset()}
   on('shake',()=>{g.sound.change('shake',!opts.shake);menu()})
   bindLang(()=>{setup();menu()});on('go',play);on('home',()=>{g.commit();title()});on('guide',()=>guide(menu))
 }
 function portrait(h,role=true){
   return `<figure>${role?cameo(h.model):`<img src="${h.photo}" alt="">`}<figcaption>${safe(h.name)}</figcaption>${role?'<small>'+safe(lang==='ko'?h.roleKo:h.roleEn)+'</small>':''}</figure>`
 }
 function dialog(who,lines,done=play){
   let i=0
   const show=()=>{
     const person=typeof who==='object',boss=who==='bossName'
     const head=person?s().helper:boss?s().bosses[g.p.zone]:s()[who]
     const linesLeft=lines.length>1?`<small>${i+1} / ${lines.length}</small>`:''
     const accept=person&&g.p.zone>=0
     const face=person?portrait(who):who==='smith'||who==='sage'?'<figure>'+cameo(who)+'</figure>':''
     panel('dialog',`<article class="${face?'conversation':''}">
       ${face}<div><header>${icon('star')}${head}${linesLeft}</header>
       ${boss?'<div class="motive">'+s().villains[g.p.zone]+'</div>':''}
       <p>${safe(lines[i])}</p>${btn('next',(accept?s().take:s().next)+icon('right'),'bare')}</div></article>`,()=>advance())
     advance=()=>{if(++i<lines.length)show();else done()}
     const article=view.querySelector('article')
     let armed=false
     article.onpointerdown=()=>{armed=true}
     article.onclick=e=>{if(armed||e.detail===0)advance()}
   }
   show()
 }
 function offer(i,open){
   clearNotice()
   const a=s()
   panel('dialog',`<article class="conversation offer"><figure>${cameo('sage')}</figure><div>
     <header>${icon('star')}${a.sage}</header><p>${safe(a.needBook)}</p>
     <div class="choiceBook">${icon('lock')} ${safe(a.spellsList[i])}</div>
     <div class="choices">${btn('readBook',a.readBook)}${btn('goGate',a.goGate+icon('right'),'primary')}</div>
     </div></article>`,play)
   advance=play
   on('readBook',open);on('goGate',play)
 }
 function powerLabel(i){
   if(!g.p.unsealed[i])return icon('lock')+' '+s().seal.replace('{n}','<strong>'+g.books[i].impactFactor.toFixed(1)+'</strong>')+' (IF)'
   return `${s().magicPower} <strong>${g.books[i].impactFactor.toFixed(1)}</strong> (IF)`
 }
 function showPower(i){
   const el=$('spellPower')
   clearTimeout(powerTimer)
   el.className=g.books[i].rarity
   el.innerHTML=icon(spells[i].icon)+powerLabel(i)
   el.hidden=false
   powerTimer=setTimeout(()=>el.hidden=true,1800)
 }
 function bag(){
   const p=g.p,a=s()
   const slots=Array.from({length:regions.length},(_,i)=>{
     if(!p.books.includes(i))return `<button disabled aria-label="${a.locked}">${icon('lock')}</button>`
     const grade=g.books[i].rarity
     return btn('slot'+i,`${icon(spells[i].icon)}<b>${a.spellsList[i]}</b><small>${powerLabel(i)}</small>`,'known '+grade)
   })
   panel('bag modal',`<section>${close()}<h2>${icon('bag')}${a.bag}</h2><div class="gear">${icon('sword')}<b>${a.swords[p.sword]}</b><span>${a.power} ${power(p)}</span></div>
    <div class="materials"><span>${icon('coin')}${a.gold} ${p.gold}</span><span>${icon('gem')}${a.ore} ${p.ores.filter(Boolean).length+p.materials}</span></div>
    <div class="collection"><h3>${a.books} <small>${p.books.length} / ${regions.length}</small></h3>
    <div class="total">${icon('star')}${a.totalPower} <strong>${collectedPower(g).toFixed(1)}</strong></div></div>
    <div class="slots">${slots.join('')}</div></section>`,play)
   for(const i of p.books)on('slot'+i,()=>book(i,'bag'))
 }
 // The seal and corner ornaments are shared by the closed book and its cover.
 const corners=`<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M3 59V3H59M3 39L39 3M11 24V11H24M3 50L10 43V39L39 10H43L50 3"/><path fill="currentColor" d="M25 25L36 22L28 28L22 36Z M3 55L6 59L3 63L0 59ZM55 3L59 0L63 3L59 6Z"/></svg>`
 const trim=`<div class="trim" aria-hidden="true">${corners.repeat(4)}</div>`
 function seal(i){
   return `<div class="seal">
    <svg class="orbit" viewBox="0 0 160 160" aria-hidden="true">
     <circle cx="80" cy="80" r="64"/><circle cx="80" cy="80" r="54"/>
     <circle cx="80" cy="80" r="59" stroke-dasharray="1 6.13" stroke-width="2"/>
     <path d="M80 7 153 80 80 153 7 80Z M34 34H126V126H34Z" opacity=".78"/>
     ${[0,90,180,270].map(r=>`<g transform="rotate(${r} 80 80)"><path fill="currentColor" d="M80 0 83 13 91 16 83 19 80 31 77 19 69 16 77 13Z"/><path d="M34 26 42 34 34 42 26 34Z" fill="var(--deep)"/><circle cx="34" cy="34" r="2" fill="currentColor"/></g>`).join('')}
    </svg>${icon(spells[i].icon)}</div>`
 }
 function sparks(grade){
   if(grade!=='legendary')return ''
   return `<div class="sparks" aria-hidden="true">${Array.from({length:22},(_,n)=>
     `<i style="left:${n%2?83+n*7%14:3+n*5%14}%;top:${8+n*39%87}%;animation-delay:${-n*.41}s"></i>`).join('')}</div>`
 }
 function rank(grade){
   return `<div class="rank">${icon('star')}${s()[grade]} ${s().grimoire}${icon('star')}</div>`
 }
 function acquired(i){
   const a=s(),grade=g.books[i].rarity
   const open=()=>book(i)
   panel('acquired modal',`<div class="prize ${grade}" role="status">
     <div class="aura"><div class="codex">${trim}${seal(i)}</div>${sparks(grade)}</div>
     ${rank(grade)}<h2>${a.spellsList[i]}</h2><div class="if">${powerLabel(i)}</div>
</div>`,open)
   view.onclick=e=>{if(view.contains(e.target))open()}
   revealTimer=setTimeout(open,1450)
 }
 function book(i,from='play'){
   if(!g.p.opened.includes(i)){g.p.opened.push(i);g.commit()}
   const a=s(),spell=spells[i],f=g.books[i],grade=f.rarity
   const {video,poster,vtt}=f.film(lang)
   const different=f.filmDoi&&f.filmDoi!==f.doi
   const subtitle=lang==='ko'||different?f.filmTitle[lang]:''
   const note=different?'<small class="filmNote">'+safe(f.filmNote[lang])+'</small>':''
   const done=typeof from==='function'?from:from==='bag'?bag:play
   const effect=a.effects[i].replace('{n}',value(g,i))
   panel('book modal',`<div class="folio ${grade}">${close()}
    <div class="page left">${trim}${sparks(grade)}${rank(grade)}
     ${seal(i)}<h2>${a.spellsList[i]}</h2>
     <div class="if">${powerLabel(i)}</div>
     <div class="imprint"><span>${safe(f.journal)}</span> · ${f.year}</div>
     <p>${a.descriptions[i]}</p>
     <small class="counter">${icon('shield')}${a.blocks} · ${a.problems[i]}</small>
     <div class="measure">${effect}</div>
     <div class="stats"><b>${i===4?a.charge+' · ':''}MP ${spell.mp}</b><b>${a.cool} ${spell.cd}${a.sec}</b></div>
    </div>
    <div class="page right">
     <div class="paper">${a.paper}</div>
     <h3 lang="en">${safe(f.paperTitle)}</h3>
     ${subtitle?`<p class="subtitle">${safe(subtitle)} ${note}</p>`:''}
     <a href="https://doi.org/${f.doi}" ${link}>${f.doi} ${icon('link')}</a>
     <button id="poster" aria-label="${a.play}"><img src="${poster}" alt=""><span>${icon('play')}</span></button>
    </div></div>`,done)
   const paper=g.director.art('grimoire_page'),spread=view.querySelector('.folio')
   function decorate(){
     if(!paper.naturalWidth||!spread.isConnected)return
     spread.style.setProperty('--parchment','url("'+paper.src+'")')
     spread.classList.add('illustrated')
   }
   if(paper?.complete)decorate()
   else paper?.addEventListener('load',decorate,{once:true})
   on('poster',()=>{
     panel('video modal',`<div class="screen">${close()}
      ${different?'<div class="filmTitle">'+safe(subtitle)+' '+note+'</div>':''}<video id="film" controls autoplay playsinline poster="${poster}" src="${video}"><track kind="subtitles" label="${lang==='ko'?'한국어':'English'}" src="${vtt}" srclang="${lang}" default></video>
      ${different?`<a class="filmLink" href="https://doi.org/${f.doi}" ${link}>${f.doi} ${icon('link')}</a>`:''}
      <div id="coverage"></div><div id="unseal" hidden>${icon('star')} ${a.unlocked} <strong>0.0</strong> (IF)</div></div>`,()=>book(i,from))
     const v=$('film')
     v.onerror=()=>{if(g.mode==='video')toast(a.videoFail)}
     stopWatching=observeFilm(g,i,lang,v,fraction=>{
       txt('coverage',a.watch+' '+Math.floor(fraction*100)+'%')
     },()=>{
       const el=$('unseal'),start=performance.now()
       el.hidden=false
       function count(t){
         if(!el.isConnected)return
         const k=Math.max(0,Math.min(1,(t-start)/1300))
         el.querySelector('strong').textContent=(f.impactFactor*(1-(1-k)**3)).toFixed(1)
         if(k<1)requestAnimationFrame(count)
       }
       requestAnimationFrame(count)
     })
   })
 }
 function smith(){
   g.director.run('forge',2.38,play,g.p.sword)
 }
 function travel(){
   const a=s(),p=g.p
   const spot=r=>[50+33*Math.sin(r.angle),50-38*Math.cos(r.angle)]
   panel('travel modal',`<section>${close()}<h2>${a.travel}</h2><div class="compass">
    <svg class="ways" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><ellipse cx="50" cy="50" rx="33" ry="38"/>
     ${regions.map((r,i)=>{const [x,y]=spot(r);return `<path class="${i<p.cleared?'open':i===p.cleared?'next':''}" style="--land:${tone(i)}" d="M50 50L${x} ${y}"/>`}).join('')}</svg>
    <b>${icon('star')}${a.town}</b>
    ${regions.map((r,i)=>`<button id="zone${i}" class="${p.cleared===i?'primary':''}" style="--land:${tone(i)};--x:${spot(r)[0]}%;--y:${spot(r)[1]}%" ${i>p.cleared?'disabled':''}>
      ${i>p.cleared?icon('lock'):i===p.cleared?icon('play'):icon('star')} ${i+1} · ${a.zones[i]}</button>`).join('')}</div>
    ${p.finished||p.cleared>=regions.length?'':`<p>${g.touch?'':'<kbd>E</kbd> '}${a.nextLand} · ${a.zones[p.cleared]}</p>`}</section>`,play)
   regions.forEach((_,i)=>on('zone'+i,()=>g.enter(i)))
 }
 function endButtons(){
   return `<footer><a class="button primary" href="${config.homeUrl}">${s().lab} ${icon('right')}</a>
    ${btn('restart',s().restart)}${btn('explore',s().explore)}
    ${config.contactUrl?`<a class="button" href="${config.contactUrl}">${s().contact}</a>`:''}</footer>`
 }
 function bindEnd(){
   on('explore',()=>{g.sound.resumeField();g.sound.song('field');play()});on('restart',()=>{erase();g.start()})
 }
 function contact(){
   const {address}=config.contactEmail,lines=config.contactEmail[lang]
   const markup=`<div class="skyText"><h2>${lines[0]}</h2>
     <div class="email"><a href="mailto:${address}">${safe(address)}</a>${btn('copy',s().copy)}</div>
     <p>${lines[1]}</p></div>`
   function bind(){
     on('copy',async()=>{
       try{await navigator.clipboard.writeText(address);txt('copy',s().copied)}
       catch{
         const input=document.createElement('textarea');input.value=address
         document.body.append(input);input.select()
         if(document.execCommand('copy'))txt('copy',s().copied)
         input.remove()
       }
     })
   }
   g.sound.accent('spell',.42,.91,.19)
   g.director.run('contact',3.38,()=>{
     const canvas=$('stage')
     panel('farewell',markup+endButtons()+'<small>'+s().credit+'</small>',()=>{g.sound.resumeField();g.sound.song('field');play()})
     view.prepend(canvas);bind();bindEnd()
   },0,markup)
   bind()
 }
 function ending(){
   const a=s()
   panel('ending modal',`<div class="credits">${close()}
    <canvas id="certificate" role="img"></canvas>
    <div class="certActions">${btn('download',a.download)}${btn('continue',a.continue+icon('right'),'primary')}</div>
    <h3>${icon('star')}${a.thanks}${icon('star')}</h3>
    <div class="portraits">${helpers.map(h=>portrait(h,false)).join('')}</div>
    <p class="total">${icon('star')}${a.totalPower} <strong>${collectedPower(g).toFixed(1)}</strong></p>
    ${endButtons()}<small>${a.credit}</small></div>`,contact)
   on('download',certificate(g,$('certificate')))
   on('continue',contact);bindEnd()
 }
 function say(h,text){
   const b=$('hint')
   b.hidden=false;b.dataset.tip=h.id
   b.innerHTML=icon('star')+'<div><b>'+safe(h.name)+'</b> '+text+'</div>'
   clearTimeout(hintTimer);hintTimer=setTimeout(()=>b.hidden=true,2500)
 }
 function hint(i){
   const b=$('hint')
   if(!b||!b.hidden&&(b.dataset.tip===String(i)||i===4&&b.dataset.tip==='5'))return
   b.hidden=false;b.dataset.tip=i
   b.innerHTML=icon('star')+'<div><b>'+s().spirit+'</b> '+(i===5?s().counter[g.p.zone]:s().tips[i])+'</div>'
   clearTimeout(hintTimer);hintTimer=setTimeout(()=>b.hidden=true,2900)
 }

 function toast(t,kind=''){
   if(g.boss?.seen&&$('introBoss')&&!$('introBoss').hidden&&g.mode==='play'){
     if(t===g.s.wrong||g.s.broken.some(v=>t.startsWith(v)))$('introBoss').hidden=true
   }
   clearTimeout(timeout);$('notice').textContent=t;$('notice').className='visible '+kind
   timeout=setTimeout(()=>$('notice').className='',2200)
 }
 function introBoss(i){
   const card=$('introBoss')
   card.style.setProperty('--land',i===5?'#ff6a4c':tone(i))
   card.innerHTML='<small>'+s().types[i]+'</small><b>'+(i===5?s().lord:s().bosses[i])+'</b><div>'+s().briefs[i]+'</div>'
   show(card,2500)
 }
 const tone=i=>'#'+regions[i].color.toString(16).padStart(6,'0')
 function show(card,duration){
   card.hidden=false
   card.getAnimations().forEach(a=>a.cancel())
   card.animate([{opacity:0},{opacity:1,offset:.1},{opacity:1,offset:.88},{opacity:0}],{duration}).onfinish=()=>card.hidden=true
 }
 // The name of a place crosses the sky when the hero arrives.
 function arrive(i){
   const card=$('arrival'),a=s()
   if(!card)return
   card.style.setProperty('--land',i<0?'#ffd98a':tone(i))
   card.innerHTML='<b>'+(i<0?a.town:a.zones[i])+'</b><i></i><small>'+(i<0?a.realm:g.p.cleared>i?a.healed:a.realms[i])+'</small>'
   show(card,3100)
 }
 function setup(){
   labels=[];floats=[]
   const a=s()
   hud.className=g.touch?'mobile':''
   hud.innerHTML=`<div id="wound"></div><div id="chain" hidden></div>
   <div id="limit" hidden>${a.special}<div class="bar"><i></i></div><span></span></div>
   <div id="status"><div id="level"></div><div id="meters">${['hp','mp','xp'].map(k=>`<div class="bar ${k}"><u></u><i id="${k}"></i><small id="${k}T"></small></div>`).join('')}</div></div>
   <div id="goods">${icon('coin')}<span id="gold"></span>${icon('sword')}<span id="blade"></span></div>
   <div id="task">${icon('star')}<b id="goal"></b></div><div id="route"><span id="bearing">➤</span><span id="metersLeft"></span></div>
   <div id="help" hidden></div><div id="tools">${soundButton()}${orb('bag','bag',a.bag)}${orb('menu','menu',a.menu)}</div>
   <div id="map"><canvas width="360" height="360" aria-label="${a.map}"></canvas><b>N</b><span id="place"></span></div>
   <div id="introBoss" hidden></div><div id="arrival" hidden></div><div id="sigil" hidden></div>
   <div id="boss" hidden class="${g.p.duel?'duel':''}"><b id="bossTitle"></b><span id="bossType"></span><span id="adds" hidden></span><div class="bar hp"><u></u><i id="bossLife"></i><small id="bossValue"></small></div><div class="bar poise"><i id="poise"></i></div><strong id="warning"></strong></div>
   <div id="condition" hidden></div>
   <div id="generator" hidden>${icon('storm')}<span>${a.charge}</span><div class="bar"><i id="fill"></i></div><b id="percent"></b></div>
   <div id="labels"></div><div id="beats"></div><div id="together" hidden></div><div id="sweep" hidden></div><div id="dodgeTip" hidden></div><div id="prompt"></div><div id="spellPower" role="status" hidden></div>
   <div id="hint" hidden></div><div id="actions">${spells.map(({icon:k},i)=>`<button id="spell${i}" class="orb spell" aria-label="${a.spellsList[i]}">${icon(k)}<small>${i+1}</small><em>${icon('lock')}</em><b id="cd${i}"></b><span class="stars" aria-hidden="true"></span><span class="flames" aria-hidden="true"></span></button>`).join('')}
    ${g.touch?orb('hit','sword',a.hit)+orb('roll','roll',a.roll)+orb('use','talk',a.use):''}</div>
    ${g.touch?'<div id="stick"><i></i></div>':`<div id="keys"><span><kbd>J</kbd>${a.hit}</span><span><kbd>Shift</kbd>${a.roll}</span></div>`}`
   bindSound();on('bag',bag);on('menu',menu)
   for(const [id,code] of Object.entries({spell0:'Digit1',spell1:'Digit2',spell2:'Digit3',spell3:'Digit4',spell4:'Digit5',roll:'ShiftLeft',use:'KeyE',hit:'KeyJ'})){
     const el=$(id);if(!el)continue
     el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);g.input.press(code)}
     el.onlostpointercapture=()=>g.input.keys.delete(code)
   }
   if(g.touch)g.input.stick($('stick'))
   on('prompt',()=>g.input.press('KeyE'))
   if(g.p.duel)return
   for(const h of g.locals)labels.push({o:h,key:'helper',h:2.56,el:label('tag ally')})
   for(const [k,o] of Object.entries(points(g.p)))if(k!=='altar')labels.push({o,key:k,h:['gate','portal'].includes(k)?3.88:k==='sage'?3.09:2.81,el:label('tag')})
   for(const e of g.foes)if(!e.boss)labels.push({o:e,key:g.p.zone===1?'memoryBat':e.kind,h:e.kind==='drone'?2.88:e.kind==='bat'?2.39:2.05,el:label('tag enemy')})
 }
 function label(cls){
   const el=document.createElement('div');el.className=cls;$('labels').append(el);return el
 }
 function together(n){
   const badge=$('together')
   badge.textContent=n+s().together
   badge.hidden=false
   badge.animate([{scale:'.62',opacity:0},{scale:'1.14',opacity:1,offset:.11},{scale:'1',offset:.22},{opacity:1,offset:.78},{opacity:0}],{duration:1680}).onfinish=()=>badge.hidden=true
 }
 function impacts(hit,n,last){
   const rack=$('beats')
   if(rack.main&&rack.main!==hit&&performance.now()<rack.until&&!hit.strong)return
   if(hit.strong){
     rack.main=hit
     rack.until=performance.now()+(last?730:270)
   }
   clearTimeout(rack.expiry);rack.expiry=setTimeout(()=>rack.replaceChildren(),1540)
   // Whole numbers only. The shares of one blow still add up to its total.
   const total=Math.max(1,Math.round(hit.sum)),share=Math.max(1,total-(hit.shown||0))
   hit.shown=total
   if(!hit.row){
     rack.replaceChildren()
     rack.dataset.rank=+hit.strong||0
     hit.row=document.createElement('div')
     hit.sumEl=document.createElement('b')
     rack.append(hit.sumEl,hit.row)
   }
   hit.sumEl.textContent=hit.index+' HIT  '+total.toLocaleString('en-US')
   hit.sumEl.animate([{scale:'1.16'},{scale:'1'}],{duration:103})
   const el=document.createElement('span')
   el.textContent=share.toLocaleString('en-US')
   if(last)el.className='last'
   hit.row.append(el)
   if(el.textContent.length>=5)el.style.fontSize=last?'1.11em':'.91em'
   if(last||!hit.e.hp)for(const child of [hit.row,hit.sumEl]){
     child.animate([{opacity:1},{opacity:0}],{duration:380,delay:620}).onfinish=()=>child.remove()
   }
 }
 const whole=n=>Math.max(1,Math.round(n)).toLocaleString('en-US')
 function float(o,text,cls,h){
   const amount=cls==='hit'?Number(text):0
   if(cls==='hit'){
     const last=floats.findLast(f=>f.o.x===o.x&&f.cls==='hit'&&g.time-f.time<.24)
     if(last){last.el.textContent=whole(last.amount+=amount);return}
   }
   text=String(text).replace(/\d+(\.\d+)?/g,n=>whole(+n))
   if(cls==='heal'){
     const el=label('float heal')
     el.textContent=text
     el.animate([{transform:'translate(-50%,0)'},{offset:.72,opacity:1},{transform:'translate(-50%,-48px)',opacity:0}],{duration:1250}).onfinish=()=>el.remove()
     return
   }
   if(cls==='gold'){
     for(const f of floats)if(f.cls==='gold')f.time=-10
   }
   const el=label('float '+cls);el.textContent=text;floats.push({el,o:{x:o.x,z:o.z},h,time:g.time,cls,amount,side:cls==='gold'?0:Math.random()*26-13})
 }
 const v=new T.Vector3(),occupied=[]
 function position(el,o,h,offset=0){
   v.set(o.x,height(o.x,o.z)+h,o.z).applyMatrix4(g.scene.matrixWorld).project(g.cam)
   const ok=v.z<1&&v.z>0&&Math.abs(v.x)<1&&Math.abs(v.y)<.89
   if(!ok){if(!el.hidden)el.hidden=true;return}
   let x=(v.x+1)*innerWidth*.5+offset,y=(1-v.y)*innerHeight*.5
   // Avoid alternating forced layout and transforms on every number.
   if(el.measureKey!==innerWidth+' '+innerHeight+el.textContent){
     el.hidden=false
     el.measureKey=innerWidth+' '+innerHeight+el.textContent
     el.half=el.offsetWidth/2+3;el.tall=el.offsetHeight
   }
   const edge=el.half
   if(el.classList.contains('ally'))x=Math.max(edge,Math.min(innerWidth-edge,x))
   const heightPx=el.tall
   if(el.classList.contains('tag')){
     for(const box of occupied){
       if(Math.abs(x-box.x)<edge+box.edge&&y>box.top-3&&y-heightPx<box.bottom+3)y=box.top-4
     }
   }
   const blocked=g.boss?.seen&&y-heightPx<(innerWidth<innerHeight?innerHeight*.235:innerHeight*.17)||x<edge||x>innerWidth-edge||y<45||(y-heightPx<innerHeight*.29&&(x<innerWidth*.25||x>innerWidth*.76))
   if(blocked||occupied.some(b=>Math.abs(x-b.x)<edge+b.edge&&y>b.top-2&&y-heightPx<b.bottom+2)){el.hidden=true;return}
   if(el.hidden)el.hidden=false
   occupied.push({x,top:y-heightPx,bottom:y,edge})
   el.style.transform=`translate(${x}px,${y}px) translate(-50%,-100%)`
 }
 function minimap(p){
   const c=$('map').firstElementChild.getContext('2d')
   const town=p.zone<0,scale=town?townScale:1.42
   c.setTransform(1.5,0,0,1.5,0,0)
   const pt=(x,z)=>[120+x*scale,120+(z-(town?65:0))*scale]
   const hue=town?'#e8c37a':tone(p.zone)
   function spot(x,z,r,color){
     c.fillStyle=color;c.beginPath();c.arc(...pt(x,z),r,0,Math.PI*2);c.fill()
   }
   if(town){
     c.drawImage(plan(),0,0,240,240)
     for(const h of g.locals||[]){spot(h.x,h.z,4.4,'#3a2a2a');spot(h.x,h.z,3,'#fff3d6')}
   }else{
     const ground=c.createRadialGradient(120,120,10,120,120,122)
     ground.addColorStop(0,'#274560');ground.addColorStop(1,'#0c1a30')
     c.fillStyle=ground;c.fillRect(0,0,240,240)
     c.strokeStyle='#bfe6ff14';c.lineWidth=2
     for(let k=20;k<240;k+=40){c.beginPath();c.moveTo(k,0);c.lineTo(k,240);c.moveTo(0,k);c.lineTo(240,k);c.stroke()}
     // The road, the court of the guardian and a printed line down the middle.
     c.lineCap='round';c.strokeStyle='#5d7387';c.lineWidth=26
     c.beginPath();c.moveTo(...pt(0,70));c.lineTo(...pt(0,-58));c.stroke()
     spot(0,-66,30,'#5d7387');spot(0,-66,25,'#2b2540')
     c.strokeStyle=hue;c.lineWidth=5;c.setLineDash([12,9]);c.lineDashOffset=-g.time*16
     c.beginPath();c.moveTo(...pt(0,68));c.lineTo(...pt(0,-50));c.stroke();c.setLineDash([])
     c.lineWidth=3;c.beginPath();c.arc(...pt(0,-66),27,0,Math.PI*2);c.stroke()
     for(const e of g.foes)if(e.hp>0){
       const beat=e.boss?11+1.6*Math.sin(g.time*4):5.5
       spot(e.x,e.z,beat+3,'#3a0d1ecc');spot(e.x,e.z,beat,e.boss?'#ff4a58':'#ff7a6c')
       if(e.boss)spot(e.x,e.z,4,'#ffe9c4')
     }
   }
   const goal=target(g)
   if(p.stage!==6&&!p.duel){
     const wave=g.time*.7%1
     c.strokeStyle='#ffe08a';c.globalAlpha=1-wave;c.lineWidth=4
     c.beginPath();c.arc(...pt(goal.x,goal.z),8+wave*17,0,Math.PI*2);c.stroke();c.globalAlpha=1
   }
   for(const [key,o] of Object.entries(points(p))){
     if(town&&key==='gate'){
       // The gate stone is the way to every land.
       const [x,y]=pt(o.x,o.z),r=11+1.2*Math.sin(g.time*3.2)
       c.beginPath();c.moveTo(x,y-r);c.lineTo(x+r*.8,y);c.lineTo(x,y+r);c.lineTo(x-r*.8,y);c.closePath()
       c.lineWidth=4;c.strokeStyle='#123447';c.stroke();c.fillStyle='#4ef6ff';c.fill();continue
     }
     spot(o.x,o.z,9,'#202a35');spot(o.x,o.z,6,{sage:'#ffe271',smith:'#fe8c46'}[key]||'#4ef6ff')
   }
   if(g.companion)spot(g.companion.x,g.companion.z,5,'#7dffe0')
   c.save();c.translate(...pt(p.x,p.z));c.rotate(Math.PI-g.yaw)
   const cone=c.createRadialGradient(0,0,4,0,0,52)
   cone.addColorStop(0,'#fff8d880');cone.addColorStop(1,'#fff8d800')
   c.fillStyle=cone;c.beginPath();c.moveTo(0,0);c.arc(0,0,52,-Math.PI/2-.5,-Math.PI/2+.5);c.closePath();c.fill()
   c.beginPath();c.moveTo(0,-14);c.lineTo(10,10);c.lineTo(0,6);c.lineTo(-10,10);c.closePath()
   c.lineWidth=4;c.strokeStyle='#16384b';c.stroke();c.fillStyle='#fff';c.fill();c.restore()
 }
 function txt(k,v){if($(k).textContent!==String(v))$(k).textContent=v}
 // The pale bar behind the gauge follows late and shows what a blow took.
 function gauge(el,width){
   if(el.wide===width)return
   el.wide=width;el.style.width=width;el.previousElementSibling.style.width=width
 }
 let nextPanel=0,lastPanel
 function tick(){
   if(hud.hidden||!$('meters'))return
   const p=g.p,b=g.boss
   // Keep projected labels and dodge feedback at display speed. Refresh
   // static gauges on changes, with a timer for cooldowns and distance.
   const now=performance.now()
   const refresh=!g.mobile||!g.display.level||now>=nextPanel||
     !lastPanel||lastPanel.node!==$('meters')||lastPanel.hp!==p.hp||
     lastPanel.stage!==p.stage||lastPanel.streak!==p.streak||
     lastPanel.state!==b?.state||lastPanel.bhp!==b?.hp||lastPanel.seen!==b?.seen
   const a=s()
   if(refresh){
     nextPanel=now+60
     lastPanel={node:$('meters'),hp:p.hp,stage:p.stage,streak:p.streak,state:b?.state,bhp:b?.hp,seen:b?.seen}
     const goal=target(g)
     const trauma=$('wound')
     trauma.style.opacity=Math.max(g.red*2.6,p.hp<maxHP(p)*.25?.48+.36*Math.sin(g.time*4.4):0)
     const combo=$('chain')
     combo.hidden=!p.streak||g.time-p.lastHit>2
     if(!combo.hidden&&+combo.dataset.count!==p.streak){
       combo.dataset.count=p.streak
       const praise=a.praise[p.streak/10-1]||''
       if(praise)combo.dataset.word=praise
       if(p.streak%10===3)combo.dataset.word=''
       combo.innerHTML='<b>'+p.streak+'</b> '+a.combo+'<br><small>'+(combo.dataset.word||'')+'</small>'
       combo.animate([{transform:'scale(1.32)'},{transform:'scale(1)'}],{duration:205})
     }
     const sweep=$('sweep'),n=g.horde.chain
     if(n<3){if(!sweep.hidden&&!sweep.leaving){sweep.leaving=true;sweep.animate([{opacity:1,translate:'0'},{opacity:0,translate:'-1.4rem'}],{duration:260}).onfinish=()=>{sweep.hidden=true;sweep.leaving=false;sweep.count=0}}}
     else if(sweep.count!==n){
       const tier=n>=100?4:n>=60?3:n>=30?2:n>=12?1:0,up=tier>(sweep.count?sweep.tier||0:0)
       sweep.hidden=false;sweep.count=n;sweep.tier=tier;sweep.dataset.tier=tier
       sweep.innerHTML='<b>'+n+'</b><span>'+a.swept+'</span>'+(tier?'<em>'+a.sweeps[tier-1]+'</em>':'')
       sweep.firstChild.animate([{scale:up?'1.7':'1.24'},{scale:'1'}],{duration:up?340:130,easing:'ease-out'})
     }
     const meter=$('limit')
     meter.hidden=!p.books.length
     meter.querySelector('i').style.width=p.special*100+'%'
     const percentage=Math.floor(p.special*100)+'%'
     if(meter.lastElementChild.textContent!==percentage)meter.lastElementChild.textContent=percentage
     const level=specialRank(p)
     if(hud.dataset.rank!==String(level)||!meter.dataset.rank){
       hud.dataset.rank=meter.dataset.rank=level
       $('actions').classList.toggle('full',!!level)
       for(const el of $('actions').querySelectorAll('.spell')){
         el.querySelector('.stars').textContent='★'.repeat(level)
         el.querySelector('.flames').innerHTML=level===3?[1,2,3,5,6,7,8].map(k=>'<i style="--k:'+k+'"></i>').join(''):''
       }
     }
     const weapon=$('goods').querySelectorAll('svg')[1]
     if(+weapon.dataset.tier!==p.sword){
       weapon.dataset.tier=p.sword;weapon.style.color='#'+blades[p.sword].color.toString(16).padStart(6,'0')
       weapon.querySelector('path').setAttribute('d',[
         'M3 21 9 15M5 12 12 19M8 14 19 3 22 5 10 16Z',
         'M3 21 9 15M4 10 14 20M7 13 16 4 22 2 20 9 11 17Z',
         'M3 21 9 15M3 10 8 13 14 20M8 12 22 2 12 16M9 15 17 7',
         'M3 21 9 15M3 10 14 21M7 12 19 2H22V6L12 17M5 8 14 17M9 7 17 15',
         'M3 21 9 15M2 7 6 13 11 18 17 22M7 12 14 4 22 2 20 10 12 17M12 9 15 12M18 8 16 6'
       ][p.sword])
     }
     txt('level',p.level);txt('gold',p.gold);txt('blade',a.swords[p.sword])
     for(const [k,n,m] of [['hp',p.hp,maxHP(p)],['mp',Math.floor(p.mp),maxMP(p)],['xp',p.xp,need(p)]]){
       const width=Math.min(100,p.level===12&&k==='xp'?100:n/m*100)+'%'
       gauge($(k),width)
       txt(k+'T',k==='xp'?'':k.toUpperCase()+'   '+Math.ceil(n)+' / '+m)
       if(k==='xp')$('level').style.setProperty('--xp',width)
     }
     txt('goal',p.duel?a.lord:p.zone<0&&p.cleared===5&&!p.finished?a.goDoor:a.tasks[p.stage].replace('{name}',a.bosses[p.zone])+(p.stage===3?' · '+p.defeated.length+' / 5':''))
     $('route').hidden=p.stage===6
     $('bearing').style.transform='rotate('+(g.yaw-bearing(p,goal)-Math.PI/2)+'rad)'
     txt('metersLeft',Math.round(dist(p,goal))+' m')
     txt('place',p.duel?a.door:p.zone<0?a.town:a.zones[p.zone])
     if(p.zone<0||p.stage===3&&p.defeated.length>0)$('help').hidden=true
     else if(p.stage===3||p.stage===7){
       $('help').hidden=false
       txt('help',(g.touch?a.hit:'J')+' · '+a.hold)
     }else $('help').hidden=true
     for(let i=0;i<spells.length;i++){
       const cd=p.cd[i],locked=!p.books.includes(i)
       const button=$('spell'+i)
       button.classList.toggle('lit',!!b?.hinted&&b.seal===i)
       button.classList.toggle('dim',b?.seal===1&&i!==1)
       button.hidden=locked;button.querySelector('em').hidden=!!p.unsealed[i]
       button.classList.toggle('poor',!locked&&cd<=0&&p.mp<spells[i].mp)
       if(cd>0)button.lastCool=cd
       else if(button.lastCool){button.lastCool=0;button.animate([{scale:'1'},{scale:'1.2',filter:'brightness(2)',offset:.3},{scale:'1'}],{duration:420,easing:'ease-out'})}
       $('cd'+i).style.setProperty('--c',cd>0?Math.min(1,cd/spells[i].cd):0)
       if(button.seal!==!!p.unsealed[i]){
         button.seal=!!p.unsealed[i]
         button.title=a.spellsList[i]+' · '+(p.unsealed[i]?a.magicPower+' '+g.books[i].impactFactor.toFixed(1):a.seal.replace('{n}',g.books[i].impactFactor.toFixed(1)))+' (IF)'
       }
       txt('cd'+i,locked?'':cd>0?cd.toFixed(1):'')
     }
     const near=nearby(g),show=(near||g.restoring)&&g.mode==='play'
     $('prompt').hidden=!show
     if(show)txt('prompt',(g.touch?'':'E   ·   ')+(g.restoring?a.skip:near==='gate'?(p.cleared===5&&!p.finished?a.door:a.depart):near==='portal'?a.return:a.talk))
     $('boss').hidden=!b?.seen||b.hp<=0
     if(!$('boss').hidden){
       const i=p.duel?5:p.zone
       const crest=p.duel?(b.stageIndex===5?a.core:a.stamp+' '+(b.stageIndex+1)+'/5 · '+a.seals[b.seal>=0?b.seal:b.shattered]):''
       txt('bossTitle',p.duel?a.lord:a.bosses[i])
       txt('bossType',crest||a.types[i])
       const remaining=minions(g).length+g.horde.count
       $('adds').hidden=false
       txt('adds',a.minions+' '+remaining)
       gauge($('bossLife'),100*b.hp/b.max+'%');txt('bossValue',Math.ceil(b.hp)+' / '+b.max)
       $('poise').style.width=b.poise+'%'
       $('poise').parentElement.hidden=b.final||b.breaks>=2&&!b.stagger
       txt('warning',b.open?a.stun+' '+Math.ceil(b.open)+a.sec:b.stagger?a.stun+' '+Math.ceil(b.stagger)+a.sec:a[b.state==='charge'?'rush':b.state]|| (b.showFor?a[b.castName]:''))
       const timer=(label,n)=>label+' '+Math.ceil(n)+a.sec
       const state=[b.kind==='king'&&(b.stripped?timer(a.stripped,b.stripped):a.armor),
         p.oxide&&timer(a.oxidized,p.oxide),p.forgot&&a.forgot,
         b.mist&&(p.eye||b.reveal?a.detected:a.hidden),noisy(g)&&a.jammed,p.cut&&(b.final?a.stopped:timer(a.stopped,p.cut))].filter(Boolean)
       txt('condition',state.join(' · '))
     }
     $('condition').hidden=$('boss').hidden||!$('condition').textContent
     $('generator').hidden=!p.books.includes(4)
     if(!$('generator').hidden){
       const n=Math.floor(100*p.charge)
       $('fill').style.width=n+'%';txt('percent',n+'%')
       $('spell4').classList.toggle('charging',n<100)
     }
   }
   const badge=$('sigil')
   badge.hidden=!(b?.final&&b.seal>=0&&b.hp>0)
   if(!badge.hidden){
     if(badge.index!==b.seal){
       badge.index=b.seal
       badge.innerHTML=icon(spells[b.seal].icon)+' '+a.seals[b.seal]
       badge.style.color='#'+regions[b.seal].color.toString(16).padStart(6,'0')
     }
     v.set(b.x,height(b.x,b.z)+7.05,b.z).applyMatrix4(g.scene.matrixWorld).project(g.cam)
     badge.style.left=Math.max(52,Math.min(innerWidth-52,(1+v.x)*innerWidth/2))+'px'
     badge.style.top=Math.max(innerHeight*(innerWidth<innerHeight?.31:.2),(1-v.y)*innerHeight/2)+'px'
   }
   occupied.length=0
   for(const {o,key,h,el} of labels){
     if(g.restoring&&!o.data||dist(p,o)>15||(b?.seen&&o.level&&!o.minion)||o.hp===0||g.mode!=='play'){if(!el.hidden)el.hidden=true;continue}
     const name=key==='gate'&&p.cleared===5&&!p.finished?a.door:o.data?o.data.name:o.level?a[key]+'  Lv '+o.level:a[key]
     if(o.level){
       if(el.dataset.hp!=o.hp){el.innerHTML=name+'<div><i style="width:'+100*o.hp/o.max+'%"></i></div>';el.dataset.hp=o.hp}
     }else if(el.textContent!==name)el.textContent=name
     position(el,o,h+(o.lift||0))
   }
   floats=floats.filter(f=>{
     const t=g.time-f.time
     if(t>1.24||dist(f.o,p)>25){f.el.remove();return false}
     if(f.cls==='gold'){
       // Reserve a separate row below the objective for drops.
       f.el.style.transform='translateY('+(-t*.72)+'rem)'
     }else{
       position(f.el,f.o,f.h+.54*Math.sin(Math.min(1,t*2.2)*Math.PI)+t*1.4,(g.mobile?60:94)*(f.cls==='hurt'?-1:1)+f.side)
       f.el.style.transform+=' scale('+(.87+.42*Math.sin(Math.PI*Math.min(1,t*3.4)))+')'
     }
     f.el.style.opacity=Math.min(1,(1.24-t)*2.5);return true
   })
   if(!g.mobile||!g.mapTime||g.time>=g.mapTime){minimap(p);g.mapTime=g.time+.065}
 }
 function clearNotice(){clearTimeout(timeout);$('notice').className='';$('notice').textContent=''}
 return {offer,clearNotice,introBoss,arrive,together,panel,title,play,menu,travel,hint,say,bag,book,acquired,showPower,dialog,forge:smith,ending,setup,tick,toast,float,impacts,advance:()=>advance?.(),back:()=>back?.()}
}
