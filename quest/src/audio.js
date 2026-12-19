const files={unlock:'digital-powerup3',swing:'whoosh',roll:'impact-impactsoft-heavy-001',hit:'impact-impactpunch-heavy-000',spell:'digital-phaserup1',level:'digital-powerup1',forge:'digital-twotone1',get:'digital-pepsound1',boss:'sci-lowfrequency-explosion-000'}
export class Sound{
 muted=false
 buffers={}
 unlock(){
  if(!window.AudioContext)return
  if(!this.ctx){
   this.ctx=new AudioContext()
   for(const [id,file] of Object.entries(files))fetch('./assets/sfx/'+(id==='swing'?'':'kenney-')+file+'.ogg')
    .then(r=>r.arrayBuffer()).then(a=>this.ctx.decodeAudioData(a)).then(b=>this.buffers[id]=b).catch(()=>{})
  }
  if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{})
 }
 play(id){
  if(!this.buffers[id]||this.muted)return
  const src=this.ctx.createBufferSource(),gain=this.ctx.createGain()
  src.buffer=this.buffers[id];src.playbackRate.value=id==='swing'?1.26:id==='boss'?.72:1
  gain.gain.value=id==='hit'?.26:.37
  src.connect(gain).connect(this.ctx.destination);src.start()
  if(id==='forge')this.play('hit')
 }
}
