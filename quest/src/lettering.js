export function label(c,str,y,size,color='#fff4c5'){
 c.fillStyle=color;c.textAlign='center';c.textBaseline='middle'
 c.font='900 '+size+'px "Malgun Gothic","Apple SD Gothic Neo",sans-serif'
 c.shadowColor='#04172d';c.shadowBlur=9;c.shadowOffsetY=3
 c.fillText(str,innerWidth/2,innerHeight*y,innerWidth*.91)
}
export function flash(c,opacity){
 c.save();c.globalAlpha=Math.min(1,opacity);c.fillStyle='white';c.fillRect(0,0,innerWidth,innerHeight);c.restore()
}
