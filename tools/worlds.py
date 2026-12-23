"""Four modular roadside dioramas. Front is Blender -Y, road runs along X."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from forms import *

white='fff6d9'
gold='ffb632'
pink='fa5288'
blue='227492'
dark='493565'
light='ffde71'

def box(c,x,y,z,w,d,h,angle=0):
    shape(p,c,(x,y,z),(w,d,h),'box',(0,angle,0))
def ball(c,x,y,z,w,d,h):
    shape(p,c,(x,y,z),(w,d,h))
def tower(c,x,y,z,r,h,top=1):
    b.ops.mesh.primitive_cone_add(vertices=20,radius1=r,radius2=r*top,depth=h)
    ob=b.context.object
    ob.parent=p
    ob.location=(x,y,z+h*.5)
    ob.data.materials.append(mat(c))
def window(x,y,z,c=light):
    box(white,x,y,z,.33,.09,.49)
    box(c,x,y-.075,z,.263,.056,.404)
    box(white,x,y-.135,z,.023,.019,.409)
    box(white,x,y-.135,z,.263,.019,.024)
def finial(x,y,z):
    tower(gold,x,y,z,.043,.56)
    ball(gold,x,y,z+.6,.105,.105,.14)
def arch(x,y,z,r,c):
    ribbon(p,c,[(x+r*cos(j*pi/12),y,z+r*sin(j*pi/12)) for j in range(13)],.075)

for n,key in enumerate(['candy','dubai','istanbul','hogwarts']):
    p=joint(None,key,(n*9,0,0))
    if key=='candy':
        box('b96137',0,0,1.36,1.88,1.41,1.4)
        box('f99c4d',0,0,2.62,2.07,1.55,.23)
        for s in [-1,1]:
            box('e52c70',s*.99,0,3.36,1.41,1.66,.2,s*.64)
            for j in range(8):
                ball(white,s*(.25*j+.10),-1.66,4.18-.185*j,.21,.21,.2)
                ball(white,s*1.99,-1.43+j*.41,2.64,.21,.22,.25+.09*sin(j))
            window(s*1.18,-1.414,1.619,blue)
            box(pink,s*1.18,-1.55,1.076,.443,.19,.083)
            for k in range(11):
                tower(white if k%2 else pink,s*1.805,-1.374,.23*k,.17,.235)
        ball(white,0,-1.504,2.982,.466,.148,.463)
        ball('42c8d4',0,-1.598,2.982,.335,.113,.347)
        box('763154',0,-1.422,.786,.507,.146,.797)
        arch(0,-1.524,1.52,.484,white)
        ball(gold,.29,-1.593,.76,.075,.075,.075)
        for k in range(9):
            ball([pink,'51d8bd',gold][k%3],.0,-1.48+k*.37,4.206,.192,.191,.208)
        for s in [-1,1]:
            tower(white,2.58*s,0,0,.076,2.15)
            ball(pink,2.58*s,0,2.43,.64,.176,.64)
            ribbon(p,white,[(2.58*s+.019*j*cos(.55*j),-.18,2.43+.019*j*sin(.55*j)) for j in range(30)],.047)
    elif key=='dubai':
        box('efbf82',0,0,1.42,2.34,1.537,1.441)
        box(white,0,0,2.849,2.47,1.65,.141)
        box('e8ac6c',0,.24,3.89,1.53,1.285,1.04)
        box(white,0,.24,4.91,1.626,1.36,.106)
        ball('23aeb2',0,.24,5.04,1.147,1.147,1.081)
        finial(0,.24,6.075)
        for k in range(-2,3):
            x=k*.86
            box(blue,x,-1.56,.913,.35,.043,.936)
            ball(blue,x,-1.56,1.841,.35,.043,.37)
            arch(x,-1.613,1.851,.37,white)
            box(white,x+.42,-1.6,.911,.064,.073,.936)
        for k in [-1,0,1]:
            window(k*.881,-1.057,3.917,blue)
        for s in [-1,1]:
            tower('f1ce94',s*2.067,-1.4,0,.267,3.45)
            tower(white,s*2.067,-1.4,3.35,.355,.14)
            ball(gold,s*2.067,-1.4,3.51,.29,.29,.366)
    elif key=='istanbul':
        box('fff2cc',0,0,2.54,1.919,1.477,2.55)
        for s in [-1,1]:
            box('bd5234',s*1.035,0,5.491,1.217,1.675,.127,s*.424)
            box('5084aa',s*1.794,-1.474,2.463,.082,.076,2.468)
        for f in range(3):
            z=f*1.57+.867
            box('448598',0,-1.51,z+.768,1.974,.103,.066)
            for k in [-1,0,1]:
                window(k*1.123,-1.536,z,'426f95')
            if f:
                box('f4b877',0,-1.836,z-.552,1.685,.427,.079)
                box('39405c',0,-2.19,z+.028,1.708,.045,.046)
                for k in range(-7,8):
                    box('39405c',k*.23,-2.19,z-.25,.026,.025,.271)
                for k in [-1,1]:
                    box('a55134',k*1.18,-2.19,z,.32,.14,.13)
                    for j in range(4):
                        ball(pink,k*1.18-.22+j*.15,-2.185,z+.147,.127,.14,.135)
        for k in range(-6,7):
            box(white if k%2 else 'd93232',k*.26,-1.959,1.479,.131,.412,.085)
    else:
        shape(p,'453864',(0,0,-.65),(2.254,2.254,1.411),'cone')
        tower('317890',0,0,.70,2.283,.141)
        for x,y,h,r in [(0,.31,5.41,.941),(-1.22,-.22,3.07,.586),(1.294,-.25,3.933,.542)]:
            tower('79709c',x,y,.79,r,h)
            for z in [1.074,h*.7,h+.549]:
                tower('cfb5a2',x,y,z,r*1.08,.119)
            tower('41347c',x,y,h+.79,r*1.31,r*2.847,.019)
            finial(x,y,h+.791+r*2.847)
            for k in range(7):
                angle=2*pi*k/7
                for level in [h-.17,h-1.33]:
                    ball(light,x+r*cos(angle),y+r*sin(angle),level+.74,.083,.083,.32)
        for k in range(9):
            a=k*pi/4.5
            ball('cec7ff',2.016*cos(a),2.016*sin(a),.452,.62,.521,.444)

# Landmarks share a common ground plane and a local origin for instancing.
def site(key,slot):
    global p
    p=joint(None,key,((slot%4)*12,10+(slot//4)*12,0))

def ring(c,x,y,z,r,thickness,tilt=0):
    ribbon(p,c,[(x+r*cos(k*pi/18),y+r*sin(k*pi/18)*sin(tilt),z+r*sin(k*pi/18)*cos(tilt)) for k in range(37)],thickness)

def sail(c,points):
    mesh=b.data.meshes.new('Sail')
    mesh.from_pydata(points,[],[(0,1,2)])
    o=b.data.objects.new('Canvas',mesh)
    b.context.scene.collection.objects.link(o)
    o.parent=p
    mesh.materials.append(mat(c))
    o.modifiers.new('Thickness','SOLIDIFY').thickness=.04

site('yacht',0)
ball('204775',0,0,.16,2.6,.863,.452)
box(white,0,0,.432,2.07,.74,.125)
tower('975630',-.14,0,.43,.053,4)
sail(white,[(-.22,0,4.38),(-.22,0,.79),(-2,0,.79)])
sail('f25841',[(0,0,3.97),(0,0,.83),(2,0,.83)])
sail(gold,[(-.14,0,4.404),(-.14,0,4.9),(-1.04,0,4.62)])
for k in range(6):ball(white,-2.5+k*.909,0,.033,.41,1.01,.08)

site('ferry',1)
ball('1d3050',0,0,.224,3.46,1.18,.603)
box(white,0,0,.74,2.963,1.039,.229)
for j in range(2):
    z=1.27+j*.737
    box('f3e3c1',0,0,z,2.24-.25*j,.841,.305)
    box('ca422a',0,0,z+.34,2.581-.279*j,.94,.077)
    for s in [-1,1]:
        for k in range(-4,5):
            box('286284',k*(.459-.05*j),s*.835,z,.156,.045,.189)
tower('efac23',-.468,0,2.33,.284,.72)
tower('293753',-.468,0,3.05,.291,.19)
tower('4a4150',1.075,0,2.33,.037,1.277)
sail('ed363d',[(1.075,0,3.607),(1.075,0,3.12),(.15,0,3.345)])

site('lighthouse',2)
ball('765a51',0,0,.27,1.92,1.86,.52)
for j in range(5):
    tower(white if j%2==0 else 'd9463b',0,0,.429+j*.856,1-j*.082,.862,1-.082/(1-j*.082))
tower(dark,0,0,4.7,.922,.23)
tower(light,0,0,4.93,.485,.835)
tower('cf303f',0,0,5.765,.772,.621,.056)
finial(0,0,6.35)
for a in range(6):
    t=a*pi/3
    tower(dark,.5*sin(t),.5*cos(t),4.91,.044,.87)
    ball(blue,.782*sin(t),.782*cos(t),2.568,.154,.154,.236)

site('bazaar',3)
for s in [-1,1]:
    for y in [-.991,.991]:tower('7d4435',s*1.937,y,0,.079,2.689)
for k in range(-5,6):
    c='ee644c' if k%2 else white
    box(c,k*.391,0,2.666,.211,1.43,.068)
    ball(c,k*.391,-1.416,2.609,.201,.063,.248)
box('a9552c',0,-.656,.39,2.05,.679,.392)
for j,c in enumerate(['ff7c03','88b944','bc2035','73365a']):
    x=j-1.5
    box('daa458',x,-.676,.797,.492,.62,.125)
    for k in range(9):
        ball(c,x+(k%3-1)*.28,-.669+(k//3-1)*.313,.956,.155,.164,.176)

site('dunes',4)
for x,y,rx,ry,h,c in [(-2,1,5,3.52,2.3,'eea85b'),(2,0,4,4,1.16,'ffd182'),(-4,-1,3,2,1.03,'cf8e46')]:
    ball(c,x,y,-.35,rx,ry,h)

site('oasis',5)
ball('d49247',0,0,0,3.32,3.31,.439)
ball('51d6ce',0,0,.251,2.91,2.87,.3)
for k in range(11):
    a=k*.53
    ball('ae6343' if k%2 else 'eba968',3*cos(a),3*sin(a),.23,.39,.424,.28+.155*cos(3*a))

site('balloon',6)
for j in range(12):
    a=j*pi/6
    ball(['ec4353','fff2ce','eea229','fff2ce'][j%4],1.196*cos(a),1.196*sin(a),3.66,.759,.759,2.175)
    if j%3==0:ribbon(p,'714032',[(.396*cos(a),.396*sin(a),.5),(1.296*cos(a),1.296*sin(a),2.393)],.037)
box('aa5e32',0,0,.349,.422,.422,.349)
box(gold,0,0,.679,.462,.462,.067)
tower('fe9437',0,0,1.49,.716,.353,1.28)

site('spire',7)
for j in range(3):
    x=j*1.7-1.7
    h=[7,11,8.6][j]
    box('488aa5',x,0,h/2,.827,1.38,h/2)
    for k in range(int(h/.869)):
        box('c3dbdf',x,0,k*.87,.864,1.45,.061)
    for u in [-1,1]:
        box('ffdfa6',x+.788*u,-1.391,h/2,.074,.086,h/2)
    tower(white,x,0,h,.703,.692,.37)
    finial(x,0,h+.692)

site('macarons',8)
for k,c in enumerate(['f17899','65d4c4','eeac32','bd77dd']):
    x=.297*sin(k*3.995)
    z=.454+k*.847
    ball('fff2da',x,0,z,1.297,1.297,.223)
    for s in [-1,1]:ball(c,x,0,z+s*.203,1.356,1.356,.294)

site('cupcake',9)
tower('a74843',0,0,0,1.024,1.804,1.378)
for k in range(16):
    a=k*pi/8
    ribbon(p,'ff859a',[(1.039*sin(a),1.039*cos(a),.045),(1.384*sin(a),1.384*cos(a),1.765)],.108)
for j in range(3):
    r=1.556-j*.408
    ball(white if j!=1 else 'ffd1e1',0,0,1.99+j*.467,r,r,.597)
    for k in range(10):
        a=k*pi/5
        ball([pink,gold,'40dad3'][k%3],.89*r*cos(a),.89*r*sin(a),2.254+.461*j,.102,.101,.108)
ball('e6244c',0,0,3.632,.468,.468,.469)
ribbon(p,'694733',[(0,0,3.911),(.08,0,4.337),(.376,0,4.617)],.059)
ball('74bb42',-.19,0,4.236,.284,.13,.127)

site('candyArch',10)
for s in [-1,1]:
    for k in range(12):
        tower(pink if k%2 else white,s*4.779,0,k*.46,.273,.475)
for j,c in enumerate(['ed4187','ffb12e','fff084','6fdec3','74b9f4','c580ef']):
    r=4.247+j*.198
    ribbon(p,c,[(r*cos(k*pi/18),0,5.49+2.21*sin(k*pi/18)+j*.178) for k in range(19)],.168)
for s in [-1,1]:
    for k in range(4):ball(white,s*(4.173+.412*k),0,5.458,.488,.532,.728-.183*cos(2*k))

site('orrery',11)
tower('554680',0,0,-1.678,1.44,.879,1.281)
tower('c59554',0,0,-.802,1.941,.176)
ball('ffc05a',0,0,1.54,.777,.777,.777)
for k in range(3):
    r=1.11+.42*k
    ring(gold,0,0,1.54,r,.06,k*1.051)
    ball(['66d5fd','ed6ca6','e6e6ff'][k],r,0,1.54,.19,.19,.19)

site('clock',12)
tower('433755',0,0,-2.27,.062,2.315,27)
box('665a88',0,0,2.513,1.187,1.13,2.573)
for z in [.298,2.93,5.018]:box('cc9e66',0,0,z,1.334,1.276,.124)
ball('ffcd80',0,-1.151,3.985,.854,.09,.854)
ring('653e4b',0,-1.244,3.985,.876,.076)
ribbon(p,'422f55',[(-.42,-1.258,4.287),(0,-1.258,3.985),(.31,-1.258,4.568)],.057)
for j in range(12):
    a=j*pi/6
    ball('7f4e54',.68*cos(a),-1.253,3.985+.68*sin(a),.043,.04,.044)
tower('313161',0,0,5.145,1.839,2.605,.012)
finial(0,0,7.721)
for s in [-1,1]:window(s*.551,-1.147,1.685)

site('lantern',13)
tower('d28149',0,0,0,.522,.16)
tower('ffe198',0,0,.142,.451,1.038,1.167)
tower('cf623b',0,0,1.17,.609,.516,.069)
finial(0,0,1.686)
for j in range(6):
    a=j*pi/3
    ribbon(p,'9a493c',[(.45*cos(a),.45*sin(a),0),(.535*cos(a),.535*sin(a),1.187)],.036)

site('bridge',14)
for s in [-1,1]:
    box('bc573d',s*5.96,0,6.26,.458,.584,6.3)
    for k in [-1,1]:
        ribbon(p,'ffe1bc',[(s*5.96,k*j*2.35,5.15+6.59*(1-j/8)**2) for j in range(9)],.105)
        for j in range(1,9):
            h=5.15+6.59*(1-j/8)**2
            tower('e2af82',s*5.96,k*j*2.35,0,.041,h)
box('b74839',0,0,10.377,5.96,.451,.385)
box('e27645',0,0,7.89,5.96,.403,.239)

site('frame',15)
for s in [-1,1]:
    box('df8b28',s*5.115,0,5.062,.58,.539,5.064)
    for k in [-1,1]:box(gold,s*5.115+k*.468,-.526,5.066,.074,.05,5.067)
    for k in range(9):box('ffd782',s*5.115,-.537,.552+k*.978,.241,.045,.241,.785)
box('ffb93f',0,0,9.642,5.67,.547,.504)
for k in range(-5,6):box('e9871b',k*.932,-.564,9.642,.216,.048,.216,.785)


from export_props import export_props
export_props('worlds')
