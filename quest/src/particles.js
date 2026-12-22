import * as T from 'three'

// Every spark, petal, puff and shard of the game is one instanced draw.
// A particle is written once. The vertex shader moves it along its whole life.
export const kind={glow:0,streak:1,hex:2,petal:3,smoke:4,shard:5,bubble:6,ember:7,flare:8}
const cache=new Map()
function linear(c){
 if(c.isColor)return c
 if(!cache.has(c))cache.set(c,new T.Color(c))
 return cache.get(c)
}
export function particles(scene,mobile){
 const size=mobile?1400:4200,rich=mobile?.5:1
 const geo=new T.InstancedBufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));geo.setIndex([0,1,2,0,2,3])
 const names=['birth','drift','tone','trait'],data={}
 for(const n of names){
   data[n]=new T.InstancedBufferAttribute(new Float32Array(size*4),4).setUsage(T.DynamicDrawUsage)
   geo.setAttribute(n,data[n])
 }
 data.birth.array.fill(-1e6);data.drift.array.fill(1)
 geo.instanceCount=size
 const now={value:0}
 const mat=new T.ShaderMaterial({uniforms:{now},transparent:true,depthWrite:false,
   blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
   vertexShader:`attribute vec4 birth,drift,tone,trait;uniform float now;
    varying vec2 q;varying vec3 hue;varying float sort,u,seed;
    void main(){
     float age=now-birth.w;u=age/drift.w;q=position.xy;hue=tone.rgb;
     sort=mod(trait.z,10.);seed=trait.w;
     if(age<0.||u>=1.){gl_Position=vec4(3.,3.,3.,1.);return;}
     float k=trait.y,s=k>.001?(1.-exp(-k*age))/k:age;
     vec3 p,vel;
     if(trait.z>=10.){
      // Around the birth point: radius, climb per second and first angle.
      float a=drift.z+age*(5.4-2.2*u),r=drift.x*(.35+.65*u)*(1.+.12*sin(age*5.+seed*9.));
      p=birth.xyz+vec3(cos(a)*r,drift.y*age,sin(a)*r);vel=vec3(-sin(a)*r*4.,drift.y,cos(a)*r*4.);
     }else{
      vel=drift.xyz*exp(-k*age)-vec3(0.,trait.x*age,0.);
      p=birth.xyz+drift.xyz*s-vec3(0.,.5*trait.x*age*age,0.);
      if(sort==3.)p+=vec3(sin(age*2.1+seed*20.),.3*sin(age*3.3+seed*7.),cos(age*1.7+seed*31.))*.3*min(1.,age);
     }
     vec4 m=modelViewMatrix*vec4(p,1.);
     float grow=sort==8.?1.-.35*u:sort==4.?.45+1.1*sqrt(u):sort==6.?.3+.9*u:(sort==0.||sort==2.)?1.-.55*u:1.-.75*u*u;
     vec2 c=position.xy;
     if(sort==1.){
      vec3 w=(modelViewMatrix*vec4(vel,0.)).xyz;vec2 d=normalize(w.xy+vec2(.0001));
      c=d*c.y*(1.+min(9.,length(w.xy)*.62))+vec2(-d.y,d.x)*c.x*.42;
     }else{
      float a=seed*6.28+age*(sort==3.?3.1:sort==5.?7.:sort==2.?1.4:.5)*(seed>.5?1.:-1.);
      if(sort==3.||sort==5.)c.x*=.35+.65*abs(cos(age*4.3+seed*12.));
      c=mat2(cos(a),sin(a),-sin(a),cos(a))*c;
     }
     m.xy+=c*tone.w*grow;gl_Position=projectionMatrix*m;
    }`,
   fragmentShader:`varying vec2 q;varying vec3 hue;varying float sort,u,seed;
    float hexagon(vec2 p){p=abs(p);return max(p.x*.866+p.y*.5,p.y);}
    void main(){
     float r=length(q),a=0.,cover=0.;vec3 c=hue;float fade=min(1.,u*14.)*(1.-u);
     if(sort<.5){a=pow(max(0.,1.-r),2.4);cover=.22;}
     else if(sort<1.5){a=pow(max(0.,1.-abs(q.x)),1.6)*pow(max(0.,1.-abs(q.y)),.8);fade=1.-u*u;cover=.2;c+=vec3(.22)*a*max(max(hue.r,hue.g),hue.b);}
     else if(sort<2.5){float h=hexagon(q);a=smoothstep(.12,.0,abs(h-.8))+.12*step(h,.8)+.35*smoothstep(.35,.0,abs(h-.8));}
     else if(sort<3.5){
      vec2 p=q*vec2(1.25,1.);p.y+=.12;float w=.62*sqrt(max(0.,1.-p.y*p.y))*(1.-.34*p.y);
      float notch=smoothstep(.0,.16,length(vec2(p.x*.8,p.y-.98))-.12);
      a=smoothstep(w,w-.14,abs(p.x))*notch*step(abs(p.y),1.);cover=1.;
      c*=.72+.36*smoothstep(-1.,1.,p.y)+.12*step(0.,p.x);fade=smoothstep(0.,.08,u)*(1.-smoothstep(.72,1.,u));}
     else if(sort<4.5){a=pow(max(0.,1.-r*r),1.5)*.62;cover=.85;c*=.82+.3*q.y;fade=smoothstep(0.,.1,u)*(1.-u)*(1.-u);}
     else if(sort<5.5){float d=abs(q.x)*1.5+abs(q.y);a=step(d,1.);cover=1.;c*=q.x>0.?1.25:.62;c+=hue*.7*step(.0,q.y)*step(0.,-q.x);fade=1.-smoothstep(.7,1.,u);}
     else if(sort<6.5){a=smoothstep(.17,0.,abs(r-.8))+.1*step(r,.8);}
     else if(sort>7.5){vec2 b=abs(q);a=exp(-b.x*17.)*pow(max(0.,1.-b.y),2.)+exp(-b.y*17.)*pow(max(0.,1.-b.x),2.);a+=pow(max(0.,1.-r),5.);c+=hue*a;fade=(1.-u)*(1.-u);}
     else {a=step(max(abs(q.x),abs(q.y)),.62);a+=.5*pow(max(0.,1.-r),2.);fade=1.-u*u;}
     a*=fade;if(a<.004)discard;
     gl_FragColor=vec4(c*a*mix(.5,1.,cover),a*cover);
     #include <colorspace_fragment>
    }`
 })
 const mesh=new T.Mesh(geo,mat);mesh.frustumCulled=false;mesh.renderOrder=6;mesh.name='Particles';scene.add(mesh)
 let head=0,first=-1,count=0
 function put(x,y,z,vx,vy,vz,life,scale,color,sort,{power=1,gravity=0,drag=0,delay=0,orbit=false}={}){
   const c=linear(color),i=head;head=(head+1)%size
   data.birth.setXYZW(i,x,y,z,now.value+delay);data.drift.setXYZW(i,vx,vy,vz,life)
   data.tone.setXYZW(i,c.r*power,c.g*power,c.b*power,scale)
   data.trait.setXYZW(i,gravity,drag,sort+(orbit?10:0),Math.random())
   if(first<0)first=i
   count++
 }
 function flush(){
   if(!count)return
   for(const n of names){
     const a=data[n];a.clearUpdateRanges()
     if(count<size&&first+count<=size)a.addUpdateRange(first*4,count*4)
     a.needsUpdate=true
   }
   first=-1;count=0
 }
 function step(dt){
   if(dt>50){data.birth.array.fill(-1e6);data.birth.clearUpdateRanges();data.birth.needsUpdate=true;now.value+=1;return}
   now.value+=dt;flush()
 }
 const many=n=>Math.max(1,Math.round(n*rich))
 return {put,step,flush,many,mesh,get now(){return now.value}}
}
