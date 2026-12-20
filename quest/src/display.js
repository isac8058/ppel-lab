import * as T from 'three'
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js'
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js'
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js'
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js'
import {FXAAPass} from 'three/addons/postprocessing/FXAAPass.js'
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js'

export function display(g,r){
 r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.17
 r.info.autoReset=false
 const composer=new EffectComposer(r),base=new RenderPass(g.universe,g.cam)
 const bloom=new UnrealBloomPass(new T.Vector2(1,1),.315,.26,1.36)
 const grade=new ShaderPass({
   uniforms:{tDiffuse:{value:null},tint:{value:new T.Vector3()},shock:{value:0}},
   vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`uniform sampler2D tDiffuse;uniform vec3 tint;uniform float shock;varying vec2 v;
    void main(){vec3 c=texture2D(tDiffuse,v).rgb*tint;
    float l=dot(c,vec3(.2126,.7152,.0722));
    float d=distance(v,vec2(.5));
    gl_FragColor=vec4(mix(vec3(l),c,1.12-.95*shock)*(1.-.36*smoothstep(.28,.77,d)),1.);}`
 })
 for(const pass of [base,bloom,grade,new OutputPass(),new FXAAPass()])composer.addPass(pass)
 let level,seconds,count,lastScene,shadowFrame=0
 function resize(){
   const ratio=Math.min(devicePixelRatio,g.mobile?1.5:1.75)*(g.mobile?[1,.81,.72,.67][level]:level?.72:1)
   r.setPixelRatio(ratio);r.setSize(innerWidth,innerHeight,false)
   composer.setPixelRatio(ratio);composer.setSize(innerWidth,innerHeight)
   if(level>=2)bloom.setSize(innerWidth*ratio*.5,innerHeight*ratio*.5)
   bloom.enabled=level!==3
   g.cam.aspect=innerWidth/innerHeight;g.cam.updateProjectionMatrix()
 }
 function reset(){
   level=g.sound.settings.quality===2?3:0;seconds=count=0;resize()
 }
 function draw(dt,scene=g.universe,cam=g.cam){
   const actors=scene===g.universe?g.scene:scene
   for(const obj of actors.children)if(obj.visible)obj.billboard?.(cam)
   base.scene=scene;base.camera=cam
   const tint=[[1,1,1],[1.1,.98,.86],[.85,.9,1.18],[.88,1.08,1],[.94,1,1.15],[1.11,.92,1.04]]
   grade.uniforms.tint.value.fromArray(tint[scene===g.universe?g.p.zone+1:0])
   if(scene===g.universe&&g.boss?.seal===4)grade.uniforms.tint.value.multiplyScalar(.44)
   grade.uniforms.shock.value=Math.min(1,(g.shock||0)*4)
   // Reuse the depth map for a few frames on a slow phone. Keep all
   // character, impact and camera updates on the display frame.
   r.shadowMap.autoUpdate=!g.mobile||!level||scene!==g.universe
   if(!r.shadowMap.autoUpdate)r.shadowMap.needsUpdate=shadowFrame++%[1,2,4,6][level]===0||scene!==lastScene
   lastScene=scene
   r.info.reset();composer.render(dt)
   g.calls=r.info.render.calls;g.peak=Math.max(g.peak||0,g.calls)
   if(!document.hidden&&g.started&&g.mode==='play'&&!g.sound.settings.quality&&level<3){
     seconds+=dt;count++
     if(seconds>=(g.mobile?1.5:3)){
       if(count/seconds<(g.mobile?49:level?40:50)){level++;resize()}
       seconds=count=0
     }
   }
 }
 reset()
 return {draw,resize,reset,get level(){return level},get pixelRatio(){return r.getPixelRatio()}}
}
