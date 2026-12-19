"""Vertex painted rigid parts drawn in game coordinates. Y up, Z forward."""
import bpy,bmesh,sys,json
from math import sin,cos,pi,sqrt
from mathutils import Vector,Euler
from pathlib import Path
base=Path(__file__).resolve().parents[2]
work=base/'.work'
work.mkdir(exist_ok=True)
for o in list(bpy.context.scene.objects):bpy.data.objects.remove(o,do_unlink=True)
mat=bpy.data.materials.new('Pigments')
bs=next(n for n in mat.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
bs.inputs['Base Color'].default_value=(1,1,1,1)
bs.inputs['Roughness'].default_value=.87
def xyz(v):return Vector((v[0],-v[2],v[1]))
def start(name,pivot=(0,0,0)):
    global verts,faces,colors,id_,origin
    verts=[];faces=[];colors=[];id_=name;origin=xyz(pivot)
def loft(p,rows,c,n=8,r=(0,0,0)):
    i=len(verts);rot=Euler(r).to_matrix()
    for y,w,d,*off in rows:
        dx,dz=off or (0,0)
        for j in range(n):
            a=2*pi*(j+.5)/n
            v=Vector(p)+rot@Vector((dx+w*cos(a),y,dz+d*sin(a)))
            verts.append(xyz(v)-origin)
    def face(indices):
        faces.append(indices);colors.append(c)
    face([i+j for j in range(n)])
    for k in range(len(rows)-1):
        for j in range(n):
            u=i+k*n+j;v=i+k*n+(j+1)%n
            face([u,u+n,v+n,v])
    face([i+(len(rows)-1)*n+j for j in reversed(range(n))])
def box(x,y,z,w,h,d,c,a=0,b=0):
    loft((x,y,z),[(-h/2,w/sqrt(2),d/sqrt(2)),(h/2,w/sqrt(2),d/sqrt(2))],c,4,(b,0,a))
def disk(x,y,z,w,h,d,c,n=9,a=0):
    loft((x,y,z),[(-h,w*.44,d*.44),(-h*.52,w*.87,d*.87),(h*.19,w,d),(h*.72,w*.75,d*.75),(h,w*.34,d*.34)],c,n,(0,0,a))
def spike(x,y,z,w,h,d,c,dx=0,dz=0,n=6):
    loft((x,y,z),[(0,w,d),(h,w*.06,d*.06,dx,dz)],c,n)
def end():
    mesh=bpy.data.meshes.new(id_)
    mesh.from_pydata(verts,[],faces)
    attr=mesh.color_attributes.new(name='COLOR_0',type='BYTE_COLOR',domain='CORNER')
    for f,c in zip(mesh.polygons,colors):
        for i in f.loop_indices:attr.data[i].color_srgb=[int(c[j:j+2],16)/255 for j in (0,2,4)]+[1]
    bm=bmesh.new();bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    bmesh.ops.triangulate(bm,faces=list(bm.faces))
    bm.to_mesh(mesh);bm.free();mesh.update()
    o=bpy.data.objects.new(id_,mesh)
    bpy.context.collection.objects.link(o)
    o.location=origin;o.data.materials.append(mat)
    objs.append(o)
def export(name):
    bpy.context.view_layer.update()
    for o in bpy.context.scene.objects:o.select_set(o in objs)
    out=base/'assets/models'/(name+'.glb')
    assert bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',use_selection=True,
        export_vertex_color='ACTIVE',export_all_vertex_colors=True,export_animations=False,
        export_yup=True,export_texcoords=False)=={'FINISHED'}
    print(name,out.stat().st_size,[(o.name,len(o.data.polygons)) for o in objs])
    if '--check' in sys.argv:
        sys.path.insert(0,r'C:\Users\USER\.agents\skills\blender-asset-qa\scripts')
        import qa_check
        a=qa_check.run(objects=[o.name for o in objs],uv=False)
        (work/(name+'.json')).write_text(json.dumps(a,indent=2))
        print(a['pass'],a['errors'],a['warnings'])
    cast.append(objs.copy());objs.clear()
cast=[];objs=[]
gold='ffc552';light='ffeb92';black='23192b';navy='20334e';leather='68322b';ice='4bedff'
skin='ffbb83';red='ce2535';white='fff0c7'
if __name__=='__main__':
    for who in ('hero','sage','smith'):
        hero=who=='hero';sage=who=='sage';smith=who=='smith'
        cloth=navy if hero else '31669e' if sage else '954225'
        hair='202039' if hero else 'cbdbe6' if sage else '5a241b'
        start(who)
        loft((0,0,0),[(.48,.34,.24),(.81,.29,.21),(1.15,.4,.26),(1.29,.24,.18)],cloth,10)
        if sage:
            loft((0,0,0),[(.1,.5,.34),(1.11,.31,.23)],'304480',12)
            loft((0,0,0),[(.14,.509,.349),(.2,.5,.342)],gold,12)
            box(0,.68,.291,.18,1.06,.048,'1eb2ac',0,-.12)
        if smith:box(0,.82,.225,.55,.86,.096,leather)
        loft((0,.81,0),[(-.067,.358,.27),(.067,.353,.27)],leather,10)
        box(0,.81,.277,.2,.156,.046,gold)
        box(0,.81,.307,.105,.08,.025,black)
        disk(0,1.552,0,.407,.37,.365,skin,12)
        disk(0,1.705,-.077,.44,.339,.387,hair,12)
        for s in (-1,1):
            disk(s*.402,1.495,0,.066,.093,.062,skin)
            box(s*.147,1.536,.348,.048,.113,.036,black)
            box(s*.146,1.569,.371,.02,.022,.016,white)
            box(s*.158,1.645,.333,.134,.033,.036,hair,s*.16)
            if sage:
                for j in range(10):
                    t=j*pi/5
                    box(s*.146+.124*cos(t),1.53+.124*sin(t),.385+.003*(j%2),.023,.084,.026,'422539',t)
                box(s*.327,1.53,.205,.029,.023,.372,black)
            spike(s*.32,1.786,.164,.14,-.315,.154,hair,s*.057,.04)
        if sage:
            box(0,1.54,.396,.074,.02,.021,black)
            disk(0,1.304,.161,.348,.148,.189,white)
            spike(0,1.331,.28,.22,-.32,.113,white,0,.125)
            loft((0,1.862,0),[(0,.646,.64),(.057,.67,.657),(.11,.399,.395),(.44,.249,.246,-.076,0),(.78,.024,.02,-.265,0)],navy,12)
            loft((0,1.938,0),[(0,.448,.441),(.102,.381,.38,-.022,0)],gold,12)
            box(0,2.005,.424,.13,.13,.057,ice,.785)
        if smith:
            disk(0,1.31,.143,.381,.217,.247,hair)
            disk(0,1.397,.349,.282,.084,.081,'90331f')
            loft((0,1.727,0),[(0,.461,.385),(.124,.452,.38)],red,12)
        if hero:
            for j in range(10):
                t=j*pi/5
                spike(.311*sin(t),1.83+.003*j,.279*cos(t)-.044,.18,-.345-.07*cos(j),.174,'2b2940',-.132,.157*cos(t))
            loft((0,1.756,0),[(0,.468,.452),(.055,.464,.446)],gold,12)
            spike(-.287,1.79,-.266,.115,.47,.086,'ff9634',-.253,-.119)
            spike(-.323,1.808,-.232,.092,.314,.082,red,-.315,-.133)
            loft((0,0,0),[(.345,.568,.1,.035,-.451),(.59,.5,.112,0,-.378),(1.259,.357,.139,0,-.189)],red,10)
            loft((0,0,0),[(.397,.58,.143,.027,-.435),(.45,.565,.143,.023,-.42)],gold,10)
            box(0,.883,-.421,.286,.286,.043,gold,.785,.292)
            box(0,.885,-.447,.17,.17,.028,red,.785,.292)
            box(0,.874,-.469,.064,.258,.024,light,0,.29)
            disk(0,1.262,0,.447,.143,.363,'ef3631',12)
            box(0,1.251,.354,.168,.168,.039,gold,.785)
        end()
        for s,part in ((1,'L'),(-1,'R')):
            x=s*(.443 if smith else .397)
            start(who+'Arm'+part,(x,1.166,0))
            disk(x,1.102,0,.187,.223,.19,skin if smith else '376894' if hero else cloth)
            loft((x,.657,0),[(.032,.164,.157),(.419,.122,.127)],cloth)
            disk(x,.702,.037,.144,.16,.156,leather if hero else skin)
            loft((x,.795,0),[(0,.178,.17),(.072,.169,.165)],gold)
            if hero:
                disk(x,1.189,0,.205,.132,.205,gold)
                disk(x,1.243,0,.173,.107,.178,'548fa4')
            end()
            x=.163*s
            start(who+'Leg'+part,(x,.615,0))
            box(x,.411,0,.238,.47,.255,black)
            box(x,.195,0,.253,.263,.28,leather)
            box(x,.098,.041,.274,.196,.405,'472532')
            box(x,.316,0,.268,.046,.296,gold if hero else leather)
            end()
        if not hero:
            start(who+'Tool',(-.42,.711,.116))
            if sage:
                box(-.42,1.094,.15,.06,2.162,.065,leather)
                disk(-.42,2.126,.15,.109,.147,.103,gold)
                spike(-.42,2.148,.15,.114,.262,.103,ice)
            else:
                box(-.435,.86,.145,.077,.825,.078,leather,0,.426)
                box(-.435,1.217,.316,.25,.24,.55,'384052',0,.426)
            end()
        export(who)
    for i,col in enumerate(('aa6031','ed762b','e0faff','152343')):
        start('sword'+str(i))
        box(0,.018,0,.078,.492,.079,leather)
        disk(0,-.212,0,.083,.081,.081,gold)
        box(0,.248,0,.44+i*.048,.08,.128,gold)
        box(0,.256,.057,.117,.118,.06,ice,.785)
        w=.115+i*.017
        loft((0,.272,0),[(0,w,.053),(.77+i*.104,w*1.19,.055),(1+i*.117,.013,.009)],col,6)
        if i>0:
            for s in (-1,1):spike(s*.186,.235,0,.068,.12+i*.035,.061,gold,.116*s)
        if i>1:
            for s in (-1,1):box(0,.767,s*.057,.042,.934,.018,ice)
        end()
        export('sword'+str(i))
    start('slime')
    loft((0,0,0),[(0,.471,.47),(.183,.688,.595),(.512,.66,.584),(.802,.49,.47),(.947,.22,.25)],'d34920',11)
    for s in (-1,1):
        box(s*.212,.506,.541,.199,.098,.068,black,s*.34)
        box(s*.189,.504,.583,.066,.056,.027,light)
        spike(.224*s,.815,-.05,.126,.293,.119,'743230',s*.161)
    disk(-.142,.798,.403,.103,.043,.054,'ffab40')
    end();export('slime')
    start('bat')
    disk(0,.416,0,.38,.416,.291,'463265')
    for s in (-1,1):
        spike(s*.226,.665,0,.146,.407,.127,'652e59',s*.12)
        box(s*.148,.491,.264,.158,.072,.042,'ff6530',s*.4)
        spike(s*.082,.374,.264,.041,-.136,.044,white)
    end()
    for s,part in ((1,'L'),(-1,'R')):
        start('batArm'+part,(s*.248,.544,0))
        loft((s*.275,.444,0),[(-.11,.129,.042),(.044,.51,.076,s*.407,0),(.41,.338,.062,s*.531,0),(.657,.014,.019,s*.63,0)],'523572',6)
        for j in range(3):spike(s*(.46+j*.252),.61+j*.012,.02,.231,-.383+j*.045,.076,'b73d6b',s*.173)
        end()
    export('bat')
    start('king')
    loft((0,0,0),[(.261,1.02,.754),(1.6,.67,.601),(2.986,1.269,.832),(3.297,.65,.6)],'302340',9)
    for j in range(9):
        a=j*2*pi/9
        spike(.707*cos(a),1.57+j*.004,.517*sin(a),.282,-1.532,.26,'57274a',.484*cos(a),.441*sin(a))
    disk(0,3.601,0,.76,.835,.598,'421d37')
    for s in (-1,1):
        box(.315*s,3.707,.518,.426,.119,.125,'ff6d1f',s*.335)
        spike(.416*s,3.22,.435,.193,-.578,.147,'b95731',-.216*s)
        loft((s*.538,3.953,0),[(0,.285,.295),(.462,.235,.196,.49*s,0),(1.205,.019,.024,.665*s,-.194)],'cd6233',7)
        spike(.229*s,4.094,.316,.15,.68,.12,'f59232',.09*s)
        for j in range(3):box(.428*s,2.72-.314*j,.661,.88,.133,.175,'a04232',.38*s)
    disk(0,2.36,.758,.34,.446,.153,'fa4825',6)
    box(0,2.373,.914,.252,.252,.064,'ffde53',.78)
    end()
    for s,part in ((1,'L'),(-1,'R')):
        x=1.314*s
        start('kingArm'+part,(x,2.939,0))
        disk(x,2.111,0,.531,1.154,.579,'502a4a')
        disk(x,2.893,0,.746,.573,.75,'9c3a36')
        for j in range(3):
            spike(x+s*(.451-.19*j),2.968,.392-j*.346,.252,.79+j*.145,.207,'ef7333',.416*s)
            spike(x+(.274-.274*j),1.347,.323,.167,-.936,.176,'c96d38',0,.312)
        disk(x,1.556,0,.61,.416,.619,'8f3c3b')
        end()
        start('kingLeg'+part,(s*.481,1.449,0))
        box(s*.481,.758,0,.637,1.49,.65,black)
        box(s*.481,.234,.123,.795,.468,.944,'733142')
        end()
    export('king')
    if '--check' in sys.argv:
        import review_shots
        for i,group in enumerate(cast):
            for o in group:
                o.location.x+=[-5.5,-3.8,-2.3,-1.4,-.8,-.2,.4,1.4,1.9,5.75][i]
                if i==8:o.location.z+=1.45
        for mode in ['random','wire']:
            review_shots.run(objects=[o.name for g in cast for o in g],out=str(work/(mode+'.png')),views=['front','three_quarter'],res=600,mode=mode)
