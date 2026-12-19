// The browser reports played media intervals, excluding seeks. Merge overlaps
// with earlier visits to the same language track, never adding a replay twice.
export function observeFilm(g,i,lang,video,display,unlock){
 const p=g.p,key=g.books[i].id+'.'+lang
 let last=0,closed=false
 function sample(){
   if(closed||!Number.isFinite(video.duration)||video.duration<=0)return
   const intervals=[...(p.watched[key]||[])]
   for(let j=0;j<video.played.length;j++)intervals.push([video.played.start(j),video.played.end(j)])
   intervals.sort((a,b)=>a[0]-b[0])
   const union=[]
   for(const [start,end] of intervals){
     const prior=union.at(-1)
     if(prior&&prior[1]>=start)prior[1]=Math.max(prior[1],end)
     else union.push([start,end])
   }
   p.watched[key]=union
   const fraction=Math.min(1,union.reduce((t,[a,b])=>t+b-a,0)/video.duration)
   display(fraction)
   if(!p.unsealed[i]&&video.ended&&fraction>=.9){
     p.unsealed[i]=true;g.sound.play('unlock');unlock()
   }
   if(video.paused||performance.now()-last>1000){g.commit();last=performance.now()}
 }
 function stop(){
   sample();closed=true;g.commit()
   window.removeEventListener('pagehide',sample)
 }
 for(const event of ['loadedmetadata','timeupdate','pause','ended','seeked'])video.addEventListener(event,sample)
 video.onratechange=()=>{if(video.playbackRate>1)video.playbackRate=1}
 window.addEventListener('pagehide',sample)
 return stop
}
