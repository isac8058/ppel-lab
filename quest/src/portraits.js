import {people} from './cutout.js'

// The atlas follows the same order as the turnarounds in art_src/r7.
export function portrait(model){
 const i=people.indexOf(model)
 if(i<0)return ''
 return `<span class="cameo" data-model="${model}"><img src="assets/art/faces.webp" alt="" style="left:${-100*(i%4)}%;top:${-100*Math.floor(i/4)}%"></span>`
}
