/* PPEL Quest door. The button of the home page that leads into the game (0.8 s).
   Where it is pressed the printed silver blossom lights up, petals run out from it and cover the screen, and the game is opened.
   The game begins under the same petals and the same pale colours (game/src/turn/stage.js, COL) and clears them.
   <script src="leave.js" defer></script>          every link whose address ends in quest/ is taken
   <a data-leave href="...">                        any other link
   PPELleave.go(url, x, y)                          from code */
(()=>{
  const TOP='#b9d2f3',MID='#e2dcf1',LOW='#f8d3e0',LEN=.8,TAU=Math.PI*2,{sin,cos,min,max,hypot,PI}=Math
  const clamp=x=>min(1,max(0,x)),sm=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)},out=t=>1-(1-clamp(t))**3
  const wide=v=>.44*sin(PI*min(1,max(0,v*.965+.02))**.74)**.8+.035*(1-v),top=x=>1-.10*Math.exp(-x*13)-.55*x*x
  let seed=7;const rnd=()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
  // One half of a leaf from the foot to the notch, the same outline as in the game.
  const half=[];for(let i=0;i<=20;i++){const y=.03+i/20*.93,x=max(0,wide(y));if(y>=top(x))break;half.push([x,y])}{const x0=half.at(-1)[0];for(let i=1;i<=6;i++){const x=x0*(1-i/6);half.push([x,top(x)])}}
  const leaf=(c,s)=>{c.beginPath();c.moveTo(0,0);for(const [x,y] of half)c.lineTo(x*s,-y*s);for(const [x,y] of [...half].reverse())c.lineTo(-x*s,-y*s);c.closePath()}
  const WIRES=[[[0,.11],[0,.79]],...[1,-1].flatMap(s=>[[[0,.17],[.15,.32],[.15,.42],[.285,.555],[.285,.625]],[[.15,.40],[.15,.56],[.195,.605],[.195,.72]],[[0,.42],[.09,.51],[.09,.70]]].map(P=>P.map(([x,y])=>[x*s,y])))]
  let art
  function sprites(){if(art)return art;const S=128,one=(root,tip,back,soft)=>{const c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d');g.translate(S/2,S*.95);leaf(g,S*.88);const f=g.createLinearGradient(0,0,0,-S*.85);f.addColorStop(0,root);f.addColorStop(.62,tip);f.addColorStop(1,back);g.fillStyle=f;g.fill();g.save();g.clip();g.strokeStyle='rgba(206,106,142,.20)';g.lineWidth=1.1;for(let i=-3;i<=3;i++){g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(i*S*.055,-S*.35,i*S*.10,-S*.78);g.stroke()}const l=g.createLinearGradient(-S*.4,0,S*.4,0);l.addColorStop(0,'rgba(255,255,255,.40)');l.addColorStop(.5,'rgba(255,255,255,0)');l.addColorStop(1,'rgba(190,90,130,.16)');g.fillStyle=l;g.fillRect(-S,-S,S*2,S*2);g.restore()
      if(!soft)return c;// Out of focus: the same leaf laid down many times a little beside itself.
      const e=document.createElement('canvas');e.width=e.height=S;const k=e.getContext('2d');for(let i=0;i<48;i++){const r=S*.075*Math.sqrt((i+.5)/48),a=i*2.39996;k.globalAlpha=1/(i+1);k.drawImage(c,S*.10+cos(a)*r,S*.10+sin(a)*r,S*.8,S*.8)}return e}
    const C=[['#f49abb','#ffdbe7','#fff0f5'],['#ee86ac','#ffcade','#ffe6ee'],['#f7a9c4','#ffe6ee','#fff6f9']];return art={sharp:C.map(c=>one(...c)),soft:C.map(c=>one(...c,true))}}
  // Canvas and petals are made while the page is idle, so that nothing waits after the press.
  let kept;function prepare(){if(kept)return kept;const c=document.createElement('canvas'),W=innerWidth,H=innerHeight,d=min(devicePixelRatio||1,1.5,Math.sqrt(2.4e6/(W*H)));c.width=W*d;c.height=H*d;const g=c.getContext('2d'),s=sprites();for(const p of [...s.sharp,...s.soft])g.drawImage(p,0,0,9,9);const f=g.createRadialGradient(9,9,0,9,9,9);f.addColorStop(0,'#fff');f.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=f;g.fillRect(0,0,18,18);g.clearRect(0,0,c.width,c.height);return kept={c,g}}
  function go(url,x=innerWidth/2,y=innerHeight/2){
    if(go.on)return;go.on=true;const calm=matchMedia('(prefers-reduced-motion: reduce)').matches,box=document.createElement('div');box.setAttribute('aria-hidden','true');box.style.cssText='position:fixed;inset:0;z-index:2147483000;overflow:hidden;touch-action:none;cursor:wait'
    go.end=()=>{go.on=false;go.stop=true;box.remove()};go.stop=false
    if(calm){box.style.cssText+=`;opacity:0;transition:opacity .28s;background:linear-gradient(180deg,${TOP},${MID} 48%,${LOW})`;document.body.append(box);void box.offsetWidth;box.style.opacity=1;setTimeout(()=>location.assign(url),320);return}
    const W=innerWidth,H=innerHeight,d=min(devicePixelRatio||1,1.5,Math.sqrt(2.4e6/(W*H))),{c,g}=prepare();kept=null;if(c.width!==Math.floor(W*d)||c.height!==Math.floor(H*d)){c.width=W*d;c.height=H*d}c.style.cssText='position:absolute;inset:0;width:100%;height:100%';box.append(c);document.body.append(box)
    const m=document.createElement('canvas'),K=10;m.width=Math.ceil(W/K);m.height=Math.ceil(H/K);const q=m.getContext('2d'),{sharp,soft}=sprites(),far=max(hypot(x,y),hypot(W-x,y),hypot(x,H-y),hypot(W-x,H-y)),u=min(W,H)
    const N=Math.round(min(190,90+W*H/16000)),P=Array.from({length:N},(_,i)=>{const near=i%8===3;const X=(rnd()*1.24-.12)*W-x,Y=(rnd()*1.24-.12)*H-y;return {a:Math.atan2(Y,X),r:hypot(X,Y),s:(near?.17+.10*rnd():.045+.055*rnd())*max(u,480),near,k:i%3,turn:rnd()*TAU,w:(rnd()-.5)*9,f:rnd()*TAU,v:2+rnd()*5,late:rnd()*.10}})
    let t0,left=false;const size=min(150,max(74,u*.13))
    const draw=now=>{
      if(go.stop)return;t0??=now;const t=(now-t0)/1000,R=far*1.32*(.05+.95*sm(.10,LEN-.06,t))*sm(.08,.24,t);requestAnimationFrame(draw);g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,W,H)
      // The pale ground runs out in the shape of five leaves and turns as it goes.
      if(R>1){q.clearRect(0,0,m.width,m.height);q.globalCompositeOperation='source-over';q.beginPath();for(let i=0;i<=120;i++){const a=i/120*TAU,w=R*(.80+.20*Math.abs(cos(2.5*(a-t*1.1)))+.025*sin(a*9+3)+.018*sin(a*17));q.lineTo((x+cos(a)*w)/K,(y+sin(a)*w)/K)}q.fillStyle='#000';q.fill();q.globalCompositeOperation='source-in';const f=q.createLinearGradient(0,0,0,m.height);f.addColorStop(0,TOP);f.addColorStop(.48,MID);f.addColorStop(1,LOW);q.fillStyle=f;q.fillRect(0,0,m.width,m.height);g.globalAlpha=1;g.imageSmoothingQuality='high';g.drawImage(m,0,0,m.width*K,m.height*K)}
      // The blossom where the finger was.
      const o=out(t/.26),e=1-sm(.34,.60,t),z=size*(.35+.65*o)*(1+t*.9);if(e>0){g.save();g.translate(x,y);const b=g.createRadialGradient(0,0,0,0,0,z*1.7);b.addColorStop(0,`rgba(74,116,178,${.30*e*sm(0,.1,t)})`);b.addColorStop(1,'rgba(74,116,178,0)');g.fillStyle=b;g.fillRect(-z*2,-z*2,z*4,z*4);const h=g.createRadialGradient(0,0,0,0,0,z*.8);h.addColorStop(0,`rgba(255,250,240,${.85*e*o})`);h.addColorStop(.4,`rgba(214,234,255,${.36*e*o})`);h.addColorStop(1,'rgba(214,234,255,0)');g.fillStyle=h;g.fillRect(-z,-z,z*2,z*2);g.rotate(t*.5-.1);g.lineJoin=g.lineCap='round'
        for(let i=0;i<5;i++){const l=clamp(t/.05-i*.75);if(l<=0){g.rotate(TAU/5);continue}g.globalAlpha=e*l;leaf(g,z);g.fillStyle='rgba(214,232,255,.26)';g.fill();g.strokeStyle='rgba(120,150,196,.55)';g.lineWidth=max(2.4,z*.03);g.stroke();g.strokeStyle='#fff';g.lineWidth=max(1.3,z*.016);g.stroke();for(const w of WIRES){g.beginPath();w.forEach(([a,b],j)=>j?g.lineTo(a*z,-b*z):g.moveTo(a*z,-b*z));g.stroke();const [a,b]=w.at(-1);g.beginPath();g.arc(a*z,-b*z,z*.026,0,TAU);g.stroke()}g.rotate(TAU/5)}g.restore()}
      for(const p of P){const v=t-p.late;if(v<.09)continue;const r=p.r*sm(.05,LEN-.08,v)+size*.2+t*26,a=p.a-(1-sm(0,LEN,v))*1.1,px=x+cos(a)*r,py=y+sin(a)*r;if(px<-p.s*2||px>W+p.s*2||py<-p.s*2||py>H+p.s*2)continue;const flip=cos(p.f+t*p.v),s=p.s*min(1,.3+v*2.6);g.save();g.globalAlpha=min(1,(v-.09)*9)*(p.near?.93:1);g.translate(px,py);g.rotate(p.turn+t*p.w);g.scale(1,.28+.72*Math.abs(flip));g.drawImage((p.near?soft:sharp)[p.k],-s/2,-s/2,s,s);g.restore()}
      if(t>=LEN&&!left){left=true;location.assign(url)}}
    requestAnimationFrame(draw)
  }
  addEventListener('click',e=>{const a=e.target.closest?.('a[href]');if(!a||e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||(a.target&&a.target!=='_self')||a.hasAttribute('download'))return;if(!a.hasAttribute('data-leave')&&!/(^|\/)quest\/(index\.html)?([?#]|$)/.test(a.getAttribute('href')))return
    e.preventDefault();const b=a.getBoundingClientRect(),key=!e.clientX&&!e.clientY;go(a.href,key?b.left+b.width/2:e.clientX,key?b.top+b.height/2:e.clientY)})
  ;(window.requestIdleCallback||(f=>setTimeout(f,900)))(()=>prepare());addEventListener('pointerdown',()=>prepare(),{passive:true})
  // Back from the game the page may still be there as it was left.
  addEventListener('pageshow',e=>{if(e.persisted)go.end?.()})
  window.PPELleave={go}
})()
