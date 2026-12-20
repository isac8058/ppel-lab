"""Blender 5.2. All dimensions in metres, Y up and Z toward the viewer.
Each swept lock has an elliptical section in a transported frame. Animated
parts are closed, indexed meshes with vertex pigments and independent pivots.
"""
import sys,json
from pathlib import Path
from math import sin,cos,pi,sqrt
from mathutils import Vector
sys.path.insert(0,str(Path(__file__).parent))
import cast as c
from cast import start,loft,box,export,objs

names=['hero','sage','smith','helper']+['fellow'+str(i) for i in range(7)]
# Undercoat, outer hair, coat, contrast, crystal
palette=[
 ('d59363','ffda98','69bceb','41618b','4dfbe1'),
 ('a490a4','f1e1e3','226467','183650','32e1c7'),
 ('7e2634','db5638','4f3b49','a34c2c','ff9a20'),
 ('914137','cd7050','ffb533','316d62','48e3d4'),
 ('ae3930','ff7730','f47a23','40344a','ffe449'),
 ('bb385b','ff8e9c','f68494','992852','ff6381'),
 ('377671','94c99b','1fa99c','20575d','89e952'),
 ('3b214e','814898','9850cc','452753','45ecff'),
 ('792039','cf434b','ff6153','9f1d3b','ffab55'),
 ('282042','484880','3d499b','30255f','ff9e25'),
 ('869234','e1ed6c','527544','344934','80e25d')]
cream='fff1d7'
skin='ffe1cb'
gold='ffbd57'
highlight='ffec9a'
brown='663738'
leather='a65732'
ink='382437'
aqua='52ebeb'
H=1.625
sides=(-1,1)

def end():
    c.end()
    mesh=objs[-1].data
    mesh.polygons.foreach_set('use_smooth',[True]*len(mesh.polygons))
    mesh.update()

def oval(x,y,z,w,h,d,col,n=10,a=0,r=5):
    loft((x,y,z),[(h*sin(t),w*cos(t),d*cos(t)) for t in
         [1.37*(2*j/(r-1)-1) for j in range(r)]],col,n,(0,0,a))

def band(x,y,z,w,h,d,col,n=12,a=0):
    loft((x,y,z),[(-h*.5,w*.91,d*.91),(-h*.31,w,d),(h*.31,w,d),(h*.5,w*.91,d*.91)],col,n,(0,0,a))

def sweep(rows,col,n=8,loop=False):
    index=len(c.verts)
    for center,u,v in rows:
        for j in range(n):
            a=j*2*pi/n
            c.verts.append(c.xyz(center+u*cos(a)+v*sin(a))-c.origin)
    def face(ids):
        c.faces.append(ids)
        c.colors.append(col)
    for k in range(len(rows) if loop else len(rows)-1):
        b=index+k*n;d=index+(k+1)%len(rows)*n
        for j in range(n):
            l=(j+1)%n
            face([b+j,b+l,d+l,d+j])
    if not loop:
        face([index+j for j in reversed(range(n))])
        face([index+(len(rows)-1)*n+j for j in range(n)])

def thread(points,r,col,n=6):
    pts=list(map(Vector,points));rows=[]
    axis=(pts[1]-pts[0]).orthogonal().normalized()
    for j,p in enumerate(pts):
        t=(pts[min(j+1,len(pts)-1)]-pts[max(j-1,0)]).normalized()
        v=t.cross(axis).normalized();axis=v.cross(t)
        rows.append((p,axis*r,v*r))
    sweep(rows,col,n)

def hoop(x,y,z,w,h,r,col,tilt=0):
    center=Vector((x,y,z));rows=[]
    vx=Vector((1,0,0));vy=Vector((0,cos(tilt),sin(tilt)))
    for j in range(24):
        a=j*pi/12
        rows.append((center+vx*(w*cos(a))+vy*(h*sin(a)),(vx*cos(a)+vy*sin(a))*r,vx.cross(vy)*r))
    sweep(rows,col,4,True)

def lock(a,b,d,e,width,depth,col=None,axis=(1,0,0),steps=9,tip=.004):
    """Cubic spine with a broad root, gently convex middle and fine tip."""
    a,b,d,e,u=map(Vector,(a,b,d,e,axis))
    rows=[]
    for j in range(steps+1):
        t=j/steps;q=1-t
        p=a*q**3+b*(3*t*q*q)+d*(3*t*t*q)+e*t**3
        tangent=((b-a)*q*q+(d-b)*(2*q*t)+(e-d)*t*t).normalized()
        v=tangent.cross(u).normalized();u=v.cross(tangent).normalized()
        radius=(sin(t*pi)**.76)*(1.24-.61*t)
        rows.append((p,u*(width*radius+.018*q+tip*t),v*(depth*radius+.012*q+.003*t)))
    sweep(rows,col or hair,9)

def flower(x,y,z,size,col):
    for j in range(5):
        a=j*2*pi/5
        oval(x+.55*size*sin(a),y+.55*size*cos(a),z,.34*size,.53*size,.23*size,col,7,-a,4)
    oval(x,y,z+.21*size,size*.31,size*.31,.022,gold,8)

def leaf(x,y,z,s,h,col):
    lock((x,y,z),(x+.1*h*s,y+.4*h,z+.05),(x+.48*h*s,y+.78*h,z+.024),
        (x+.81*h*s,y+h,z-.02),.31*h,.11*h,col,axis=(s,-.8,0),steps=7)
    thread([(x,y,z+.014),(x+.22*h*s,y+.47*h,z+.03+.1*h),(x+.6*h*s,y+.81*h,z+.018)],.006,'c6ed65')

def crystal(x,y,z,r,col):
    oval(x,y,z,r,r*1.08,r*.54,gold,10)
    oval(x,y,z+r*.32,r*.78,r*.85,r*.43,col,10)
    oval(x-r*.21,y+.31*r,z+.707*r,r*.19,r*.25,r*.09,'fffbe7',6,-.44,4)

def head():
    start(name+'Face',(0,H,0))
    profile=[(-.406,.044,.065,.107),(-.398,.107,.138,.099),(-.376,.18,.219,.075),
        (-.342,.258,.276,.058),(-.304,.32,.328,.038),(-.255,.385,.37,.024),
        (-.194,.429,.404,.012),(-.119,.453,.426,.004),(-.025,.471,.434,0),
        (.064,.471,.426,0),(.155,.446,.403,0),(.247,.40,.355,0),(.322,.323,.29,0),
        (.385,.232,.207,0),(.417,.123,.11,0),(.425,.047,.04,0)]
    loft((0,H,0),[(h,w,d,0,z) for h,w,d,z in profile],'ffffff',32)
    end()
    start(name+'Hair',(0,H,0))
    for s in sides:
        oval(.439*s,1.437,.044,.081,.092,.073,skin,10,-.28*s)
        oval(.47*s,1.44,.096,.038,.053,.021,'ee9f84',8,-.28*s)
    # The back mass sits well below the overlapping tips.
    if i!=10:oval(0,1.618,-.122,.495,.429,.401,mid,24,0,12)
    oval(0,1.837,-.061 if i in (1,6) else -.023,.484,.277,.424,mid,24,0,10)
    for j in ([] if i==10 else range(-6,7)):
        a=j*.259;x,z=sin(a),-cos(a)
        t=.066*cos(j*1.84)
        low=1.193+(abs(j)/6)*.153+.76*t
        if i in (3,7):low=1.191+t*.46+.035*j/6
        if sage:low=1.003+t
        if i==5:low+=.089
        if i==3:low=1.197+.025*cos(2*j)
        lock((.07*x,2.074,.07*z),(.49*x+.041,2.035,.5*z-.09),
             (.647*x-.084,1.483,.51*z-.156),(.371*x+.085*cos(j*2),low,.363*z-.109),
             .135,.088,hair if j%3 else mid,axis=(cos(a),0,sin(a)))
    # Upper layer curves straight out of the crown, with irregular wisps.
    for j in ([] if i in (3,10) else range(-4,5)):
        a=.36*j;x,z=sin(a),-cos(a)
        flare=.09 if i in (2,4,6,8) else .035
        lock((.156*x,2.008+.017*j,.137*z-.03),(.375*x+.052,2.181+.044*cos(2*j),.33*z-.102),
             (.579*x-.09,1.957,.539*z-.101),((.52+flare)*x-.062,1.532+.118*cos(j*3+i),.492*z-.099),
             .134,.061,hair,axis=(cos(a),0,sin(a)),steps=8)
    parted=i in (1,6)
    for s in sides:
        tip=.323 if i in (0,2,3,5,6,9) else .399
        lock((.13*s,2.014,.075),(.451*s,1.966,.213),(.566*s,1.481,.305),
             (tip*s,1.373,.289),.104,.066,hair,(.8,0,-.59*s))
        if i in (2,4,6,8) or sage:
            for j in range(2):
                lock((s*.12,2.034,.058),(s*.41,2.128-j*.101,.132),
                    (s*.492,1.665-j*.18,.093),(s*(.667-j*.032),1.917-j*.226,.088),
                    .098,.074,hair,(0,0,1))
        else:
            lock((s*.15,2.015,.04),(s*.525,2.015,.041),(s*.454,1.506,.19),
                 (s*.621,1.615+.052*s,.169),.094,.083,hair,(0,0,1))
        if i in (4,5,7,9) or sage:
            lock((s*.392,1.78,.128),(s*.665,1.375,.094),(s*.303,1.357,.08),
                 (s*.54,1.107+.08*s,.163),.051,.059,mid,(0,0,1))
        # Wing-shaped locks over each temple.
        lock((.026*s,2.081,.048),(.279*s,2.111,.377),(.402*s,1.534,.401),
             (.594*s,1.743-.032*s if parted else 1.567,.204),.117,.068,
             hair,axis=(.81,0,-.56*s))
    if i==7:
        for j in range(-2,3):
            x=.102*j
            lock((.108+.026*j,2.037,.073+.013*j),(x,2.065,.35),(x,1.823,.493-.04*abs(j)),(x,1.68+j*.008,.464-.011*j*j),.071,.052,hair,tip=.052)
    elif parted:
        for s in sides:
            lock((0,1.91,.313),(.129*s,2.21,.371),(.221*s,1.792,.522),
                 (.482*s,1.747,.287),.122,.082,hair,(0,1,0))
        if i==6:lock((-.067,1.965,.34),(-.286,1.814,.485),(-.106,1.65,.49),(.026,1.645,.48),.071,.051,hair)
    else:
        flip=-1 if i in (5,9) else 1
        for s in sides:
            lock((-.04*flip,2.056,.085),(.217*s,2.043,.406),(.23*s,1.727,.488),
                 (s*.351,1.646+s*.022,.323),.122,.061,hair,(.93,0,-.36*s))
        lock((.01,2.071,.102),(-.121*flip,2.123,.458),(-.172*flip,1.727,.523),
             (.077*flip,1.571+(i==5)*.065,.481),.127,.059,hair)
        lock((.016*flip,2.045,.117),(.104*flip,2.072,.429),(.096*flip,1.772,.505),
             (.041*flip,1.657,.506),.07,.037,hair)
    accessories()
    end()


def accessories():
    if hero:
        lock((.039,2.048,.027),(.151,2.171,.016),(.052,2.207,.068),(-.099,2.229,.061),.045,.045,hair,(0,0,1))
        lock((-.142,2.007,-.14),(-.354,2.085,-.027),(-.423,1.867,.067),(-.604,1.936,.024),.064,.073,hair,(0,0,1))
        leaf(.338,1.763,.415,1,.183,'75c255')
        leaf(.338,1.763,.436,-1,.11,'4baf69')
        band(.359,1.745,.42,.093,.033,.029,brown,10,.3)
        band(.36,1.748,.434,.085,.024,.022,aqua,10,.3)
    if sage:
        for s in sides:
            hoop(.094*s,1.477,.454,.066,.071,.009,'955226')
            thread([(.153*s,1.465,.454),(.333*s,1.487,.332),(.466*s,1.49,.093)],.01,gold)
            lock((s*.26,1.674,-.192),(.572*s,1.3,-.163),(.32*s,.97,-.29),(.676*s,1.218,-.31),.108,.079,hair,(0,0,1))
        thread([(-.03,1.485,.455),(0,1.506,.456),(.03,1.485,.455)],.01,gold)
        for j in [-1,0,1]:
            lock((j*.052,1.296,.247),(j*.067,1.274,.347),(j*.062,1.181,.294),(j*.05,1.08+.07*abs(j),.273),.055,.056,'ffffff',steps=6)
    if i in (2,4):
        for j in [-1,0,1]:
            if j==-1 and i==4:continue
            x=.157*j
            lock((x,2.029,.02),(x-.17,2.168,.026),(x+.021,2.286,.089),(x+.134 if smith else x+.149,2.294-.07*j if smith else 2.152,.07),
                 .084 if smith else .051,.069,hair,(0,0,1))
        if i==4:
            lock((-.051,2.013,-.142),(-.22,2.244,.032),(-.18,2.463,.03),(.036,2.317,.051),
                 .04,.038,hair,(0,0,1))
        if smith:
            band(0,1.786,-.046,.557,.102,.574,brown,26)
            box(0,1.87,.50,.209,.056,.043,gold)
            for s in sides:
                x=.207*s
                oval(x,1.87,.444,.191,.163,.124,brown,14,-s*.18,7)
                oval(x,1.886,.505,.168,.146,.086,gold,14,-s*.18,7)
                oval(x,1.893,.539,.13,.111,.077,'23949c',14,-s*.18,7)
                oval(x,1.906,.564,.106,.084,.061,aqua,12,-s*.18)
                oval(x-.041,1.937,.613,.031,.021,.018,cream,7)
        else:
            for x,y,r in [(.326,1.875,-.55),(.369,1.816,.3),(.393,1.748,-.46)]:
                box(x,y,.461+(y-1.8)*.21,.055,.162,.043,gold,r)
                box(x,y,.485+(y-1.8)*.21,.035,.147,.017,'ffef65',r)
    if i==3:
        oval(.017,2.015,-.053,.651,.245,.62,'ffb63b',28,-.139,12)
        band(.015,1.908,-.033,.6,.089,.625,brown,28,-.122)
        crystal(.408,1.884,.451,.085,gem)
        for s in sides:leaf(.01,2.212,0,s,.175,'94c731')
    if i==5:
        for s in sides:
            x=.448*s
            oval(x,2.001,-.059,.247,.238,.261,mid,14,0,8)
            for j in range(-1,2):
                oval(x+j*.078,2.002+j*.027*s,-.023,.131,.209,.238,hair,10,-.54*s,6)
            flower(.418*s,1.954,.252,.121,cream)
            thread([(.451*s,1.959,.233),(.52*s,1.77,.23)],.009,gold)
            oval(.52*s,1.764,.23,.023,.033,.024,gold,7)
    if i==6:
        leaf(.374,1.766,.339,1,.226,'80be28');leaf(.432,1.734,.337,1,.126,'c0da29')
    if i==7:
        for s in sides:
            for x,w,col in [(.541,.111,cream),(.59,.058,gold),(.604,.058,'fff7fd'),(.625,.049,gem)]:
                r=.205 if x<.6 else .175 if x<.62 else .12
                oval(s*x,1.572,.062,w,r,r,col,14,0,7)
        thread([(.5,1.61,.063),(.524,1.868,.069),(.36,2.073,.066),(.07,2.124,.035)],.031,cream,8)
        thread([(.521,1.727,.062),(.569,2.15,.063)],.017,gold)
        oval(.568,2.132,.064,.052,.059,.052,gem,10)
    if i==8:
        band(.25,2.047,-.123,.132,.189,.144,gold,14,-.37)
        for j in range(4):
            x=.23+.106*j
            lock((.223,2.038,-.127),(x,2.446,-.221),(x+.198,2.266,-.166-j*.061),
                (x+.094,1.847+.079*j,-.216),.099,.095,hair,(0,0,1))
        flower(.355,1.963,.368,.128,'ffac8b')
    if i==9:
        for s in sides:
            for j in range(6):
                x=(.403+.034*j)*s
                oval(x,1.38-.108*j,-.102+.025*j,.092,.113,.11,mid if j%2 else hair,9,.59*s*(-1)**j)
            band(.591*s,.793,.038,.088,.083,.103,gold,10)
            lock((.59*s,.795,.023),(.702*s,.672,.094),(.661*s,.606,.123),(.561*s,.535,.16),.075,.064,hair)
        hoop(.371,1.835,.383,.136,.136,.013,gold)
        for j in range(6):
            a=j*pi/3
            thread([(.373,1.835,.398),(.372+.167*cos(a),1.835+.167*sin(a),.392)],.011,'d97e49')
        crystal(.373,1.835,.416,.077,gem)
        thread([(.464,1.739,.371),(.531,1.56,.221),(.547,1.445,.21)],.009,gold)
        oval(.547,1.429,.211,.024,.057,.021,gem)
    if i==10:
        # Keep the fabric in the garment shader even as the hood follows the head.
        end()
        start(name+'Hood',(0,H,0))
        # Hood curves around the cheeks, leaving the fringe exposed.
        rows=[]
        for j in range(32):
            a=j*pi/16;v=Vector((sin(a),cos(a),0))
            rows.append((Vector((.543*sin(a),1.671+.507*cos(a)+.074*cos(3*a),.144+.15*cos(a))),
                         v*.059,Vector((0,0,.13))))
        sweep(rows,trim,8,True)
        sweep([(p+v*.23+z*.94,v*.39,z*.24) for p,v,z in rows],gold,6,True)
        oval(0,1.702,-.178,.607,.536,.549,trim,24,0,11)
        lock((0,2.046,.024),(.179,2.386,-.106),(.648,2.183,-.19),(.621,1.848,-.092),.165,.182,trim,(0,0,1))
        for s in sides:
            thread([(s*.069,1.378,-.598),(s*.082,1.426,-.645),
                    (s*.165,1.507,-.673),(s*.162,1.591,-.692)],.011,gold)
            oval(s*.162,1.591,-.694,.026,.026,.014,gold,8)
        band(.623,1.865,-.101,.057,.096,.061,gold)
        oval(.62,1.783,-.102,.061,.084,.051,gem)


def garment(low,w,d,col,edge,pleat):
    # Elliptical flared hem, alternating folds within one continuous mesh.
    rings=[(0,1),(.04,1.02),(.17,.972),(.63,.8),(1,.656)]
    for dye,profile in [(col,rings),(edge,[(.051,1.041),(.086,1.036),(.122,1.023)])]:
        b=len(c.verts);n=40
        for t,r in profile:
            for k in range(n):
                a=k*2*pi/n
                f=1+pleat*cos(10*a)*(1-t)
                y=low+t*((.716 if d<.21 else .748)-low)+pleat*.33*cos(10*a)*(1-t)
                c.verts.append(c.xyz((w*r*f*sin(a),y,d*r*f*cos(a)))-c.origin)
        for k in range(n):
            l=(k+1)%n
            for j in range(len(profile)-1):
                u=b+n*j
                c.faces.append([u+k,u+l,u+n+l,u+n+k]);c.colors.append(dye)
        for u in [b,b+n*(len(profile)-1)]:
            c.faces.append([u+j for j in range(n)]);c.colors.append(dye)

def cape():
    start(name+'Cape',(0,1.079,-.162))
    if smith:
        for s in sides:thread([(s*.182,1.109,-.122),(s*.135,1.036,-.19),(-s*.171,.716,-.166)],.025,leather)
    else:
        low=[.621,.281,.41,.492,.329,.885,.329,.367,.681,.31,.651][i]
        hue=cream if i in (5,6) else trim if i==10 else cloth
        def fabric(u,t):
            wide=.29+(.158 if hero else .231)*t
            return (wide*u,1.101+(low-1.101)*t-.043*(1-u*u)*t,
                -.19-.253*t+.143*u*u-.017*cos(3*pi*u)*t)
        def pleats(y,hue):
            rows=[]
            for j in range(25):
                u=j/12-1
                a=Vector(fabric(u,y[0]));b=Vector(fabric(u,y[1]))
                rows.append(((a+b)*.5,(a-b)*.5,Vector((0,0,.022+.015*sin((u+.21)*pi)**2))))
            sweep(rows,hue,8)
        pleats((0,1),hue)
        def edge(t):
            return [(x,y,z-.023) for x,y,z in [fabric(j/12,t) for j in range(-12,13)]]
        thread(edge(.965),.016,gold if not hero else 'b6fafa')
        for s in sides:
            for j in range(2):
                circuit=[fabric(s*u,t) for u,t in [(.77-j*.121,.936),(.77-j*.121,.801),(.685-j*.121,.756),(.685-j*.121,.57+j*.072)]]
                thread([(x,y,z-.047) for x,y,z in circuit],.008,gem if hero else gold)
                x,y,z=circuit[-1]
                oval(x,y,z-.049,.018,.018,.018,cream,6,0,4)
        oval(0,1.003,-.21,.308,.128,.153,hue,16,0,6)
        for k in range(2):
            thread([(-.295,1.094,-.176),(-.181,1.032-k*.061,-.332),(0,.986-k*.083,-.359),
                (.181,1.032-k*.061,-.332),(.295,1.094,-.176)],.017,trim if hero else gold)
    end()

def torso():
    start(name)
    oval(0,1.177,0,.119,.184,.134,skin,12)
    loft((0,0,0),[(.546,.211,.156),(.741,.204,.153),(.843,.217,.16),
        (.998,.279,.193),(1.083,.264,.163),(1.133,.141,.122)],trim,16)
    plate=cream if i in (0,3,4,6) else leather if smith else cloth
    skirt=i in (3,5,7,9,10)
    low=.215 if sage else .465 if skirt else .52
    w=.401 if sage else .371 if skirt else .307
    if skirt or sage:
        garment(low-.052,w-.029,.205,cream,gold,.038)
    garment(low,w,.219,plate if i!=3 else cloth,gold,.046 if skirt else .017)
    if hero or i in (1,2,4,6,7,8,9):
        length=.295 if sage else .411 if i in (2,9) else .456
        for j,col in enumerate([gold,cloth if hero else leather if smith else cream if i!=8 else 'dc4740']):
            r=.121-.014*j;z=.23+.013*j
            loft((0,0,0),[(length+.021*j,.011,.011,0,z+.021),
                (length+.078,r,.019,0,z),(.693+.011*j,r*.82,.022,0,z-.046)],col,8)
        for s in sides:
            thread([(s*.027,length+.059,.273),(s*.079,length+.097,.263),(s*.067,.638,.234)],.007,cream if hero else gold)
    # Contrasting panels and gold binding on the breastplate.
    loft((0,0,0),[(.734,.202,.167),(.777,.216,.176),(.951,.278,.203),
        (1.026,.267,.2),(1.092,.209,.165),(1.112,.142,.134)],plate,18)
    for s in sides:
        thread([(0,.867,.197),(.108*s,.835,.165),(.222*s,.817,.059)],.014,gold)
        thread([(.025*s,.873,.197),(.03*s,.921,.212),(.125*s,.973,.181),
                (.126*s,1.048,.169)],.01,gem if hero else gold)
        oval(.126*s,1.047,.168,.022,.028,.023,gold,7)
        if hero:
            thread([(s*.069,.771,.175),(s*.069,.825,.183),(s*.087,.849,.176)],.008,gem)
            thread([(s*.121,.65,.164),(s*.186,.57,.16),(s*.233,.526,.137)],.013,gold)
        if i in (1,3,5,6,7,9,10):
            # Folded lapels frame the brooch.
            lapel=cream if i in (1,3,5,9,10) else '389f88' if i==6 else 'd2bfff'
            lock((s*.221,1.074,.087),(s*.191,1.047,.183),(s*.081,.958,.231),
                 (s*.015,.867,.219),.046,.022,lapel,(1,0,0),steps=6)
        if smith:thread([(s*.115,.806,.148),(s*.125,.976,.176),(s*.172,1.126,.065)],.034,brown)
        if i==8:thread([(-.139*s,.787,.129),(.026*s,.923,.214),(.164*s,1.074,.108)],.023,'ffc672')
    band(0,.718,0,.243,.095,.192,brown,18)
    band(0,.744,0,.247,.017,.197,leather,18)
    box(0,.721,.196,.131,.085,.038,gold)
    box(0,.721,.213,.091,.052,.018,brown)
    box(0,.722,.229,.045,.014,.02,highlight)
    # Hip satchel with inset flap and ink vials.
    x=.206 if i!=3 else -.202
    box(x,.661,.168,.148,.182,.113,brown,-.14)
    box(x,.689,.219,.169,.099,.045,cream if hero else leather,-.14)
    box(x,.667,.25,.043,.049,.029,gold,.72)
    if i==3:
        thread([(-.215,.681,.21),(-.073,.858,.211),(.115,1.091,.194)],.023,brown)
        oval(-.202,.769,.209,.158,.052,.063,'9ec880',9,-.14)
    if i==5:
        crystal(.187,.654,.249,.095,cream)
        box(.189,.657,.32,.039,.112,.012,brown,.46)
    elif i==8:oval(.19,.628,.248,.076,.083,.069,gold,10)
    else:
        for k in range(3 if hero or i==10 else 1):
            xx=(.125 if i==3 else -.165 if not hero else .151)+k*.044
            zz=.25 if hero else .196
            dye=[aqua,'ff6089','9ee856'][k] if i==10 else gem
            rad=.018 if i==10 or hero else .034
            band(xx,.659,zz,rad,.124,rad,dye,7)
            for y in (.604,.714):band(xx,y,zz,rad*1.15,.032,rad*1.15,gold if i else brown,7)
    band(0,1.145,0,.171,.093,.154,gold,14)
    band(0,1.163,0,.16,.084,.146,cloth,14)
    for s in sides:
        oval(.175*s,1.099,.026,.196,.076,.185,cloth if not smith else trim,12,.22*s)
        thread([(.271*s,1.11,.092),(.144*s,1.068,.193),(0,1.035,.214)],.021,cloth if hero else gold)
        if hero:crystal(.126*s,1.069,.207,.038,highlight)
    if i in (3,5,8,10):flower(0,1.041,.232,.079,cream if i!=3 else 'ffda47')
    elif i in (7,9):
        box(0,1.024,.234,.125,.125,.05,gold,.785)
        box(0,1.024,.264,.093,.093,.021,gem,.785)
    elif not hero:crystal(0,1.032,.215,.064,gem)
    else:box(0,.987,.215,.048,.048,.024,gem,.785)
    end()
    cape()

def limbs():
    for s,side in [(-1,'R'),(1,'L')]:
        x=s*.137
        start(name+'Leg'+side,(x,.587,0))
        hose=cream if i in (5,8) else trim
        oval(x,.445,0,.1 if i!=8 else .128,.235,.109,hose,12,-.037*s,7)
        boot=cream if i in (0,4,6,7) else trim if i in (5,8,9) else brown
        band(x,.202,0,.098,.257,.101,boot)
        band(x,.299,0,.114,.057,.117,gold if hero else cream)
        band(x,.257,0,.108,.022,.111,leather)
        if hero:oval(x,.324,.093,.078,.083,.043,boot,10)
        if hero:
            thread([(x-.056,.276,.111),(x,.232,.115),(x+.056,.276,.111)],.01,gem)
            thread([(x,.239,.115),(x,.153,.116)],.01,gem)
        else:crystal(x,.205,.113,.039,gem)
        band(x,.035,.038,.122,.07,.179,brown,16)
        band(x,.065,.038,.124,.034,.181,gold,16)
        loft((x,0,.04),[(.062,.119,.172),(.096,.12,.17),(.128,.115,.158),(.155,.1,.134,0,-.018),
                          (.175,.075,.098,0,-.029),(.183,.041,.051,0,-.038)],boot,16)
        thread([(x-.115,.088,.074),(x-.087,.145,.085),(x,.173,.082),(x+.087,.145,.085),(x+.115,.088,.074)],.016,cloth if hero else leather)
        end()
        x=s*(.325 if i in (3,5,7,9,10) else .301)
        start(name+'Arm'+side,(x,1.035,0))
        oval(x,.884,0,.085,.198,.094,trim if hero else cream,10,s*.117,6)
        shoulder=cream if i in (0,4,5,6) else cloth
        if i in (1,3,5,7,8,9,10):
            # Turned down decorative shoulder capelets follow the raised arms.
            mantle=cream if i in (1,5) else trim if i==10 else cloth
            length=.841 if i in (1,3,5,10) else .879
            loft((x,0,0),[(length,.177,.179,.028*s,0),(length+.054,.163,.17,.02*s,0),
                  (1.01,.14,.147),(1.102,.105,.118,-.02*s,0),(1.133,.033,.045,-.04*s,0)],mantle,14)
            band(x+.027*s,length+.029,0,.183,.031,.186,gold,14)
            thread([(x-.061*s,1.079,.101),(x+.048*s,.974,.155),(x+.058*s,length+.074,.168)],.01,gold)
            oval(x+.058*s,length+.074,.168,.021,.022,.015,gem,7,0,4)
        else:
            loft((x,0,0),[(.95,.139,.141),(.982,.141,.139),(1.05,.128,.124),
                            (1.09,.091,.09),(1.119,.055,.059),(1.132,.029,.033)],shoulder,14)
            band(x,.958,0,.147,.036,.148,gold,14)
            if hero:
                band(x,.905,0,.108,.066,.114,cream)
                thread([(x-.067*s,1.06,.098),(x+.015*s,1.03,.132),(x+.022*s,.972,.137)],.01,gem)
            else:crystal(x,1.008,.134,.035,gem)
        xx=x+.032*s
        glove='ab302e' if smith else brown if i in (0,4,7) else skin
        sleeve=cream if hero or i in (3,5,6,10) else glove if smith else cloth
        loft((xx,0,.025),[(.624,.085,.093),(.674,.092,.103),(.787,.075,.09),(.827,.105,.109)],sleeve,12)
        if i in (1,3,5,7,8,9,10):
            oval(xx,.738,.028,.109,.147,.114,sleeve,10,s*.09,6)
        else:band(xx,.815,.025,.109,.041,.116,gold if hero else trim)
        band(xx,.643,.028,.096,.045,.107,gold)
        if hero:thread([(xx,.79,.129),(xx+.033*s,.76,.118),(xx+.031*s,.661,.126)],.009,gem)
        oval(xx,.556,.069,.098,.106,.11,glove,12,0,7)
        oval(xx-s*.061,.572,.137,.054,.063,.057,glove,9)
        end()


def tool():
    if i not in (1,2,4,6,8,10):return
    start(name+'Tool')
    x=-.396
    z=.153
    if smith:
        thread([(x,.562,z),(x,.552,.649)],.047,brown,9)
        for j in range(4):
            oval(x,.562,.224+.076*j,.056,.055,.026,gold,8)
        box(x,.56,.631,.349,.316,.232,ink)
        for s in sides:box(x+s*.169,.56,.631,.075,.341,.247,gold)
        box(x,.56,.753,.221,.11,.028,'f04426')
        box(x,.56,.769,.179,.052,.018,'ffcf35',.24)
    elif sage:
        thread([(x,.551,z),(-.642,.576,.299)],.04,brown,8)
        thread([(-.607,.054,.288),(-.759,1.487,.387)],.039,brown,9)
        for y in [.086,.499,.573,1.309,1.417]:band(-.602-.107*y,y,.288+.068*y,.057,.052,.062,gold,9)
        for a in (1.185,1.945):hoop(-.77,1.583,.392,.19+.009*sin(a*3),.179,.017,gold,a)
        loft((-.771,1.595,.392),[(-.178,.01,.012),(0,.107,.094),(.179,.01,.012)],gem,7)
    elif i==10:
        oval(x,.52,.199,.113,.118,.104,gem,11)
        band(x,.592,.199,.086,.077,.082,gold)
        oval(x-.035,.543,.292,.022,.033,.012,cream,7)
    else:
        thread([(x,.478,z),(-.561,1.013,.233)],.029,leather,8)
        if i==4:
            for j in range(5):band(-.51-j*.018,.859+j*.045,.22,.072,.037,.07,gold if j%2 else leather,10,.29)
            oval(-.593,1.103,.226,.081,.079,.082,gem,10)
        elif i==6:
            thread([(-.561-.097*sin(t)*(.2+.8*t/8),1.087+.099*cos(t)*(.2+.8*t/8),.232) for t in [k*.4 for k in range(21)]],.017,gem)
            leaf(-.536,.961,.234,-1,.126,'8bda4a')
        else:
            thread([(-.479,.751,.186),(-.651,.921,.196),(-.664,1.045,.222)],.019,leather)
            flower(-.647,.937,.22,.082,'ffa09d')
            flower(-.553,1.031,.235,.075,'ffc6af')
    end()

def pigment():
    # Bake short range contact shadows into the vertex colours once.
    # The renderer can then keep a low draw count without a screen pass.
    from mathutils.bvhtree import BVHTree
    points=[];tris=[]
    for o in objs:
        offset=len(points)
        points.extend(v.co+o.location for v in o.data.vertices)
        tris.extend(tuple(offset+j for j in f.vertices) for f in o.data.polygons)
    bvh=BVHTree.FromPolygons(points,tris,all_triangles=True)
    directions=[]
    for j in range(24):
        z=(j+.5)/12-1;r=sqrt(1-z*z);a=j*2.399963
        directions.append(Vector((r*cos(a),r*sin(a),z)))
    for o in objs:
        mesh=o.data
        colors=mesh.color_attributes.active_color.data
        weights=[]
        for v in mesh.vertices:
            origin=v.co+o.location+v.normal*.003
            amount=0.
            for d in directions:
                w=v.normal.dot(d)
                if w>.02:
                    t=bvh.ray_cast(origin,d,.157)[3]
                    if t is not None:amount+=w*(1.-t/.157)
            weights.append(min(1,amount/6))
        for loop in mesh.loops:
            strength=weights[loop.vertex_index]
            channel=colors[loop.index]
            r,g,b,a=channel.color_srgb
            channel.color_srgb=(r*(1-.21*strength),g*(1-.34*strength),b*(1-.29*strength),a)

for i,name in enumerate(names):
    shade,hair,cloth,trim,gem=palette[i]
    mid=''.join('%02x'%round(int(hair[j:j+2],16)*.73+int(shade[j:j+2],16)*.27) for j in (0,2,4))
    hero,sage,smith=i==0,i==1,i==2
    head();torso();limbs();tool()
    triangles=sum(len(o.data.polygons) for o in objs)
    print('TRIS',name,triangles)
    assert 12000<=triangles<=20000
    pigment()
    export(name)
    assert (c.base/'assets/models'/(name+'.glb')).stat().st_size<=900000

if '--check' in sys.argv:
    import bpy,review_shots
    # The tool sets line width from the entire group's bounding box.
    # Use the individual strand scale for the wire review instead.
    def thin_lines(scene,*args):
        for obj in scene.objects:
            modifier=obj.modifiers.get('QA_Wire')
            if modifier:
                modifier.thickness=.0017
                modifier.use_even_offset=False
    for i,group in enumerate(c.cast):
        for o in group:
            o.location.x+=(i%4-1.5)*1.89
            o.location.z+=2.72*(i//4)
    bpy.app.handlers.render_pre.append(thin_lines)
    try:
        for mode in ('random','wire'):
            review_shots.run(objects=[o.name for group in c.cast for o in group],
                out=str(c.work/('r6c_'+mode+'.png')),views=['front','three_quarter'],res=1024,mode=mode)
    finally:
        bpy.app.handlers.render_pre.remove(thin_lines)
    for key in names:
        review=json.loads((c.work/(key+'.json')).read_text())
        assert review['pass'] and not review['warnings'], (key,review['errors'],review['warnings'])
