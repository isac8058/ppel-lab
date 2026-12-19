export const config={
 videoBase:'../Video/research/v8/',
 homeUrl:'../index.html?view=classic',
 contactUrl:'',
 contactEmail:{
   address:'smlim@jbnu.ac.kr',
   ko:['이제 새로운 길에 도전하는 문이 열렸습니다.','함께하고 싶다면 여기로 연락하세요.'],
   en:['Now a door to a new challenge is open.','Want to join us? Contact us here.']
 },
 art:{cert_paper:'assets/art/cert_paper.webp',manga_hero:'assets/art/manga_hero.webp',intro_lab:'assets/art/intro_lab.webp',newworld_sky:'assets/art/newworld_sky.webp',grimoire_page:'assets/art/grimoire_page.webp'},
 grades:[
   {rank:'S',seconds:420,deaths:0,combo:30,books:5},
   {rank:'A',seconds:510,deaths:1,combo:20,books:5},
   {rank:'B',seconds:600,deaths:3,combo:10,books:4},
   {rank:'C',seconds:Infinity,deaths:Infinity,combo:0,books:0}
 ],
 defaultLanguage:'ko'
}
const lang=new URLSearchParams(location.search).get('lang')
export const initialLanguage=['ko','en'].includes(lang)?lang:config.defaultLanguage
