import {sculpt} from './parts.js'
export default ()=>sculpt('wraith',({box,gem,oval,ring,cone,bar,joint,both,ink,gold,light})=>{
 const violet=0x493775,iris=0xffb860,sky=0x82eaff
 joint('Chest',0,2.4,0,()=>{
   oval(ink,0,2.45,0,2.24,.51,1.12)
   both(s=>{
     bar(violet,[s*1,2.56,0],[s*3.78,2.87,-.44],.47,.11)
     bar(iris,[s*1.52,2.42,.32],[s*3.85,2.88,-.4],.071,.04)
     for(let i=0;i<4;i++)gem(i%2?iris:sky,s*(1+i*.38),2.51,.98-.099*i,.093,.22,.11)
   })
   ring(violet,0,2.47,.83,.63,.18);ring(iris,0,2.47,1.03,.55,.08)
   oval(iris,0,2.47,1.1,.43,.43,.18);gem(ink,0,2.47,1.26,.11,.38,.05)
   cone(violet,0,1.96,0,.96,.43,.67)
   cone(iris,0,1.62,0,.36,.1,.36)
 })
 joint('Orbit',0,2.46,0,()=>{
   for(let i=0;i<6;i++){
     const a=i*Math.PI/3
     ring(i%2?sky:iris,0,2.46,0,3.81,.067,Math.PI/2,a,0,.71)
     ring(violet,0,2.46,0,3.54,.15,Math.PI/2,a,0,.84)
   }
   both(s=>{
     const x=s*2.72
     cone(ink,x,2.94,0,.19,.17,.95)
     cone(iris,x,3.41,0,.71,.18,.39,12,-s*.51)
     cone(violet,x,3.47,0,.64,.24,.35,12,-s*.51)
     bar(sky,[x,3.31,0],[x+.41*s,4.01,0],.04)
     oval(light,x+.41*s,4.01,0,.135,.135,.135)
   })
 })
 joint('Signal',0,2.45,0,()=>{
   for(let i=-5;i<=5;i++)if(i)box(iris,i*.46,2.95,0,.077,.65+.55*Math.cos(i*2.8),.12)
 })
})
