async ()=>{
 const {actors,contact}=await import('./src/bodies.js')
 const g=__game.inspect(),seen=new WeakMap()
 const log=window.r9={frames:0,deep:0,hero:0,peak:0,overspeed:0,step60:0,checks:0,events:{},examples:[],withHelper:0,near:0,nearest:50,between:0,waves:0}
 function read(){
   if(g.started&&g.mode==='play'){
     const set=actors(g)
     log.frames++
     const stamp=g.p.zone+':'+g.p.duel
     if(g.boss?.seen&&g.boss.hp&&g.companion){
       const b=g.boss,h=g.companion,p=g.p,n=contact(h,b)
       if(n){
         log.withHelper++
         log.nearest=Math.min(log.nearest,n.gap)
         if(n.gap<2.5-1e-5)log.near++
         const x=b.x-p.x,z=b.z-p.z,d=Math.hypot(x,z)||1
         const u=((h.x-p.x)*x+(h.z-p.z)*z)/d
         if(u>0&&u<d&&Math.abs((h.x-p.x)*z-(h.z-p.z)*x)<.73*d)log.between++
       }
     }
     for(let i=0;i<set.length;i++){
       const o=set[i],prev=seen.get(o),kind=o.kind||o.data?.model||'hero'
       if(prev&&stamp===prev.stamp&&prev.frame===log.frames-1&&o.blinked!==g.time){
         const dt=g.time-prev.t,d=Math.hypot(o.x-prev.x,o.z-prev.z)
         if(dt>0&&dt<=.06&&d<35){
           const step=d/Math.max(1,dt*60)
           log.step60=Math.max(log.step60,step)
           if(step>.35001){
             log.overspeed++
             if(log.examples.length<12)log.examples.push({kind,d,dt,stamp,t:g.time,state:o.state})
           }
         }
       }
       seen.set(o,{stamp,x:o.x,z:o.z,t:g.time,frame:log.frames})
       if(o.boss){
         log.waves=Math.max(log.waves,o.waves||0)
         const event=o.blinked===g.time?'blink':o.state
         log.events[event]=(log.events[event]||0)+1
       }
       for(let j=0;j<i;j++){
         const b=set[j],n=contact(o,b)
         if(!n)continue
         log.checks++
         log.peak=Math.max(log.peak,-n.gap)
         if(n.gap<-.03){
           log.deep++
           if(b===g.p)log.hero++
           if(log.examples.length<12)log.examples.push([g.time,kind,b.kind,n.gap,stamp])
         }
       }
     }
   }
   if(g.mode!=='farewell')requestAnimationFrame(read)
 }
 requestAnimationFrame(read)
}
