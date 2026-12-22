import * as T from 'three'
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js'
import {Pass,FullScreenQuad} from 'three/addons/postprocessing/Pass.js'
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js'
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js'
import {FXAAPass} from 'three/addons/postprocessing/FXAAPass.js'
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js'
import {sunDirection} from './atmosphere.js'

const vertexShader='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}'
// The scene is drawn into its own multisampled target on a computer. A single
// resolve follows, so the later full screen passes never pay for the samples.
class ScenePass extends Pass{
 constructor(samples){
   super();this.needsSwap=false
   this.target=samples?new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,samples}):null
   this.fine=true
   this.quad=new FullScreenQuad(new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{map:{value:null}},vertexShader,
     // Stacked lights keep their hue. Scale the whole colour, not each channel.
     fragmentShader:`uniform sampler2D map;varying vec2 v;
      void main(){vec4 c=min(max(texture2D(map,v),0.),vec4(60.));float m=max(max(c.r,c.g),max(c.b,.0001));
       if(m>1.1)c.rgb*=(1.1+1.7*(1.-exp((1.1-m)/1.7)))/m;
       gl_FragColor=vec4(c.rgb,min(c.a,1.));}`}))
 }
 setSize(w,h){this.target?.setSize(w,h)}
 render(r,write,read){
   const out=this.fine&&this.target?this.target:write
   r.setRenderTarget(out);r.clear();r.render(this.scene,this.camera)
   this.quad.material.uniforms.map.value=out.texture
   r.setRenderTarget(read);this.quad.render(r)
 }
}
// Open sky keeps a low alpha value. March towards the sun through that mask.
class ShaftPass extends Pass{
 constructor(){
   super();this.needsSwap=false
   this.target=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false})
   this.uniforms={map:{value:null},sun:{value:new T.Vector2()},force:{value:0}}
   this.quad=new FullScreenQuad(new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:this.uniforms,vertexShader,
     fragmentShader:`uniform sampler2D map;uniform vec2 sun;uniform float force;varying vec2 v;
      void main(){vec2 way=(sun-v)*.055;float sum=0.,decay=1.;
       vec2 p=v+way*fract(52.98*fract(dot(floor(gl_FragCoord.xy),vec2(.0671,.00584))));
       for(int i=0;i<18;i++){vec2 q=clamp(p,0.,1.);sum+=(1.-min(1.,texture2D(map,q).a))*decay;decay*=.93;p+=way;}
       gl_FragColor=vec4(vec3(sum*.075*force),1.);}`}))
 }
 setSize(w,h){this.target.setSize(Math.max(1,w>>2),Math.max(1,h>>2))}
 render(r,write,read){
   this.uniforms.map.value=read.texture
   r.setRenderTarget(this.target);this.quad.render(r)
 }
}
// Tint, contrast, saturation, shadow tone and vignette for the town and five lands.
const looks=[
 {tint:[1.02,1,.96],contrast:1.1,sat:1.14,low:[.006,.004,.014],edge:.3,rays:[1,.78,.46]},
 {tint:[1.05,.98,.92],contrast:1.13,sat:1.16,low:[.014,.002,.014],edge:.38,rays:[1,.52,.24]},
 {tint:[1.02,1,1.02],contrast:1.13,sat:1.04,low:[.008,.003,.02],edge:.42,rays:[.36,.5,1]},
 {tint:[.95,1.03,1],contrast:1.13,sat:1.14,low:[.0,.01,.016],edge:.34,rays:[.72,1,.62]},
 {tint:[1.01,.98,1.04],contrast:1.13,sat:1.1,low:[.008,.0,.026],edge:.4,rays:[1,.5,.56]},
 {tint:[1.04,.97,1.01],contrast:1.1,sat:1.14,low:[.012,.002,.014],edge:.34,rays:[1,.6,.52]},
 {tint:[1,1,1.05],contrast:1.12,sat:1.16,low:[.004,.002,.018],edge:.42,rays:[.6,.86,1]}]
const plain={tint:[1,1,1],contrast:1.04,sat:1.08,low:[0,0,0],edge:.34,rays:[0,0,0]}

export function display(g,r){
 r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.17
 r.info.autoReset=false
 const composer=new EffectComposer(r),base=new ScenePass(g.mobile?0:4),shaft=new ShaftPass()
 const bloom=new UnrealBloomPass(new T.Vector2(1,1),.4,.42,1.16)
 const grade=new ShaderPass({
   uniforms:{tDiffuse:{value:null},shafts:{value:null},tint:{value:new T.Vector3()},low:{value:new T.Vector3()},ray:{value:new T.Vector3()},
     shock:{value:0},contrast:{value:1},sat:{value:1},edge:{value:.3},aspect:{value:1},fringe:{value:0},focus:{value:0},
     waves:{value:[0,1,2].map(()=>new T.Vector4(0,0,0,0))}},
   vertexShader,
   fragmentShader:`uniform sampler2D tDiffuse,shafts;uniform vec3 tint,low,ray;uniform vec4 waves[3];
    uniform float shock,contrast,sat,edge,aspect,fringe,focus;varying vec2 v;
    void main(){
     vec2 uv=v,wide=vec2(aspect,1.);
     for(int i=0;i<3;i++){vec4 w=waves[i];if(w.w>.0005){
       vec2 d=(v-w.xy)*wide;float l=length(d),k=(l-w.z)/(.03+w.z*.13);
       uv-=d/max(l,.001)/wide*w.w*exp(-k*k)*sin(k*2.2+1.57);}}
     vec2 m=v-.5;float d=length(m);
     vec3 c;
     float split=fringe*d*d;
     if(split>.0004)c=vec3(texture2D(tDiffuse,uv+m*split).r,texture2D(tDiffuse,uv).g,texture2D(tDiffuse,uv-m*split).b);
     else c=texture2D(tDiffuse,uv).rgb;
     c+=texture2D(shafts,uv).r*ray;
     c*=tint;
     c=pow(max(c,0.)*5.55,vec3(contrast))*.18;
     float l=dot(c,vec3(.2126,.7152,.0722));
     c+=low*(1.-smoothstep(0.,.3,l));
     c=mix(vec3(l),c,sat-.95*shock-.4*focus);
     c=mix(c,c*vec3(.72,.92,1.22),focus);
     float shadow=smoothstep(.3,.84,length(m*vec2(1.,.92)));
     c*=mix(vec3(1.),vec3(.34,.3,.42),shadow*(edge+.75*focus));
     gl_FragColor=vec4(c,1.);}`
 })
 for(const pass of [base,shaft,bloom,grade,new OutputPass(),new FXAAPass()])composer.addPass(pass)
 let level,seconds,count,lastScene,shadowFrame=0,still=0
 const waves=[],point=new T.Vector3()
 function resize(){
   const ratio=Math.min(devicePixelRatio,g.mobile?1.5:2)*(g.mobile?[1,.81,.72,.67][level]:[1,.85,.72,.72][level])
   r.setPixelRatio(ratio);r.setSize(innerWidth,innerHeight,false)
   composer.setPixelRatio(ratio);composer.setSize(innerWidth,innerHeight)
   if(level>=2)bloom.setSize(innerWidth*ratio*.5,innerHeight*ratio*.5)
   bloom.enabled=level!==3;base.fine=!level;shaft.enabled=level<2
   grade.uniforms.aspect.value=innerWidth/innerHeight
   g.cam.aspect=innerWidth/innerHeight;g.cam.updateProjectionMatrix()
 }
 function reset(){
   level=g.sound.settings.quality===2?3:0;seconds=count=0;waves.length=0;resize()
 }
 // A ripple bends the picture around a blow. The position is a scene point.
 function ripple(x,y,z,strength=.02,speed=1.5,time=.55){
   if(level===3)return
   waves.push({p:new T.Vector3(x,y,z),strength,speed,time,total:time})
   if(waves.length>3)waves.shift()
 }
 function view(dt,world){
   const u=grade.uniforms
   for(let i=waves.length-1;i>=0;i--)if((waves[i].time-=dt)<=0)waves.splice(i,1)
   for(let i=0;i<3;i++){
     const w=waves[i],out=u.waves.value[i]
     if(!w||!world){out.w=0;continue}
     const t=1-w.time/w.total
     point.copy(w.p);g.scene.localToWorld(point).project(g.cam)
     out.set(point.x*.5+.5,point.y*.5+.5,.03+t*w.speed*w.total,point.z<1?w.strength*(1-t)*(1-t):0)
   }
   // The dome is centred on the lens. Only its direction matters here.
   let force=0
   if(world&&shaft.enabled&&!g.p.duel){
     point.copy(sunDirection).applyQuaternion(g.scene.quaternion)
     g.cam.updateMatrixWorld();point.transformDirection(g.cam.matrixWorldInverse)
     const ahead=T.MathUtils.smoothstep(-point.z,.12,.6)
     if(ahead){
       const y=Math.tan(g.cam.fov*Math.PI/360)
       shaft.uniforms.sun.value.set(.5-.5*point.x/point.z/y/g.cam.aspect,.5-.5*point.y/point.z/y)
       force=ahead*(g.world?.scene.userData.rays||0)
     }
   }
   shaft.uniforms.force.value=force;u.shafts.value=shaft.target.texture
 }
 function draw(dt,scene=g.universe,cam=g.cam){
   const actors=scene===g.universe?g.scene:scene
   for(const obj of actors.children)if(obj.visible)obj.billboard?.(cam)
   base.scene=scene;base.camera=cam
   const world=scene===g.universe,u=grade.uniforms,look=!world?plain:g.p.duel?looks[6]:looks[g.p.zone+1]
   u.tint.value.fromArray(look.tint);u.low.value.fromArray(look.low);u.ray.value.fromArray(look.rays)
   u.contrast.value=look.contrast;u.sat.value=look.sat;u.edge.value=look.edge
   if(world&&g.boss?.seal===4)u.tint.value.multiplyScalar(.44)
   u.shock.value=Math.min(1,(g.shock||0)*4)
   // Cold light covers the picture while a finisher holds time still.
   still+=((world&&g.halt?1:0)-still)*(1-Math.exp(-dt*16))
   u.focus.value=Math.max(still>.01?still:0,world&&g.trail>0?Math.min(1,g.trail*5):0)
   u.fringe.value=world?Math.min(.036,.026*(g.trauma||0)**2+.03*u.focus.value):0
   view(dt,world)
   // Reuse the depth map for a few frames on a slow phone. Keep all
   // character, impact and camera updates on the display frame.
   r.shadowMap.autoUpdate=!g.mobile||!level||scene!==g.universe
   if(!r.shadowMap.autoUpdate)r.shadowMap.needsUpdate=shadowFrame++%[1,2,4,6][level]===0||scene!==lastScene
   lastScene=scene
   r.info.reset();composer.render(dt)
   g.calls=r.info.render.calls;g.peak=Math.max(g.peak||0,g.calls)
   if(!document.hidden&&g.started&&g.mode==='play'&&!g.sound.settings.quality&&level<3){
     // Loading a land stalls one frame. It says nothing about the graphics card.
     if(dt<.12){seconds+=dt;count++}
     if(seconds>=(g.mobile?1.5:3)){
       if(count/seconds<(g.mobile?49:level?40:50)){level++;resize()}
       seconds=count=0
     }
   }
 }
 // Build the shader programs before they are needed. Some drivers finish
 // a program on its first draw, so every hidden mesh is drawn once off screen.
 function warm(roots){
   const old=[],small=new T.WebGLRenderTarget(8,8,{type:T.HalfFloatType})
   r.setRenderTarget(small)
   for(const root of roots){
     r.compile(root,g.cam,g.universe)
     root.traverse(o=>{old.push([o,o.visible,o.frustumCulled]);o.visible=true;o.frustumCulled=false})
   }
   r.render(g.universe,g.cam)
   for(const [o,visible,culled] of old){o.visible=visible;o.frustumCulled=culled}
   r.setRenderTarget(null);small.dispose()
 }
 reset()
 return {draw,resize,reset,ripple,warm,get level(){return level},get pixelRatio(){return r.getPixelRatio()}}
}
