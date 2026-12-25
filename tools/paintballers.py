"""Blender 5.2 • paintball kit: skinned suit for the family, goggles, marker and first-person arms.
  blender -b --factory-startup --python tools/paintballers.py
"""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from boxers import *
from props_kit import chunk,rounded

g=Build('Kid',hip=.735,spine=.835,chest=.965,neck=1.215,head=1.285,shoulder=(.192,1.142),upper=.238,fore=.214,
        thigh=(.095,.715),knee=.4,ankle=.09,wide=.9,deep=.93,arm=.88,leg=.9,cut=0,neckw=.92)
rig=armature(g)
def z(t):return g.hip+(g.neck-g.hip)*t
def paint_only(obj,name):
    obj.name=name;obj.data.name=name;return obj
def join(objs,name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:o.select_set(True)
    bpy.context.view_layer.objects.active=objs[0]
    bpy.ops.object.join();return paint_only(bpy.context.view_layer.objects.active,name)

m=Surface(None,'x');trunk(m,g);arms(m,g);legs(m,g)
whole=place(fuse(m,.0115,3,5200),rig,'KidWhole','ffffff')

# Jersey with long loose sleeves, tinted by the team.
m=Surface(None,'x');trunk(m,g,.015,False,True,-.04);arms(m,g,.017)
def jersey(p,n):
    c=.9+.05*sin(p.z*70+p.x*30)+.04*sin(p.x*90)
    if abs(p.x)>.3:
        # Light bands on the sleeves.
        t=(V((abs(p.x),0,p.z))-V((g.shoulder[0],0,g.shoulder[1]))).length
        if .15<t<.185 or .2<t<.215:return 'ffffff'
    return tone('ffffff',.84*c)
top=place(fuse(m,.0115,4,3500),rig,'KidJersey',jersey,'fabric')
# Padded vest: a sleeveless shell with quilted seams.
m=Surface(None,'x')
m.loft([(z(.1),.176,.142,0),(z(.16),.186,.15,0),(z(.38),.19,.152,.002),(z(.6),.206,.16,.002),(z(.78),.206,.156,0),(z(.88),.178,.14,-.004),(z(.93),.14,.118,-.006)],'ffffff',28,4)
for s in sides:m.sweep('ffffff',[(s*.115,.105,z(.8),.055,.03),(s*.118,.06,z(1.0),.056,.03),(s*.118,-.03,z(1.06),.056,.03),(s*.115,-.11,z(.92),.056,.03),(s*.115,-.13,z(.76),.056,.03)],n=12)
def shell(p,n):
    seam=min(abs(((p.z-z(.1))/.062)%1-.5),.5)
    f=.56-(.1 if seam>.42 and abs(n.z)<.7 and p.y>0 else 0)+.03*sin(p.x*60)
    if p.z<z(.15) or p.z>z(1.03):f=.38
    return tone('ffffff',f)
vest_=place(fuse(m,.0115,4,2300),rig,'KidShell',shell,'fabric')
# Trousers, pads, gloves, boots and a belt with paint pods keep their own colours.
m=Surface(None,'x')
m.loft([(g.hip-.12,.12,.1,0),(g.hip-.04,.17,.14,-.004),(g.hip+.05,.17,.142,0),(g.hip+.09,.165,.138,.002)],'ffffff',26,3)
legs(m,g,.022,False)
def trousers(p,n):return tone('3b465f',.95+.09*sin(p.z*55+p.x*40))
pants=place(fuse(m,.0115,4,2800),rig,'KidTrousers',trousers,'fabric')
m=Surface(rig,'KidDetails','satin')
m.sweep('242a38',[(0,-.012,g.neck-.035,.082),(0,-.006,g.neck+.02,.078),(0,.002,g.head+.02,.076),(0,.004,g.head+.045,.07)],n=16,steps=1)
m.loft([(g.hip+.055,.183,.156,0),(g.hip+.062,.187,.16,0),(g.hip+.098,.187,.16,0),(g.hip+.105,.182,.155,0)],'242a38',28,1)
chunk(m,'ffcf3f',(0,.166,g.hip+.08),(.07,.025,.05),.01)
for x,y in ((-.14,-.13),(-.05,-.168),(.05,-.168),(.14,-.13)):
    m.sweep('f3f6fb',[(x,y,g.hip-.03,.027),(x,y,g.hip+.1,.027)],n=9,steps=1);m.sweep('ff6b5e',[(x,y,g.hip+.1,.03),(x,y,g.hip+.125,.028)],n=9,steps=1)
for t,s in [('L',-1),('R',1)]:
    k=g.j['Shin'+t]
    m.oval('eef2f8',(k.x,.068,k.z),(.062,.034,.078),12,7);m.oval('ffcf3f',(k.x,.096,k.z+.004),(.026,.012,.034),8,5)
    for dz in (-.055,.055):m.ring('242a38',(k.x,.012,k.z+dz),(.077,.077),.009,12)
    x=g.j['Foot'+t].x
    m.sweep('f3f6fb',[(x,-.062,.058,.042),(x,-.02,.066,.052),(x,.07,.05,.053,.043),(x,.15,.041,.049,.034),(x,.19,.036,.03,.022)],n=14,steps=2)
    m.sweep('ff6b5e',[(x,-.07,.014,.044,.014),(x,.06,.014,.056,.014),(x,.18,.014,.038,.014)],n=10,steps=2)
    m.loft([(.06,.052,.056,-.018,x),(.13,.054,.056,-.016,x),(.145,.05,.052,-.016,x)],'dfe5ef',14,1)
    for q in range(3):chunk(m,'3b465f',(x,.05+.03*q,.098-.008*q),(.055,.012,.012),.004)
    e=g.j['Forearm'+t]
    m.oval('eef2f8',(e.x+s*.012,-.045,e.z),(.05,.03,.058),10,6)
    # Closed glove. In the rest pose the arm points down along the bone.
    w=g.j['Hand'+t];d=(g.j['Tip'+t]-w).normalized();side=V((d.z,0,-d.x))*s
    m.sweep('242a38',[(*(w-d*.055),.046),(*(w-d*.01),.044),(*(w+d*.03),.05,.044),(*(w+d*.072),.05,.04),(*(w+d*.092),.03,.024)],n=12,steps=2,axis=(0,1,0))
    m.sweep('eef2f8',[(*(w-d*.06),.049),(*(w-d*.04),.05)],n=12,steps=1,axis=(0,1,0))
    for q in range(4):
        o=V((0,.036-.024*q,0));m.oval('3b465f',tuple(w+d*.075+o+side*.026),(.018,.0135,.021),6,4)
    m.oval('242a38',tuple(w+d*.035+V((0,.05,0))-side*.012),(.02,.024,.03),10,7)
details=m.finish_mesh()
bind(rig,whole,[top,vest_,pants,details])
bpy.data.objects.remove(whole)
join([top,vest_],'KidCloth');join([pants,details],'KidGear')

# Goggles sit in head space: +Y is the face, zero is the centre of the head.
face=joint(None,'Goggles',(2,0,0))
rx,ry=.222,.214
def shellpoint(a,h,e=0):return (sin(a)*(rx+e),cos(a)*(ry+e),h)
m=Surface(face,'GogglesFrame','satin')
def outline(u):
    a=TAU*u;q=.92*cos(a)*(abs(cos(a))**-.32 if abs(cos(a))>1e-6 else 1);h=.074*sin(a)*(abs(sin(a))**-.35 if abs(sin(a))>1e-6 else 1)
    dip=.02*exp(-(q/.16)**2)*(1 if h<0 else 0)
    return q,h+dip+.012
def rim(j,k):
    q,h=outline(j/56);b_=TAU*k/8
    c=1+.017*cos(b_)/.12
    return shellpoint(q*(1+.03*cos(b_)),.012+(h-.012)*(1+.17*cos(b_)),.012+.017*sin(b_))
m.grid(57,8,rim,lambda j,k:'f6f8fc' if k in (1,2,3) else '2a3142')
def strap(j,k):
    a=.9+(TAU-1.8)*j/40;h=[-.024,-.024,.024,.024][k];e=[.006,.022,.022,.006][k]
    return shellpoint(a,.012+h+.012*sin(pi*j/40),e+.012*sin(pi*j/40))
m.grid(41,4,strap,lambda j,k:'2a3142' if k in (0,3) else 'ffffff')
m.finish_mesh()
m=Surface(face,'GogglesLens','glass')
def lens(j,k):
    q,h=outline(k/40);t=j/6
    return shellpoint(q*t,.012+(h-.012)*t,.018)
m.grid(7,40,lens,'9fdcff',flip=True);m.finish_mesh()

# The marker is a bright toy. Its origin is the right hand, the barrel points along +Y.
gun=joint(None,'Marker',(3,0,0))
def marker(gun,name):
    m=Surface(gun,name+'Tint','enamel')
    rounded(m,'ffffff',(0,.075,.052),(.056,.27,.066),.02,4)
    m.sweep('ffffff',[(0,.2,.056,.021),(0,.27,.056,.024),(0,.3,.056,.02)],n=14,steps=1)
    m.oval('ffffff',(0,.075,.158),(.062,.092,.056),18,10)
    m.finish_mesh()
    m=Surface(gun,name+'Body','satin')
    m.sweep('2a3142',[(0,.028,.03,.021,.026),(0,.008,-.03,.021,.026),(0,-.004,-.075,.024,.029)],n=12,axis=(1,0,0))
    m.sweep('2a3142',[(0,.215,.03,.02),(0,.212,-.05,.021)],n=12,steps=1)
    m.sweep('f3f6fb',[(0,.3,.056,.0165),(0,.49,.056,.0165)],n=14,steps=1)
    for y in (.35,.4,.45):m.sweep('2a3142',[(0,y,.056,.0185),(0,y+.018,.056,.0185)],n=14,steps=1)
    m.sweep('ffcf3f',[(0,.485,.056,.024),(0,.53,.056,.024)],n=14,steps=1);m.sweep('1b2130',[(0,.531,.056),(0,.532,.056)],.014,n=12,steps=1)
    m.sweep('2a3142',[(0,.075,.085),(0,.075,.115)],.026,n=12,steps=1)
    m.oval('2a3142',(0,.075,.206),(.04,.055,.016),14,7)
    for q,(x,y) in enumerate(((-.03,.1),(.03,.05),(.02,.12),(-.035,.05))):m.oval(['ffcf3f','ff6b5e','49c46a','3f8bff'][q],(x*1.62,y,.162+.012*(q%2)),(.018,.018,.018),8,6)
    # Air tank, trigger guard and soft butt.
    m.sweep('eef2f8',[(0,-.05,.03,.02),(0,-.075,.028,.036),(0,-.2,.02,.036),(0,-.225,.019,.02)],n=16,steps=2);m.sweep('ff6b5e',[(0,-.13,.0245,.0372),(0,-.16,.0225,.0372)],n=16,steps=1)
    m.sweep('2a3142',[(0,.04,.012,.006),(0,.058,-.022,.006),(0,.1,-.024,.006),(0,.12,.016,.006)],n=6,steps=3);m.sweep('ffcf3f',[(0,.07,.014,.006),(0,.064,-.012,.005)],n=6,steps=1)
    m.finish_mesh()
marker(gun,'Marker')

# Sleeves and gloves as the player sees them.
own=joint(None,'FirstArms',(4,0,0))
m=Surface(own,'FirstCloth','fabric')
shade=lambda j,k:tone('ffffff',.8+.07*sin(j*1.7+k))
m.sweep(shade,[(.2,-.42,-.3,.075),(.1,-.2,-.16,.062),(.03,-.07,-.075,.05)],n=18,steps=6)
m.sweep(shade,[(-.34,-.3,-.34,.075),(-.2,-.02,-.2,.062),(-.075,.14,-.09,.05)],n=18,steps=6)
for path in ([(.045,-.1,-.092,.0545),(.036,-.082,-.082,.0535)],[(-.105,.098,-.118,.0545),(-.09,.118,-.105,.0535)]):m.sweep('ffffff',path,n=18,steps=1)
m.finish_mesh()
m=Surface(own,'FirstGear','satin')
def glove_(at,back,s):
    x,y,h=at
    m.sweep('242a38',[(*back,.044),(x+s*.012,y-.02,h-.03,.044),(x+s*.01,y+.0,h+.0,.04,.034),(x+s*.008,y+.01,h+.028,.03,.026)],n=16,steps=3)
    m.sweep('eef2f8',[(*back,.05),(back[0]*.8+x*.2,back[1]*.8+y*.2,back[2]*.8+h*.2,.049)],n=16,steps=1)
    for q in range(4):
        zz=h+.02-.022*q
        m.sweep(['2e3648','343d52'][q%2],[(x+s*.034,y-.004,zz,.0135),(x+s*.026,y+.036,zz,.0135),(x-s*.008,y+.046,zz,.013),(x-s*.03,y+.026,zz,.011)],n=9,steps=3)
        m.oval('ffcf3f' if q==0 else '3b465f',(x+s*.036,y+.02,zz),(.008,.014,.009),8,5)
    m.sweep('242a38',[(x-s*.012,y-.03,h+.012,.017),(x-s*.034,y-.004,h+.03,.016),(x-s*.032,y+.03,h+.036,.013)],n=9,steps=3)
glove_((0,.0,-.03),(.03,-.07,-.075),1);glove_((0,.212,-.022),(-.075,.14,-.09),-1)
m.finish_mesh()

bpy.context.view_layer.update()
shade_contacts()
print('TRIS kit',{o.name:sum(len(f.vertices)-2 for f in o.data.polygons) for o in bpy.context.scene.objects if o.type=='MESH'})
(out/'paintball').mkdir(exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=str(out/'paintball/kit.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(out/'paintball/kit.glb'),export_vertex_color='ACTIVE',export_skins=True,export_animations=False,export_morph=False,export_def_bones=False)
