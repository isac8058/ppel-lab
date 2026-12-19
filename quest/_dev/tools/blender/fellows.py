"""Lab coats and enchanted tools with rigid pivots for the game."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent))
from cast import (box,loft,disk,spike,start,end,export,cast,work,black,navy,gold,white,ice,leather,light,sin,cos,pi)
coat='f4f9ff'
for i,(hair,trim) in enumerate([
    ('382738','0bb0aa'),('512945','4660d5'),('182337','459a52'),('63352d','e56528'),
    ('271d31','d63c69'),('613c64','8552c3'),('433134','1275ae')]):
    name='fellow'+str(i)
    start(name)
    loft((0,0,0),[(.42,.402,.267),(.83,.303,.223),(1.16,.391,.244),(1.29,.246,.173)],coat,10)
    loft((0,0,0),[(.454,.41,.274),(.51,.401,.273)],trim,10)
    box(0,.655,.253,.099,.449,.043,navy,0,-.074)
    box(0,1.063,.22,.178,.37,.057,trim)
    loft((0,.836,0),[(-.046,.341,.259),(.046,.337,.256)],leather,10)
    box(0,.837,.267,.157,.123,.042,gold)
    box(0,.839,.29,.071,.069,.022,trim,.785)
    for s in (-1,1):
        box(.127*s,1.091,.23,.107,.354,.054,'bacfe3',-.46*s)
        box(.216*s,.689,.197,.152,.135,.072,coat)
    box(.231,1.04,.236,.127,.124,.042,navy)
    box(.232,1.071,.263,.083,.022,.019,ice)
    disk(0,1.233,-.042,.444,.129,.319,trim,10)
    box(0,1.219,.271,.136,.136,.055,gold,.785)
    box(0,1.22,.311,.075,.075,.037,ice,.785)
    box(0,.878,-.255,.175,.726,.053,trim)
    box(0,.855,-.288,.032,.627,.021,gold)
    box(0,.884,-.309,.125,.125,.032,ice,.785)
    for sign in [-1,1]:
        spike(.232*sign,1.216,-.181,.153,-.628,.089,trim,sign*.173,-.132)
        box(.198*sign,.544,.225,.033,.132,.039,gold,sign*.255)
        disk(.301*sign,1.193,.163,.064,.065,.056,gold,6)
    skin=['df9263','ffc99b','c97c51','f2ae7e','d68a55','eda16e','cd8053'][i]
    disk(0,1.563,0,.408,.379,.363,skin,12)
    disk(0,1.737,-.069,.444,.305,.392,hair,12)
    for s in (-1,1):
        box(.151*s,1.542,.346,.054,.116,.037,black)
        box(.152*s,1.575,.366,.021,.024,.02,white)
        box(.157*s,1.651,.338,.119,.029,.034,hair,.12*s)
        spike(.33*s,1.777,.119,.136,-.302,.153,hair,.038*s,.06)
    if i in (1,3,5):
        disk(0,1.55,-.204,.425,.409,.279,hair,10)
        if i==1:disk(.12,1.91,-.318,.227,.231,.262,hair)
        if i==3:loft((0,0,0),[(1.28,.444,.297,0,-.089),(1.61,.456,.301,0,-.159)],trim,10)
        if i==5:disk(-.32,1.891,-.191,.183,.211,.193,hair)
        box(.324,1.796,.24,.146,.144,.091,gold,.785)
        box(.324,1.798,.295,.077,.077,.053,trim,.785)
    else:
        for j in (-1,0,1):
            spike(j*.174,1.97+.007*j,.047,.162,.145+.052*((i+j)%3),.209,hair,-.095,.054)
            spike(j*.164,1.835+.005*j,.223,.154,-.178+.021*j,.12,hair,-.119,.137)
    end()
    for s,side in ((1,'L'),(-1,'R')):
        x=s*.421
        start(name+'Arm'+side,(x,1.161,0))
        loft((x,0,0),[(.736,.157,.161),(1.09,.156,.154),(1.185,.129,.133)],coat)
        disk(x,1.169,0,.191,.108,.185,gold,8)
        disk(x,1.214,0,.176,.096,.181,trim,8)
        loft((x,0,0),[(.755,.17,.176),(.841,.165,.17)],trim)
        disk(x,.69,.045,.136,.139,.152,leather)
        end()
        x=s*.162
        start(name+'Leg'+side,(x,.572,0))
        box(x,.387,0,.222,.437,.253,navy)
        box(x,.176,0,.252,.234,.28,leather)
        box(x,.097,.038,.271,.194,.413,'412037')
        box(x,.294,0,.266,.047,.297,gold)
        end()
    x=-.442
    start(name+'Tool',(x,.69,.13))
    if i==1:
        box(x,.721,.204,.099,.391,.212,navy)
        for j,c in enumerate([gold,trim,navy]):
            w=.54-j*.076
            box(x,.754,.314+j*.046,w,w,.085,c,.785)
        for s in [-1,1]:
            box(x+s*.064,.751,.456,.024,.302,.029,ice)
            box(x+s*.064,.746+s*.121,.478,.063,.061,.029,light,.785)
    else:
        box(x,.829,.161,.069,1.484,.073,navy)
        for y in (.221,1.336):box(x,y,.16,.115,.091,.121,gold)
        if i==0:
            loft((x,1.396,.162),[(0,.137,.14),(.462,.143,.14),(.56,.065,.066)],trim)
            for y in (1.48,1.781):disk(x,y,.16,.163,.051,.165,gold,7)
            spike(x,1.923,.162,.074,.23,.077,ice)
        if i==2:
            for s in (-1,1):box(x+.182*s,1.661,.162,.041,.447,.054,gold)
            for y in (1.457,1.885):disk(x,y,.162,.243,.083,.235,trim,8)
            disk(x,1.678,.162,.159,.236,.16,light,6)
            spike(x,1.928,.162,.085,.161,.085,gold)
        if i==3:
            for j in range(-1,2):
                box(x+.141*j,1.69,.164,.078,.627-abs(j)*.224,.097,trim,-j*.34)
                disk(x+.203*j,1.979-abs(j)*.125,.164,.079,.088,.083,light)
        if i==4:
            for j in range(5):
                a=j*2*pi/5
                disk(x+.171*sin(a),1.721+.171*cos(a),.147,.114,.178,.082,trim,7,-a)
            disk(x,1.723,.213,.109,.108,.103,light)
        if i==5:
            box(x,1.752,.153,.382,.382,.092,gold,.785)
            box(x,1.753,.205,.292,.292,.082,trim,.785)
            box(x,1.754,.249,.146,.146,.073,ice,.785)
        if i==6:
            disk(x,1.647,.162,.231,.247,.23,trim)
            for a in (0,pi/2):box(x,1.652,.389+.005*a,.074,.283,.041,white,a)
            disk(x,1.893,.166,.113,.102,.122,gold)
    end()
    export(name)
if '--check' in sys.argv:
    import review_shots
    for i,group in enumerate(cast):
        for o in group:o.location.x+=(i%4-1.5)*1.7;o.location.z+=2.6*(i//4)
    for mode in ('random','wire'):
        review_shots.run(objects=[o.name for group in cast for o in group],out=str(work/('fellows5_'+mode+'.png')),views=['front','three_quarter'],res=900,mode=mode)
