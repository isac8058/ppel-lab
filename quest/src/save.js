const key='ppel.quest.v3'
export function load(){
 try{const a=JSON.parse(localStorage.getItem(key));return a?.level&&Array.isArray(a.books)?a:null}catch{return null}
}
export function erase(){try{localStorage.removeItem(key)}catch{}}
export function save(g){
 if(!g.started||g.p.dead)return
 const p=g.p
 const fields='x z angle level hp mp xp gold ores sword books stage zone cleared portal defeated finished kills elapsed deaths unsealed watched hints met healed charge portals special held shown chests materials maxCombo swept perfectDodges maxPerfectDodges hitsTaken opened staggerCounts certificateDate duel order seals'.split(' ')
 try{localStorage.setItem(key,JSON.stringify(Object.fromEntries(fields.map(k=>[k,p[k]]))))}
 catch{g.ui.toast(g.s.saveError)}
}
