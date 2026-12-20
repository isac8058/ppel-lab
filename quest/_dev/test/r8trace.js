()=>{
 const g=__game.inspect(),s=g.sound, chunks=[], nodes=new WeakMap(), voices=new WeakMap()
 const log=window.runTrace={events:[],music:[],battles:[],tracks:[],rate:0}
 const link=AudioNode.prototype.connect,play=AudioBufferSourceNode.prototype.start,stop=AudioBufferSourceNode.prototype.stop
 AudioNode.prototype.connect=function(n,...args){
   if(this instanceof DynamicsCompressorNode&&n instanceof AudioDestinationNode){
     const c=this.context,a=c.createScriptProcessor(2048,2,2)
     log.rate=c.sampleRate
     link.call(this,a);link.call(a,n)
     a.onaudioprocess=e=>{
       if(chunks.length>800)chunks.shift()
       chunks.push([e.playbackTime-2048/c.sampleRate,...[0,1].map(i=>e.inputBuffer.getChannelData(i).slice())])
     }
   }
   nodes.set(this,n)
   return link.call(this,n,...args)
 }
 AudioBufferSourceNode.prototype.start=function(...args){
   const t=Math.max(args[0]||0,this.context.currentTime),id=Object.keys(s.buffers).find(k=>s.buffers[k]===this.buffer)
   const gain=nodes.get(this)
   const v={id:id||s.name,t,end:t+this.buffer.duration/this.playbackRate.value-(args[1]||0),volume:gain.gain.value,spatial:nodes.get(gain) instanceof PannerNode,mode:g.mode,music:s.music.gain.value}
   voices.set(this,v);log[id?'events':'tracks'].push(v)
   return play.apply(this,args)
 }
 AudioBufferSourceNode.prototype.stop=function(...args){
   const v=voices.get(this);if(v)v.end=Math.min(v.end,Math.max(args[0]||0,this.context.currentTime))
   return stop.apply(this,args)
 }
 let last,attack,ref
 function read(){
   const b=g.boss,p=g.p,t=s.ctx?.currentTime||0
   if(s.music)log.music.push([t,s.music.gain.value,g.mode,s.active?.name,s.sfx.gain.value])
   if(b?.seen&&b.hp>0&&g.mode==='play'){
     if(ref!==b){
       last={kind:b.kind,start:t,frames:[],actions:[]};ref=b;log.battles.push(last)
     }
     last.frames.push([t,g.time,b.x,b.z,p.x,p.z,b.state,b.hp,b.seal])
     if(b.attack&&attack!==b.attack){attack=b.attack;last.actions.push([t,g.time,b.state,b.windLength,b.chainIndex])}
   }
   if(ref&&!ref.hp&&!last.end){
     last.end=t
     if(ref.kind==='tyrant'||ref.final)log.end=t
   }
   if(g.mode==='farewell'){log.until=t;return}
   requestAnimationFrame(read)
 }
 requestAnimationFrame(read)
 window.audioSlice=(a,b)=>{
   let str=''
   for(const [t,x,y] of chunks)if(t+2048/log.rate>a&&t<b){
     for(let i=Math.max(0,Math.round((a-t)*log.rate));i<Math.min(2048,Math.round((b-t)*log.rate));i++)
       for(const v of [x[i],y[i]]){
         const w=Math.max(-32768,Math.min(32767,Math.round(v*32767)))
         str+=String.fromCharCode(w&255,(w>>8)&255)
       }
   }
   return btoa(str)
 }
}
