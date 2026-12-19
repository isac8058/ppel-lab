const files={unlock:'kenney-digital-powerup3',swing:'whoosh',roll:'kenney-impact-impactsoft-heavy-001',hit:'kenney-impact-impactpunch-heavy-000',spell:'kenney-digital-phaserup1',level:'kenney-digital-powerup1',forge:'kenney-digital-twotone1',get:'kenney-digital-pepsound1',boss:'kenney-sci-lowfrequency-explosion-000',heavy:'kenney-impact-impactpunch-heavy-001',snap:'fs745291',cut:'fs393811',rise:'fs867126'}
const key='ppel.settings'
export class Sound{
 buffers={}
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
   this.music.gain.setTargetAtTime(muted||this.paused?0:music*(this.duck?.3:1),now,.045)
   this.sfx.gain.setTargetAtTime(muted?0:sfx,now,.014)
 }
 dull(){
   if(!this.ctx)return
   const t=this.ctx.currentTime,f=this.filter.frequency
   f.cancelScheduledValues(t);f.setValueAtTime(720,t);f.setValueAtTime(21000,t+.4)
 }
 play(id,volume=.5,rate=1){
   if(!this.buffers[id]||this.muted)return
   const src=this.ctx.createBufferSource(),gain=this.ctx.createGain()
   src.buffer=this.buffers[id];src.playbackRate.value=rate*(id==='swing'?1.26:id==='boss'?.72:1)*(.92+Math.random()*.16)
   gain.gain.value=volume
   src.connect(gain).connect(this.sfx);src.start()
   if(id==='forge')this.play('snap',.49)
   if(id==='hit'){this.play('snap',.39);this.play('cut',.26)}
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
 panel(mode){
   this.duck=['dialog','intro','arrival','skill','forge','contact'].includes(mode)
   if(mode==='video'&&!this.paused){
     const a=this.active
     this.offset=a?(this.ctx.currentTime-a.start)%(a.buffer.duration-(a.name==='victory'?0:2)):0
     this.paused=true;this.stop(0)
     if(this.music){this.music.gain.cancelScheduledValues(this.ctx.currentTime);this.music.gain.value=0}
     return
   }
   if(this.paused){this.paused=false;this.song(this.name,this.offset)}
   this.mix()
 }
}
