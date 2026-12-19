"""Additional rigid, vertex painted actors. Uses the same Y up pivots as cast.py."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent))
from cast import (box,loft,disk,spike,start,end,export,cast,work,black,navy,gold,white,ice,leather,red,light,sin,cos,pi)
teal='147576'
steel='465975'
mint='78ffcf'
hot='ff241c'
for name in ['helper','drone']:
    good=name=='helper'
    shell=white if good else steel
    trim=teal if good else red
    lens=ice if good else hot
    start(name)
    disk(0,.48,0,.405,.377,.364,shell)
    disk(0,.188,0,.291,.188,.252,navy)
    disk(0,.196,0,.305,.056,.279,trim)
    disk(0,.974,0,.499,.385,.449,shell,12)
    disk(0,.959,.301,.437,.253,.222,navy,12)
    box(0,1.355,0,.043,.289,.044,navy)
    disk(0,1.511,0,.093,.094,.095,lens)
    box(0,.491,.347,.174,.175,.091,trim,.785)
    for s in [-1,1]:
        box(.145*s,.968,.505,.073 if good else .195,.154 if good else .081,.048,lens,0 if good else s*.49)
        disk(.471*s,.988,0,.103,.176,.188,trim)
    end()
    for s,side in [(1,'L'),(-1,'R')]:
        start(name+'Arm'+side,(s*.405,.644,0))
        if good:
            disk(.437*s,.48,0,.121,.234,.111,teal)
            disk(.467*s,.364,.082,.141,.143,.165,white)
        else:
            box(.658*s,.649,0,.57,.14,.173,navy,.2*s)
            disk(.93*s,.768,0,.297,.12,.268,steel)
            box(.96*s,.912,0,.836,.036,.114,lens)
            spike(.89*s,.685,0,.155,-.517,.144,red,-.256*s,.31)
        end()
    export(name)
start('mushroom')
loft((0,0,0),[(0,.49,.395),(.32,.376,.294),(.85,.32,.33)],'cfbbac')
loft((0,.69,0),[(0,.866,.786),(.11,.906,.815),(.53,.583,.55),(.72,.205,.208)],'883871',11)
disk(0,.704,0,.857,.108,.792,'c0ec46')
for s in [-1,1]:
    box(.169*s,.43,.258,.181,.086,.048,'491955',s*.45)
    disk(.409*s,1.174,.332,.16,.116,.12,'e4f258',7)
    spike(.32*s,.169,0,.12,.37,.081,'5a2853',.392*s)
disk(0,.974,.698,.141,.129,.074,'fa9548')
end();export('mushroom')
start('wolf')
disk(0,.77,-.09,.403,.427,.838,steel)
disk(0,1.033,.434,.475,.439,.451,navy)
disk(0,1.21,.725,.387,.358,.395,steel)
box(0,1.092,1.063,.393,.209,.365,'b8d3df')
box(0,1.132,1.24,.23,.138,.088,black)
spike(0,.753,-.755,.231,.61,.21,steel,0,-.731)
for s in (-1,1):
    spike(.213*s,1.374,.649,.19,.482,.187,navy,.138*s,-.144)
    box(.173*s,1.262,1.047,.216,.073,.078,hot,.4*s)
    spike(.162*s,1.013,1.121,.049,-.137,.046,white)
    for j in range(3):box(.377*s,.864,.19-j*.221,.06,.245,.073,hot,0,-.48)
end()
for s,side in [(1,'L'),(-1,'R')]:
    for z,part in [(.461,'Arm'),(-.56,'Leg')]:
        x=.289*s
        start('wolf'+part+side,(x,.812,z))
        disk(x,.624,z,.168,.322,.192,steel)
        box(x,.302,z,.188,.428,.164,black)
        disk(x,.109,z+.081,.172,.109,.234,steel)
        box(x,.278,z,.199,.079,.179,hot)
        end()
export('wolf')
for i,name in enumerate(['golem','mist','wraith','tyrant']):
    core=['79eaff','ceff7c','ffc555','ff4361'][i]
    dark=['343267','284557','232749','290e34'][i]
    edge=['796dce','369b89','3566a1','8b254b'][i]
    start(name)
    for side in (-1,1):
        for j in range(3):
            if i==0:
                box(side*(.8+.116*j),2.675+.184*j,-.225+j*.052,.334,.8,.762,edge,-side*.53)
                box(side*(.8+.116*j),2.678+.184*j,.17+j*.052,.071,.628,.046,core,-side*.53)
            else:
                spike(side*.637,2.541+j*.15,-.36,.281,.73+j*.413,.233,edge,side*(1.633-j*.243),-.614)
                box(side*(.411+j*.155),2.966-j*.14,.581,.181,.181,.273,core,.785)
    if i==0:
        for j in range(3):
            box(0,1.426+j*.606,0,1.668+j*.43,.666,1.446+j*.061,[dark,edge,dark][j])
        box(0,3.674,0,1.522,1.515,1.396,edge)
        box(0,3.719,.692,1.4,.288,.092,dark)
        for j in [-1,0,1]:
            box(j*.397,3.72,.746,.247,.156,.074,core)
            spike(j*.522,4.267+j*.009,0,.281,.795-.21*abs(j),.26,core,.207*j)
    else:
        loft((0,0,0),[(.194,1.14,.75),(1.37,.53,.47),(2.861,1.16,.771),(3.227,.53,.53)],dark)
        disk(0,3.677,.053,.798,.884,.654,edge)
        disk(0,3.565,.424,.687,.651,.368,black)
        for j in range(10):
            a=j*pi/5
            spike(.592*cos(a),1.325+j*.005,.371*sin(a),.256,-1.313,.247,edge,.862*cos(a),.819*sin(a))
        for s in (-1,1):
            box(.258*s,3.712,.767,.366,.113,.122,core,s*.37)
            if i==1:
                for j in range(3):spike(.24*s,4.096+j*.007,.05+j*.111,.292,1.182-j*.245,.178,mint,(.31+j*.316)*s)
            if i==2:
                for j in range(3):box((.81+.232*j)*s,3.94,0,.137,1.726-j*.362,.211,core if j==0 else dark,-s*.25)
            if i==3:
                loft((.495*s,4.079,0),[(0,.375,.32),(.38,.279,.263,.67*s,0),(1.316,.027,.022,.911*s,-.239)],gold,7)
                for j in range(3):spike(.202*s,3.138+j*.007,.546-j*.097,.128,-.574,.132,edge,s*(.123+j*.245))
        if i==3:
            for j in range(-2,3):spike(j*.206,4.171+j*.007,.469,.143,1.37-abs(j)*.266,.109,core,j*.13)
    for j in range(2):
        w=.836-j*.302
        box(0,2.412,.807+j*.102,w,w,.23,gold if i==3 and not j else core if j else edge,.785)
    for s in [-1,1]:
        for j in range(3):box(s*(.23+j*.124),1.732+j*.12,.486+j*.008,.093,.478,.286,core,.53*s)
    end()
    for s,side in [(1,'L'),(-1,'R')]:
        x=s*1.395
        start(name+'Arm'+side,(x,2.957,0))
        if i==0:
            box(x,2.259,0,.914,1.818,1.072,dark)
            box(x,3.07,0,1.049,.795,1.165,edge)
            box(x,1.178,0,1.133,1.119,1.184,edge)
            for j in range(2):box(x,1.768+j*.375,0,.944,.11,1.1,core)
        else:
            disk(x,2.394,0,.531,.938,.58,dark)
            disk(x,2.99,0,.733,.548,.714,edge)
            disk(x,1.64,.18,.506,.474,.485,edge)
            for j in range(3):
                spike(x+s*.115,3.117+j*.006,.333-j*.313,.23,.497+j*.277,.21,core if j==1 else edge,s*(.791-j*.215))
                spike(x+.234*(j-1),1.432+j*.006,.39,.148,-.798,.125,core,0,.275)
        end()
        start(name+'Leg'+side,(s*.482,1.336,0))
        box(s*.482, .738,.009,.68,1.45,.65,dark)
        box(s*.482,.241,.131,.808,.482,.913,edge)
        end()
    export(name)
if '--check' in sys.argv:
    import review_shots
    for i,group in enumerate(cast):
        for o in group:
            o.location.x+=[-3.7,-1.6,.6,2.8,-7,-2.6,2.6,7][i]
            if i<4:o.location.z+=6
    for mode in ['random','wire']:
        review_shots.run(objects=[o.name for group in cast for o in group],out=str(work/('boss5_'+mode+'.png')),views=['front','three_quarter'],res=860,mode=mode)
