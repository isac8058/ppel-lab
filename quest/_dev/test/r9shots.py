from PIL import Image,ImageDraw
from r9plot import canvas,font,ink,mint,orange,grid,card,bg,slate,gold
from r8 import start
from playtest import Game
from pathlib import Path
import json,io,base64,sys
def strip(label,title,caption,rows,w,h,extra=0):
    im,d=canvas(44+(w+5)*len(rows[0][1]),128+len(rows)*(h+80)+extra,title,caption)
    for j,(name,pics) in enumerate(rows):
        top=103+j*(h+80)
        d.text((23,top),name,font=font(21,True),fill=mint)
        for k,(pic,s) in enumerate(pics):
            x=24+k*(w+5);y=top+40
            sw,sh=pic.size
            scale=max(w/sw,h/sh)
            dx,dy=(sw-w/scale)/2,(sh-h/scale)/2
            patch=pic.crop((dx,dy,sw-dx,sh-dy)).resize((w,h),Image.Resampling.LANCZOS)
            im.paste(patch,(x,y))
            for u,v in s['feet']:
                a=x+(sw*u-dx)*scale;b=y+(sh*v-dy)*scale
                d.ellipse((a-5,b-5,a+5,b+5),gold,bg,2)
            d.rectangle((x,y+h,x+w-1,y+h+29),card)
            text=f"{s['t']:.2f} s"
            if label.startswith('follow_') or label=='villager':text+=f"     {s['v']:.1f} m/s"
            d.text((x+8,y+h+2),text,font=font(16),fill=slate)
    if label=='knock':
        y=im.height-243
        d.text((28,y-29),'속도   m/s',font=font(17,True),fill=ink)
        for v in [0,1,2,3]:
            yy=y+183-v*58
            d.line((85,yy,im.width-52,yy),grid,2)
            d.text((42,yy-11),str(v),font=font(18),fill=slate)
        def pt(t,v):return (85+t/.25*(im.width-137),y+183-v*58)
        for k in range(6):
            x,yy=pt(k*.05,0)
            d.text((x-20,yy+8),f'{k*.05:.2f} s',font=font(16),fill=slate)
        data=json.loads(Path('test/r9_after.json').read_text())
        values=next(q['samples'] for q in data['knock'] if q['kind']=='slime' and q['fps']==60 and q['r']==.27)
        xy=[pt(t-1/120,v) for t,r,v in values if t<=.25]
        d.line(xy,mint,5)
        for x,y in xy:d.ellipse((x-5,y-5,x+5,y+5),mint)
    im.save('shots/r9_'+label+'.png')

def capture(browser):
    logs={}
    def take(name,ticks):
        print(name,flush=True)
        p.evaluate("""async name=>{window.draw9=await (await import('./test/r9stage.js')).stage(__game.inspect(),name)}""",name)
        out=[]
        for n in ticks:
            s=p.evaluate('n=>draw9(n)',n)
            raw=s.pop('image')
            pic=Image.open(io.BytesIO(base64.b64decode(raw) if raw else p.screenshot(scale='css'))).convert('RGB')
            out.append((pic,s))
        logs[('phone_' if g.phone else '')+name]=[s for pic,s in out]
        return out
    g=start(Game,browser)
    p=g.p
    p.set_viewport_size(dict(width=920,height=720))
    if 'phoneonly' not in sys.argv:
        ticks=[0,4,7,10,12,14,16,18,20,23,26,30]
        rows=[('산화 마왕    ·    정면 충돌과 반동',take('king',ticks)),
              ('망각 골렘    ·    팔 옆을 돌아 등 뒤로 이동',take('golem',[0,4,7,10,13,16,19,22,25,28,34,40])),
              ('열화의 군주    ·    몸통에 닿은 뒤 일어서기',take('decay',ticks))]
        strip('roll_block','구르기와 몸의 접촉','게임 카메라    ·    각 칸 아래에 구르기를 시작한 뒤 지난 시간을 표시했습니다.',rows,244,235)
        strip('boss_push','보스가 다가올 때 용사의 이동','게임 카메라    ·    돌진하는 앞면과 내려오는 몸 아래에서 용사가 밀려납니다.',[
            ('단선 대마왕    ·    돌진',take('tyrant',[0,4,7,10,14,18])),
            ('잡음 망령    ·    착지',take('wraith',[0,3,6,9,12,16]))],368,286)
        strip('knock','슬라임의 밀려남','검에 맞은 뒤 0.20초 동안 0.27 m 이동했습니다. 점은 각 프레임의 평균 속도입니다.',[('피격 직후부터 정지까지',take('knock',[0,2,4,6,9,13]))],246,210,270)
        strip('villager','마을 사람의 방향 전환','금색 점은 발바닥이 지면에서 2.2 cm 이내에 있는 구간입니다.',[('감속과 정지    ·    방향 전환    ·    다시 걷기',take('villager',[57,72,81,87,95,104,112,125]))],202,304)
        for key,label,ticks in [('walk','걷기',range(48,96,4)),('run','뛰기',range(48,72,2)),('stop','멈춤과 출발',[78,86,94,99,104,110,127,146,152,158,165,175])]:
            strip('follow_'+key,'동료의 '+label,'금색 점은 발바닥이 지면에서 2.2 cm 이내에 있는 구간입니다. 아래 수치는 시간과 실제 속도입니다.',[('첫째 땅    ·    옆모습',take('follow_'+key,ticks))],176,292)
        strip('follow_game','용사와 동료의 이동','게임 카메라    ·    첫째 땅에서 이동 방향을 바꾸고 멈추는 동안 동료의 속도를 쟀습니다.',[('출발과 직진    ·    방향 전환    ·    감속과 정지',take('follow_game',[0,20,45,75,110,120,130,145,157,165,180,204]))],238,244)
    g.finish()
    g=start(Game,browser,True)
    p=g.p
    pics=take('golem',[16])+take('follow_game',[130])
    im,d=canvas(850,1012,'휴대폰 모의 화면','390 × 844    ·    기기 배율 3')
    for i,(pic,_) in enumerate(pics):
        x=25+i*410
        d.text((x,108),['망각 골렘 앞에서 멈춘 구르기','첫째 땅에서 동료와 이동'][i],font=font(19,True),fill=mint)
        im.paste(pic,(x,146))
    im.save('shots/r9_phone.png')
    if 'phoneonly' not in sys.argv:Path('test/r9_frames.json').write_text(json.dumps(logs,indent=2))
    g.finish()
