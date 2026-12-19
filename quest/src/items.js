import {regions} from './data/regions.js'
import {config} from './config.js'
export const rarity=power=>power>=20?'legendary':power>=15?'epic':power>=10?'rare':'common'
export async function loadSpellbooks(){
 const response=await fetch('./data_spellbooks_r3.json')
 if(!response.ok)throw new Error('Spellbooks '+response.status)
 const {spellbooks,videoBase}=await response.json()
 const base=(config.videoBase||videoBase).replace(/\/?$/,'/')
 return regions.map(({card,spell})=>{
   const book=spellbooks.find(b=>b.region===card&&b.spell===spell)
   if(!Number.isFinite(book?.impactFactor))throw new Error('Invalid spellbook '+spell)
   const path=base+book.stem
   return {...book,rarity:rarity(book.impactFactor),film:l=>({
    video:path+'-'+l+'.mp4',poster:path+'-'+l+'.jpg',vtt:path+'.'+l+'.vtt'})}
 })
}
export const activePower=(g,i)=>g.p.books.includes(i)&&g.p.unsealed[i]?g.books[i].impactFactor:0
export const collectedPower=g=>g.books.reduce((sum,b,i)=>sum+activePower(g,i),0)
export const blades=[
 {attack:5,color:0xc2814a},{attack:10,color:0xff8035},{attack:16,color:0xcaffff},
 {attack:23,color:0x29e3cd},{attack:32,color:0x2eaaff}]
export const canForge=p=>p.sword<4&&p.ores[p.sword]
export function forge(g){
 const p=g.p
 if(!canForge(p))return
 p.ores[p.sword++]=false
 // Extra ore brings a second spray of sparks. It is never required to progress.
 g.bonusOre=p.materials>0
 if(g.bonusOre)p.materials--
 g.commit();g.hero.pose(p,g.time);g.ui.forge()
}
export function loot(g,e){
 const p=g.p,n=3+Math.floor(Math.random()*10)
 p.gold+=n
 if(e.boss&&p.zone<4)p.ores[p.zone]=true
 if(!e.boss)g.ui.float(e,'+'+n+' '+g.s.gold,'gold',1.9)
 g.sound.play('get')
}
