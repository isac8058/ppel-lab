export const config={
 videoBase:'../Video/research/v8/',
 homeUrl:'../index.html?view=classic',
 contactUrl:'',
 defaultLanguage:'ko'
}
const lang=new URLSearchParams(location.search).get('lang')
export const initialLanguage=['ko','en'].includes(lang)?lang:config.defaultLanguage
