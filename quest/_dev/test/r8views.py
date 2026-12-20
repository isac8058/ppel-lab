from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
from io import BytesIO
from itertools import combinations
import json,base64,numpy as np
def font(size):return ImageFont.truetype('C:/Windows/Fonts/malgunbd.ttf',size)
def views(g,old):
    raw=g.p.evaluate("async o=>(await import('./test/r8views.js')).draw(__game.inspect(),o)",old)
    masks={}
    line=Image.new('RGB',(2700,980),'#0a192b')
    draw=ImageDraw.Draw(line)
    draw.rectangle((0,520,2700,980),fill='#f1f3f4')
    names=g.ko['bosses']+['열화의 군주']
    for i,(key,frames) in enumerate(raw.items()):
        arts=[Image.open(BytesIO(base64.b64decode(f))).convert('RGBA') for f in frames]
        mask=arts[0].getchannel('A').point(lambda x:255 if x>100 else 0)
        box=mask.getbbox()
        print(key,box)
        assert min(box[:2])>0 and max(box[2:])<600
        crop=mask.crop(box);w=round(crop.width*480/crop.height)
        norm=Image.new('L',(2400,480))
        norm.paste(crop.resize((w,480)),((2400-w)//2,0))
        masks[key]=np.array(norm)>127
        if old:continue
        color=['#ffbb49','#8ac6ff','#64f6bc','#ffb860','#ff91b6','#efe6fc'][i]
        dx=i*450
        draw.text((dx+225,35),names[i]+'  ·  '+g.ko['types'][i],fill=color,font=font(25),anchor='mm')
        draw.line((dx+55,70,dx+395,70),fill=color,width=2)
        f=arts[0].resize((450,450),Image.Resampling.LANCZOS)
        line.paste(f,(dx,70),f);line.paste('black',(dx,490,dx+450,940),mask.resize((450,450)))
        page=Image.new('RGB',(2400,700),'#112036');d=ImageDraw.Draw(page)
        for j,im in enumerate(arts):
            bb=im.getbbox()
            assert min(bb[:2])>0 and max(bb[2:])<600,(key,j,bb)
            page.paste(im,(600*j,56),im)
            d.text((600*j+300,47),names[i]+'  ·  '+['앞','옆','뒤','게임 시점'][j],font=font(29),fill=color,anchor='mm')
            d.line((600*j+54,90,600*j+546,90),fill=color,width=2)
        page.save('test/r8b_'+key+'_views.png')
    iou={x+' '+y:round(float((a&b).sum()/(a|b).sum()),4) for (x,a),(y,b) in combinations(masks.items(),2)}
    print(iou)
    Path('test/r8b_iou_'+('before' if old else 'after')+'.json').write_text(json.dumps(iou,indent=2))
    if not old:
        line.save('shots/r8b_lineup.png')
        assert max(iou.values())<.55
