import * as T from 'three'

// Atlas pigment is decoded after the sRGB conversion. Keep skin, lashes,
// pupils and catchlights independent of the per-character iris palette.
const irises={
 hero:0xc27743,sage:0x28998b,smith:0xe46821,helper:0xe88527,
 fellow0:0xef7821,fellow1:0xe23469,fellow2:0x3fab57,fellow3:0xaa64ea,
 fellow4:0xdd492c,fellow5:0x4585ed,fellow6:0x99a02b
}

function paint(material,part,name){
 material.customProgramCacheKey=()=>part
 material.onBeforeCompile=shader=>{
   let fs=shader.fragmentShader
   const face=part==='portrait',hair=part==='locks'
   if(face){
     shader.uniforms.iris={value:new T.Color(irises[name])}
     fs='uniform vec3 iris;\n'+fs.replace('#include <map_fragment>',`
       #include <map_fragment>
       vec3 p=diffuseColor.rgb;
       float mask=smoothstep(.018,.072,min(p.g,p.b)-p.r);
       vec3 eye=mix(vec3(.056,.018,.036),iris,sqrt(p.g));
       eye=mix(eye,vec3(1.,.839,.524),smoothstep(.45,1.,p.g)*.89);
       diffuseColor.rgb=mix(p,eye,mask);`)
   }
   if(hair){
     shader.vertexShader='varying vec3 strand;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
       #include <begin_vertex>
       strand=position;`)
     fs='varying vec3 strand;\n'+fs
   }
   // Use the scene's actual light direction for the two soft boundaries.
   // A small portion of the original toon lighting retains local colour.
   fs=fs.replace('#include <opaque_fragment>',`
     vec3 viewDir=normalize(vViewPosition);
     float key=normal.y;
     #if NUM_DIR_LIGHTS > 0
       key=dot(normal,directionalLights[0].direction);
     #endif
     float low=smoothstep(-.24,.26,key),high=smoothstep(.32,.86,key);
     vec3 base=diffuseColor.rgb;
     vec3 shadowTint=${face?'vec3(.99,.64,.68)':'vec3(.51,.35,.42)'};
     vec3 paint=base*mix(shadowTint,vec3(1.04,.955,.92),low);
     paint+=base*high*vec3(.22,.211,.175);
     float rim=1.-clamp(dot(viewDir,normal),0.,1.);
     outgoingLight=mix(paint,outgoingLight-totalEmissiveRadiance,.15)
                 +totalEmissiveRadiance+vec3(.081,.045,.035)*rim*rim*rim;
     outgoingLight=mix(outgoingLight,vec3(.088,.028,.023),.68*smoothstep(.53,.95,rim));
     ${hair?`
       float a=atan(strand.x,strand.z);
       float bandY=.238+.038*cos(3.*a+.4)+.057*normal.x+.045*viewDir.y;
       float width=.027+.009*sin(19.*a)+.006*cos(33.*a);
       float strip=1.-smoothstep(width*.4,width+.019,abs(strand.y-bandY));
       float gloss=strip*smoothstep(.13,.76,normal.z)*(.51+.49*high);
       outgoingLight+=gloss*(vec3(.165,.114,.083)+base*.79);
       outgoingLight*=mix(vec3(.68,.47,.46),vec3(1.),smoothstep(-.41,.12,strand.y));
     `:''}
     #include <opaque_fragment>`)
   shader.fragmentShader=fs
 }
 return material
}

export function dress(joint,mat,name,faces){
 const geo=joint.Face.geometry,p=geo.attributes.position
 if(!geo.attributes.uv){
   const uv=[]
   for(let i=0;i<p.count;i++){
     // Project onto the curved cheek. The entire back samples the gutter.
     uv.push(p.getZ(i)>.04?T.MathUtils.clamp(.5+p.getX(i)/1.003,.015,.985):.015,
       T.MathUtils.clamp(.5+(p.getY(i)+.078)/.697,.025,.975))
   }
   geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 }
 const map=faces.clone()
 map.repeat.set(.5,1/3)
 map.offset.y=2/3
 const face=joint.Face.material=paint(new T.MeshToonMaterial({map,vertexColors:true}),'portrait',name)
 paint(mat,'garments',name)
 const hair=joint.Hair.material=paint(new T.MeshToonMaterial({vertexColors:true}),'locks',name)
 hair.emissive=mat.emissive
 return face
}

export function outline(){
 const line=new T.MeshBasicMaterial({color:0x522b2c,side:T.BackSide})
 line.onBeforeCompile=shader=>{
   shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',`
     #include <project_vertex>
     vec3 n=normalize(normalMatrix*normal);
     vec2 ink=n.xy*vec2(projectionMatrix[0][0]/projectionMatrix[1][1],1.);
     gl_Position.xy+=ink*.0044*gl_Position.w;
     gl_Position.z+=.000012*gl_Position.w;`)
 }
 return line
}
