import {height} from './world.js'
import {Vector3} from 'three'
import {at,village,altar,destination,restored} from './data/regions.js'
const files={'metal': 'fs524817', 'clang': 'fs-349504-triangle-open-04', 'warn': 'kenney-digital-phaserup2', 'step': 'kenney-impact-impactsoft-heavy-000', 'cry': 'kenney-sci-lowfrequency-explosion-001', 'hum': 'kenney-sci-computernoise-001', 'flow': 'fs-816262-broomstick-whoosh-3-quiet-okm1', 'chime': 'kenney-interface-glass-001',unlock:'kenney-digital-powerup3',swing:'whoosh',roll:'kenney-impact-impactsoft-heavy-001',hit:'kenney-impact-impactpunch-heavy-000',spell:'kenney-digital-phaserup1',level:'kenney-digital-powerup1',forge:'kenney-digital-twotone1',get:'kenney-digital-pepsound1',boss:'kenney-sci-lowfrequency-explosion-000',heavy:'kenney-impact-impactpunch-heavy-001',snap:'fs745291',cut:'fs393811',rise:'fs867126'}
const key='ppel.settings'
export class Sound{
 buffers={}
 voices=new Set()
 effects=new Set()
 landUntil=0
 front=new Vector3()
 up=new Vector3()
 ear=new Vector3()
 tracks={}
 name=''
 paused=false
 settings={music:.45,sfx:.8,muted:false,shake:true,quality:0}
 constructor(){
   try{Object.assign(this.settings,JSON.parse(localStorage.getItem(key)))}catch{}
 }
 change(k,value){
   this.settings[k]=value
   try{localStorage.setItem(key,JSON.stringify(this.settings))}catch{}
   this.mix()
 }
 get muted(){return this.settings.muted}
 set muted(m){this.change('muted',m)}
 async load(path){
   const r=await fetch('./assets/'+path)
   if(!r.ok)throw Error(path)
   return this.ctx.decodeAudioData(await r.arrayBuffer())
 }
 unlock(){
   if(!window.AudioContext)return
   if(!this.ctx){
     const c=this.ctx=new AudioContext()
     this.filter=c.createBiquadFilter();this.filter.type='lowpass';this.filter.frequency.value=21000
     this.music=c.createGain();this.sfx=c.createGain()
     this.reverb=c.createConvolver()
     const impulse=c.createBuffer(2,Math.round(c.sampleRate*.48),c.sampleRate)
     for(let j=0;j<2;j++){
       const data=impulse.getChannelData(j)
       for(let i=Math.round(.017*c.sampleRate);i<data.length;i++)
         data[i]=(Math.random()*2-1)*(1-i/data.length)**3
     }
     this.reverb.buffer=impulse
     const wet=c.createGain();wet.gain.value=.14
     this.reverb.connect(wet).connect(this.sfx)
     this.music.connect(this.filter);this.sfx.connect(this.filter)
     this.filter.connect(c.createDynamicsCompressor()).connect(c.destination)
     this.mix()
     for(const [id,file] of Object.entries(files))this.load('sfx/'+file+'.ogg').then(b=>this.buffers[id]=b).catch(()=>{})
   }
   if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{})
 }
 mix(){
   if(!this.ctx)return
   const now=this.ctx.currentTime,{sfx,music,muted}=this.settings
   if(now>=this.landUntil||this.ending||this.paused||muted)
     this.music.gain.setTargetAtTime(muted||this.paused?0:music*(this.duck?.3:1),now,.045)
   this.sfx.gain.setTargetAtTime(muted||this.ending?0:sfx,now,.014)
   if(this.cues)this.cues.gain.setTargetAtTime(muted?0:sfx,now,.014)
 }
 dull(){
   if(!this.ctx)return
   const t=this.ctx.currentTime,f=this.filter.frequency
   f.cancelScheduledValues(t);f.setValueAtTime(720,t);f.setValueAtTime(21000,t+.4)
 }
 clear(){
   for(const v of this.voices){v.src.stop();v.pan.disconnect()}
   this.voices.clear()
   this.ambient=null
 }
 positions(){
   return Array.from(this.voices,({id,pan})=>({id,x:pan.positionX.value,y:pan.positionY.value,z:pan.positionZ.value,
     model:pan.panningModel,distance:pan.distanceModel}))
 }
 locate(v){
   const {o,pan}=v,y=o.y??(height(o.x,o.z)+(o.boss?2.25:1.18)+(o.lift||0))
   pan.positionX.value=o.x;pan.positionY.value=y;pan.positionZ.value=o.z
   v.d=Math.hypot(this.ear.x-o.x,this.ear.z-o.z,this.ear.y-y)
 }
 listen(cam,p,time,playing){
   if(!this.ctx)return
   // Sources and camera share the same rotated land parent.
   const l=this.ctx.listener,f=this.front.set(0,0,-1).applyQuaternion(cam.quaternion)
   const u=this.up.set(0,1,0).applyQuaternion(cam.quaternion)
   const a=this.ear.copy(cam.position)
   if(l.positionX){
     l.positionX.value=a.x;l.positionY.value=a.y;l.positionZ.value=a.z
     l.forwardX.value=f.x;l.forwardY.value=f.y;l.forwardZ.value=f.z
     l.upX.value=u.x;l.upY.value=u.y;l.upZ.value=u.z
   }else{
     l.setPosition(a.x,a.y,a.z);l.setOrientation(f.x,f.y,f.z,u.x,u.y,u.z)
   }
   for(const v of this.voices)this.locate(v)
   if(!playing||this.muted||this.ending||this.ctx.currentTime<this.landUntil)return
   const portal=p.zone<0||restored(p)
   if(!this.ambient||portal!==this.portal){
     this.portal=portal
     this.ambient=p.zone<0?[[at(village.gate),'hum',.15,.72],[at(village.fountain),'flow',.13,.44]]:
       [[portal?destination(p):at(altar),portal?'hum':'chime',portal?.07:.18,.69]]
     if(p.zone===2)this.ambient.push([{x:6,z:24},'flow',.18,.46])
   }
   for(const site of this.ambient){
     const [o,id,vol,rate]=site
     if(Math.hypot(a.x-o.x,a.z-o.z)<23&&time>=(site.next||0)){
       this.play(id,vol,rate,o)
       site.next=time+(id==='hum'?4.7:id==='flow'?.67:2.8)
     }
   }
 }
 play(id,volume=.5,rate=1,o=null,echo=false){
   const buffer=this.buffers[id]
   if(!buffer||this.muted||this.paused||this.ending)return
   // During a restoration keep only distinct forge blows after the portal cue.
   const now=this.ctx.currentTime
   if(now<this.landUntil){
     if(id!=='forge'||now<this.cueEnd+.105)return
     return this.accent('forge',volume,rate*1.8)
   }
   const src=this.ctx.createBufferSource(),gain=this.ctx.createGain()
   src.buffer=buffer;src.playbackRate.value=rate*(id==='swing'?1.26:id==='boss'?.72:1)*(o?1:.92+Math.random()*.16)
   gain.gain.value=volume
   src.connect(gain)
   if(o){
     const d=Math.hypot(this.ear.x-o.x,this.ear.z-o.z,this.ear.y-(o.y??height(o.x,o.z)+1.18))
     if(this.voices.size>=24){
       let far
       for(const v of this.voices)if(!far||v.d>far.d)far=v
       if(far.d<d)return
       far.src.stop();far.pan.disconnect();this.voices.delete(far)
     }
     const pan=this.ctx.createPanner()
     pan.panningModel='HRTF';pan.distanceModel='inverse';pan.refDistance=6;pan.rolloffFactor=1.38
     const v={id,pan,o,src}
     this.locate(v);this.voices.add(v)
     gain.connect(pan).connect(this.sfx)
     if(echo)pan.connect(this.reverb)
     src.onended=()=>{pan.disconnect();this.voices.delete(v)}
   }else gain.connect(this.sfx)
   src.start()
   this.effects.add(src)
   src.addEventListener('ended',()=>this.effects.delete(src),{once:true})
   if(id==='forge')this.play('snap',.49)
   if(id==='hit'){this.play('snap',.31,rate,o);this.play('cut',.19,rate,o)}
 }
 // Schedule overlapping sources against the audio clock. A late timer only queues the next pair.
 schedule(track,when,offset=0){
   const c=this.ctx,b=track.buffer,loop=track.name!=='victory'
   const src=c.createBufferSource(),amp=c.createGain()
   src.buffer=b;src.connect(amp).connect(track.bus)
   track.sources.add(src)
   const end=when+b.duration-offset
   if(loop){
     amp.gain.setValueAtTime(offset>=2?1:offset/2,when)
     amp.gain.linearRampToValueAtTime(1,when+Math.max(0,2-offset))
     amp.gain.setValueAtTime(1,end-2)
     amp.gain.linearRampToValueAtTime(0,end)
   }
   src.onended=()=>{
     track.sources.delete(src)
     if(!loop&&this.active===track&&!this.paused)this.song('field')
   }
   src.start(when,offset)
   if(loop){
     track.next=end-2
     track.timer=setTimeout(()=>{
       if(this.active===track&&!this.paused)this.schedule(track,Math.max(c.currentTime,track.next))
     },Math.max(0,(track.next-c.currentTime-3)*1000))
   }
 }
 stop(fade){
   const a=this.active
   if(!a)return
   this.active=null;clearTimeout(a.timer)
   const t=this.ctx.currentTime,f=a.bus.gain,from=f.value
   f.cancelScheduledValues(t);f.setValueAtTime(from,t);f.linearRampToValueAtTime(0,t+fade)
   for(const s of a.sources)s.stop(t+fade)
 }
 async song(name,offset=0){
   if(!this.ctx||this.name===name&&this.active&&name!=='victory')return
   const token=this.token=(this.token||0)+1
   this.name=name
   if(!name){this.stop(.25);return}
   if(this.paused)return
   try{
     const buffer=await (this.tracks[name]??=this.load('music/'+name+'.mp3'))
     if(token!==this.token||this.paused)return
     const c=this.ctx,now=c.currentTime
     this.stop(1.5)
     const bus=c.createGain()
     bus.connect(this.music);bus.gain.setValueAtTime(0,now);bus.gain.linearRampToValueAtTime(1,now+1.5)
     const a=this.active={bus,name,buffer,start:now-offset,sources:new Set()}
     this.schedule(a,now,offset)
   }catch{delete this.tracks[name]}
 }
 landVictory(levelUp){
   const c=this.ctx
   if(!c)return
   const now=c.currentTime
   this.landUntil=now+6.1
   for(const s of this.effects)s.stop(now+.045)
   this.effects.clear()
   const f=this.sfx.gain
   f.cancelScheduledValues(now);f.setValueAtTime(f.value,now)
   f.linearRampToValueAtTime(0,now+.045)
   f.setValueAtTime(0,now+.55);f.linearRampToValueAtTime(this.muted?0:this.settings.sfx,now+.6)
   this.filter.frequency.cancelScheduledValues(now);this.filter.frequency.setValueAtTime(21000,now)
   if(!this.cues){
     this.cues=c.createGain();this.cues.connect(this.filter)
     this.cueSources=new Set()
   }
   this.cues.gain.value=this.muted?0:this.settings.sfx
   this.cueEnd=now-.06
   this.accent('heavy',.86,1.15)
   this.accent('get',.46,1.06)
   if(levelUp)this.accent('level',.52,1.06)
   this.accent('unlock',.47,1.02)
   this.accent('hum',.07,.69,0,.68)
 }
 // The coda has one dry, centred lane. All cues use the same audio clock,
 // including a quick click from the certificate to the contact scene.
 endBattle(){
   this.ending=true;this.landUntil=0
   this.cues?.disconnect()
   const c=this.ctx
   if(!c)return
   const now=c.currentTime
   this.stop(.055);this.token=(this.token||0)+1
   this.name='newworld';this.duck=false
   this.filter.frequency.cancelScheduledValues(now);this.filter.frequency.setValueAtTime(21000,now)
   this.cues=c.createGain();this.cues.connect(this.filter)
   this.cues.gain.value=this.muted?0:this.settings.sfx
   const f=this.sfx.gain
   f.cancelScheduledValues(now);f.setValueAtTime(f.value,now);f.linearRampToValueAtTime(0,now+.054)
   this.cueEnd=now;this.cueSources=new Set()
   this.accent('heavy',.92,1.15)
   this.accent('unlock',.49,.83,.76)
   this.transition=setTimeout(()=>{if(this.ending)this.song('newworld')},500)
 }
 accent(id,volume,rate,delay=0,limit=Infinity){
   const c=this.ctx,b=this.buffers[id]
   if(!c||!b||(!this.ending&&c.currentTime>=this.landUntil))return
   const t=Math.max(this.cueEnd+(this.ending?.035:.12),c.currentTime+delay),end=t+Math.min(limit,b.duration/rate)
   const src=c.createBufferSource(),amp=c.createGain()
   amp.gain.value=volume;src.buffer=b;src.playbackRate.value=rate
   src.connect(amp).connect(this.cues)
   this.cueSources.add(src)
   src.onended=()=>this.cueSources?.delete(src)
   src.start(t)
   this.cueEnd=end
   if(Number.isFinite(limit)){
     amp.gain.setValueAtTime(volume,end-.14);amp.gain.linearRampToValueAtTime(0,end)
     src.stop(end);return
   }
   const f=this.music.gain,base=this.muted?0:this.settings.music
   const lead=Math.max(c.currentTime,t-.033)
   f.cancelAndHoldAtTime(lead)
   f.linearRampToValueAtTime(base*.3,t)
   f.setValueAtTime(base*.3,end)
   f.linearRampToValueAtTime(base,end+.8)
 }
 resumeField(){
   if(!this.ending)return
   this.ending=false;clearTimeout(this.transition)
   for(const src of this.cueSources||[])src.stop()
   this.cues?.disconnect();this.cues=null
   if(!this.ctx)return
   this.music.gain.cancelScheduledValues(this.ctx.currentTime)
   this.sfx.gain.cancelScheduledValues(this.ctx.currentTime)
   this.mix()
 }
 panel(mode){
   if(this.ending)return
   if(this.ctx&&this.ctx.currentTime<this.landUntil&&mode!=='video')return
   this.duck=['dialog','intro','arrival','skill','forge','contact'].includes(mode)
   if(mode==='video'&&!this.paused){
     const a=this.active
     this.offset=a?(this.ctx.currentTime-a.start)%(a.buffer.duration-(a.name==='victory'?0:2)):0
     this.paused=true;this.clear();this.stop(0)
     if(this.music){this.music.gain.cancelScheduledValues(this.ctx.currentTime);this.music.gain.value=0}
     return
   }
   if(this.paused){this.paused=false;this.song(this.name,this.offset)}
   this.mix()
 }
}
