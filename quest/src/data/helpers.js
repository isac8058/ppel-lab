// Change region and line here. The model stays with the person.
// Author dialogue is valid only for the paper recorded in authorBook.
export const helpers=[
 {id:'qasim',name:'Qasim Raza',roleKo:'박사과정',roleEn:'Ph.D. Student',photo:'assets/helpers/qasim_raza_v2.jpg',region:'energy',line:'normal',model:'fellow0'},
 {id:'heejung',name:'Heejung Shin (신희정)',roleKo:'학부생',roleEn:'Undergraduate Student',photo:'assets/helpers/shin_hee_jung_opt.jpg',region:'village',line:'guide',model:'fellow1'},
 {id:'imran',name:'Dr. Habibulla Imran',roleKo:'박사후 연구원',roleEn:'Postdoctoral Researcher',photo:'assets/helpers/habibulla_imran_opt.jpg',region:'biosensor',line:'author',authorBook:'biosensor',model:'fellow2'},
 {id:'aqila',name:'Aqila Che Ab Rahman',roleKo:'박사과정',roleEn:'Ph.D. Student',photo:'assets/helpers/aqila_binti_che_ab_rahman_v2.jpg',region:'ai',line:'normal',model:'fellow3'},
 {id:'omkar',name:'Omkar Patil',roleKo:'박사과정',roleEn:'Ph.D. Student',photo:'assets/helpers/patil_omkar_v2.jpg',region:'cherry-blossom',line:'author',authorBook:'harvest',model:'fellow4'},
 {id:'swarali',name:'Swarali Joshi',roleKo:'박사과정',roleEn:'Ph.D. Student',photo:'assets/helpers/joshi_swarali_kiran_v2.jpg',region:'memory',line:'writer',authorBook:'memory',model:'fellow5'},
 {id:'rafiq',name:'Rafiq Muheeb',roleKo:'박사과정',roleEn:'Ph.D. Student',photo:'assets/helpers/muheeb_rafiq_v2.jpg',region:'village',line:'refill',model:'fellow6'}
]
export function assigned(book){
 return helpers.find(h=>h.region===book.id||h.region===book.region)
}
