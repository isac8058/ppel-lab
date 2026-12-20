from pathlib import Path
import json,math,statistics
from PIL import Image,ImageDraw,ImageFont
from functools import lru_cache
@lru_cache(None)
def font(n,b=False):
    return ImageFont.truetype('C:/Windows/Fonts/malgun'+('bd' if b else '')+'.ttf',n)
ink='#f0f4ff'
slate='#afc4da'
blue='#7ebeff'
mint='#4ce8c1'
orange='#ff976b'
gold='#ffe285'
bg='#0b1425'
card='#15253b'
grid='#293d56'
names=['산화 마왕','망각 골렘','은폐 안개 정령','잡음 망령','단선 대마왕','열화의 군주']
kinds=['king','golem','mist','wraith','tyrant','decay']
def canvas(w,h,title,caption):
    im=Image.new('RGB',(w,h),bg)
    d=ImageDraw.Draw(im)
    d.rectangle((32,27,39,87),fill=mint)
    d.text((56,14),title,font=font(32,True),fill=ink)
    d.text((57,62),caption,font=font(19),fill=slate)
    return im,d
def load(tag):
    return json.loads(Path('test/r9_'+tag+'.json').read_text(encoding='utf8'))
def maps(before,after=None):
    w=332
    im,d=canvas(w*6+70,950,'구르기 경로    ·    보스의 정면은 아래쪽','원은 몸의 범위입니다. 용사의 중심을 따라 그렸습니다. 굵은 선은 정면 진입, 가는 선은 비스듬한 진입입니다. 한 눈금은 1 m입니다.')
    for col,trial in enumerate([before,after]):
        if not trial:continue
        c=orange if not col else mint
        base=24+col*(3*w+22)
        d.text((base,106),'수정 후' if col else '수정 전',font=font(23,True),fill=c)
        for j,k in enumerate(kinds):
            x=base+w*(j%3);y=153+392*(j//3)
            d.rounded_rectangle((x,y,x+w-9,y+381),12,card)
            d.text((x+15,y+10),names[j],font=font(20,True),fill=ink)
            X=x+w/2-4;Y=y+209;s=28
            for i in range(-5,6):
                d.line((X+i*s,Y-5*s,X+i*s,Y+5*s),grid)
                d.line((X-5*s,Y+i*s,X+5*s,Y+i*s),grid)
            circles=after['shapes'][k] if after else [[0,0,1.18]]
            for a,b,r in circles:
                d.ellipse((X+(a-r)*s,Y+(b-r)*s,X+(a+r)*s,Y+(b+r)*s),'#385477',blue,2)
            for q in trial['paths']:
                if q['kind']!=k or q['fps']!=60 or not q['dodge']:continue
                pts=[(X+a*s,Y+(b+66)*s) for a,b,*_ in q['points']]
                d.line(pts,c if not q['tilt'] else gold,3 if not q['tilt'] else 1)
                a,b=pts[-1];d.ellipse((a-3,b-3,a+3,b+3),ink)
    im.save('shots/r9_roll_paths.png' if after else 'test/r9_original_paths.png')

def trails(before,after):
    im,d=canvas(1760,1270,'첫째 땅의 동행 경로','흰색은 용사입니다. 동료의 경로 위에 몸 방향을 화살표로 그렸습니다. 금색 점은 발을 디딘 곳입니다. 한 눈금은 2 m입니다.')
    for i,data in enumerate((before,after)):
        c=mint if i else orange
        left=24+i*866
        d.rounded_rectangle((left,117,left+842,1245),16,card)
        d.text((left+24,131),'수정 후' if i else '수정 전',font=font(25,True),fill=c)
        def pt(x,z):return (left+421+x*27,697+(z+50)*27)
        for x in range(-14,15,2):d.line((pt(x,-68),pt(x,-32)),grid)
        for z in range(-68,-30,2):d.line((pt(-14,z),pt(14,z)),grid)
        r=data['route']
        for key,col,w in [('p',ink,5),('h',c,3)]:
            pts=[pt(*s[key]) for s in r]
            d.line(pts,col,w)
        for j,s in enumerate(r):
            for k,f in enumerate(s['feet']):
                if f[2]<=.022 and (not j or r[j-1]['feet'][k][2]>.022):
                    x,y=pt(*f[:2])
                    d.ellipse((x-3,y-3,x+3,y+3),gold,bg)
            if j%30 or not s['speed']:continue
            a=s['heading'];x,y=pt(*s['h'])
            def tip(l,w):return (x+l*math.sin(a)+w*math.cos(a),y+l*math.cos(a)-w*math.sin(a))
            d.polygon([tip(11,0),tip(-7,-5),tip(-4,0),tip(-7,5)],c,bg)
        for j,(idx,label,dx,dz) in enumerate([(0,'출발',10,-6),(300,'왼쪽 회전',-88,34),(480,'정지와 유턴',-80,-55),(1020,'원운동 끝',30,34),(1419,'도착',-2,-54)]):
            x,y=pt(*r[idx]['p'])
            d.ellipse((x-6,y-6,x+6,y+6),ink,bg,2)
            d.text((x+dx,y+dz),label,font=font(17,True),fill=ink,stroke_fill=card,stroke_width=3)
        d.text((left+25,1190),'카메라가 한 바퀴 돌 때 동료가 이동한 거리    '+('0 m' if i else '11.75 m'),font=font(22,True),fill=c)
    im.save('shots/r9_follow.png')

def graph(before,after):
    im,d=canvas(1970,1224,'동료의 속도와 방향','0~24.5초    ·    프레임 사이의 위치 차로 속도와 가속도를 구했습니다. 방향 차는 초속 0.8 m를 넘을 때 표시했습니다.')
    for row,(key,name,hi) in enumerate([('speed','속도    m/s',8),('acc','가속도 크기    m/s²',640),('error','몸과 이동 방향의 차이    도',180)]):
        top=173+row*344
        for i,data in enumerate((before,after)):
            col=mint if i else orange
            left=28+i*976;x0=left+69
            limit=hi if not i or not row else 24
            d.rounded_rectangle((left,top,left+940,top+323),14,card)
            if not row:d.text((left,115),'수정 후' if i else '수정 전',font=font(28,True),fill=col)
            d.text((left+20,top+8),name,font=font(20,True),fill=ink)
            r=data['route']
            peak=max(s[key] for s in r if key!='error' or s['speed']>.8)
            d.text((left+917,top+13),f'최대   {peak:.2f}',anchor='ra',font=font(18,True),fill=col)
            def pt(t,v):return x0+34*t,top+269-210*v/limit
            for a,b in [(8,10),(17,17.5),(23.65,24.5),(17.5,20.5)]:
                d.rectangle((pt(a,limit),pt(b,0)),fill='#234364' if a==17.5 else '#203149')
            for x in range(0,25,2):
                d.line((pt(x,0),pt(x,limit)),grid)
                d.text(pt(x,-.06*limit),str(x),anchor='ma',font=font(15),fill=slate)
            for j in range(5):
                v=limit*j/4
                d.line((pt(0,v),pt(24.5,v)),grid,2)
                d.text((x0-12,pt(0,v)[1]),str(int(v)),anchor='rm',font=font(16),fill=slate)
            if row and i:
                d.line((pt(0,20),pt(24.5,20)),gold,2)
            points=[]
            for s in r:
                if key=='error' and s['speed']<=.8:
                    if len(points)>1:d.line(points,col,3)
                    points=[]
                else:points.append(pt(s['t'],s[key]))
            if len(points)>1:d.line(points,col,3)
    d.text((39,1200),'가로축은 초 단위입니다. 파란 구간에서는 카메라만 돌렸습니다. 수정 후 가속도와 각도는 세로축을 확대하고 기준값 20을 금색으로 표시했습니다.',anchor='ls',font=font(18),fill=slate)
    im.save('shots/r9_follow_graph.png')
if __name__=='__main__':
    a,b=load('original'),load('after')
    maps(a,b);trails(a,b);graph(a,b)
