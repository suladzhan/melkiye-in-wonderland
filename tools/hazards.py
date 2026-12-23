"""Standalone obstacle library. +Y faces down the track, -Y is the visible rear."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from forms import *

cream='fff3db'
white='ffffff'
teal='19cec9'
red='ef3144'
pink='f3417b'
gold='ffc233'
orange='ff6123'
wine='8b284c'
black='272137'
blue='317ec7'
glass='204063'
violet='673ec2'

def asset(name):
    global group
    n=len([o for o in b.context.scene.objects if not o.parent])
    group=joint(None,name,((n%4)*3.25,(n//4)*4,0))
def box(c,x,y,z,w,d,h,rot=0):
    return shape(group,c,(x,y,z),(w,d,h),'box',(0,rot,0))
def ball(c,x,y,z,w,d,h):
    return shape(group,c,(x,y,z),(w,d,h))
def line(c,pts,width):
    ribbon(group,c,pts,width)
def disc(c,x,y,z,r,h):
    b.ops.mesh.primitive_cylinder_add(vertices=24,radius=r,depth=h)
    o=b.context.object
    o.parent=group
    o.location=(x,y,z)
    o.data.materials.append(mat(c))
    return o
def star(x,y,z,r,c):
    points=[(x+sin(k*pi/5)*r*(.51 if k%2 else 1),y,z+cos(k*pi/5)*r*(.51 if k%2 else 1)) for k in range(11)]
    line(c,points,r*.126)
def hoop(c,x,y,z,r,w):
    line(c,[(x+cos(k*pi/12)*r,y,z+sin(k*pi/12)*r) for k in range(25)],w)
def shell(c,sections):
    # Continuous rounded cross-sections for the body and windows.
    verts=[];faces=[]
    for j,(y,width,base,top) in enumerate(sections):
        for k in range(24):
            a=k*pi/12
            def rounded(v):return (abs(v)**.44)*(1 if v>0 else -1)
            verts.append((width*rounded(sin(a)),y,base+(top-base)*(.5+.5*rounded(cos(a)))))
            if j:
                u=(j-1)*24+k;v=(j-1)*24+(k+1)%24
                faces.append((u,v,v+24,u+24))
    faces.extend([tuple(range(24))[::-1],tuple(range(len(verts)-24,len(verts)))])
    mesh=b.data.meshes.new('Coachwork')
    mesh.from_pydata(verts,[],faces)
    mesh.update()
    ob=b.data.objects.new('Bodywork',mesh)
    b.context.scene.collection.objects.link(ob)
    ob.parent=group
    mesh.materials.append(mat(c))
    for poly in mesh.polygons:poly.use_smooth=True

for n,(code,c,h) in enumerate([('taxi',gold,1.274),('coupe','159bc1',1.056),('van','de4538',1.56),('suv','9c67cd',1.391)]):
    asset(code)
    rear=-1.277 if n>=2 else -.943
    shell(c,[(-1.423,.66,.231,.645),(-1.317,.81,.17,.78),(-.92,.827,.177,.805),(.751,.82,.18,.731),(1.315,.793,.203,.642),(1.453,.652,.273,.529)])
    shell(glass,[(rear,.71,.656,.79),(rear+.199,.665,.683,h-.056),(rear+.37,.643,.701,h),(.229,.658,.625,h),(.79,.71,.604,.705)])
    box(c,0,(rear+.53)/2,h,(.68 if n==2 else .648),(.59-rear)*.5-.096,.059)
    box(black,0,-1.407,.298,.744,.065,.079)
    box(cream,0,-1.433,.491,.173,.023,.067)
    box('554f65',0,-1.466,.49,.133,.008,.018)
    for side in [-1,1]:
        box('641c39',side*.54,-1.407,.57,.195,.046,.107)
        box('ff442f',side*.54,-1.46,.587,.151,.022,.05)
        box('ffb931',side*.65,-1.464,.524,.053,.024,.019)
        box(c,side*.813,.493,.836,.132,.083,.051)
        box(c,side*.68,-.178,h*.5+.36,.035,.064,(h-.72)*.5)
        line(c,[(side*.725,rear,.744),(side*.633,rear+.21,h-.015),(side*.636,.216,h-.012),(side*.738,.8,.684)],.055)
        for y in [-.87,.864]:
            disc(black,side*.755,y,.275,.279,.18).rotation_euler.y=pi/2
            disc('b0c0d9',side*.845,y,.275,.163,.037).rotation_euler.y=pi/2
            disc(black,side*.864,y,.275,.075,.046).rotation_euler.y=pi/2
    if n==0:
        box(black,0,-.237,h+.152,.34,.137,.112)
        for j in range(-2,3):box(gold if j%2 else white,j*.106,-.374,h+.154,.048,.014,.055)
    elif n==1:
        box(c,0,-1.28,.857,.853,.093,.047)
        for s in [-1,1]:box(cream,s*.101,-1.367,.693,.052,.073,.063)
    elif n==2:
        box(cream,0,-1.367,1.127,.066,.063,.42)
        for s in [-1,1]:box(cream,s*.365,-1.362,.838,.312,.046,.059)
    else:
        for s in [-1,1]:box(black,s*.48,-.28,h+.082,.031,.588,.041)

asset('roadDrum')
disc(black,0,0,.075,.468,.148)
disc(orange,0,0,.516,.381,.872)
for z in [.27,.71]:disc(cream,0,0,z,.393,.164)
for z in [.148,.505,.926]:disc('d84119',0,0,z,.404,.067)
disc(gold,0,0,.994,.123,.098)
asset('roadGate')
for s in [-1,1]:
    box(black,s*.909,0,.137,.16,.291,.121)
    box(gold,s*.915,0,1.027,.069,.092,.986)
    for j in range(3):box(black,s*.916,0,.468+j*.398,.076,.095,.094)
    ball(orange,s*.89,0,2.233,.123,.111,.143)
box(orange,0,0,1.836,1.041,.13,.26)
for j in range(-3,4):
    box(white,j*.271,-.136,1.836,.064,.014,.244,.5)
for z in [1.582,2.091]:box(black,0,0,z,1.046,.145,.035)

asset('berry')
ball('ee2b55',0,0,.462,.483,.45,.463)
for j in range(8):
    a=j*pi/4
    ball('60b543',.181*cos(a),.181*sin(a),.86,.14,.16,.067)
    for k in [-1,0,1]:
        angle=a+.336*k
        ball('ffdf6b',(.478-.043*k*k)*cos(angle),(.453-.043*k*k)*sin(angle),.466+.183*k,.033,.033,.055)
line('369f46',[(0,0,.833),(0,0,.994),(.113,0,1.058)],.049)
asset('taffy')
for s in [-1,1]:
    for k in range(10):disc(pink if k%2==0 else cream,s*.941,0,.093+k*.181,.091,.193)
    ball(teal,s*.945,0,1.866,.219,.208,.271)
box(pink,0,0,1.818,.984,.171,.231)
for k in range(-3,4):box(cream,k*.235,-.168,1.821,.061,.018,.209,.55)
for k in [-1,1]:
    ball(wine,k*.791,-.19,1.847,.276,.094,.271)
    line(white,[(k*.791+.006*j*cos(.64*j),-.29,1.847+.006*j*sin(.64*j)) for j in range(36)],.021)
asset('cake')
for k in range(2):
    r=.843-k*.246
    base=.338+k*.589
    disc('9e493a',0,0,base,r,.523)
    disc('ffae8d',0,0,base,r+.013,.081)
    disc(cream,0,0,base+.226,r+.03,.133)
    for j in range(16):
        t=j*pi/8
        ball(cream,r*cos(t),r*sin(t),base+.204,.105,.103,.116+.053*sin(t*3))
        if j%2==0:ball(red,r*.85*cos(t),r*.85*sin(t),base+.329,.098,.099,.099)
ball(red,0,0,1.412,.203,.209,.211)
line('5e8830',[(0,0,1.59),(0,0,1.74),(.178,0,1.827)],.026)

asset('orb')
ball(violet,0,0,.529,.424,.413,.434)
hoop(gold,0,0,.536,.507,.044)
star(0,-.41,.55,.258,'ffe786')
for s in [-1,1]:
    for k in range(3):
        box('cca5fa',s*(.399+.046*k),0,.464+k*.121,.182,.075,.058,-s*.42)
asset('runeGate')
for s in [-1,1]:
    box('47306e',s*.943,0,.985,.088,.104,.985)
    for z in [.165,1.475,2.086]:box(gold,s*.943,0,z,.135,.144,.073)
    ball('7d64f4',s*.943,0,2.268,.154,.154,.213)
box('3a2464',0,0,1.806,1.036,.116,.24)
for z in [1.576,2.035]:box(gold,0,0,z,1.036,.131,.035)
for k in range(-2,3):star(k*.346,-.134,1.812,.129,'ffe589')
asset('trunk')
box('512643',0,0,.518,.827,.617,.53)
box('ae462f',0,0,.526,.758,.63,.433)
shape(group,'683450',(0,0,.994),(.822,.596,.397))
for s in [-1,1]:
    box('efab34',s*.601,0,.559,.065,.654,.554)
    line(gold,[(s*.601,.63*cos(k*pi/12),1+.345*sin(k*pi/12)) for k in range(13)],.067)
for z in [.092,.859]:box(gold,0,0,z,.847,.663,.064)
box(gold,0,-.656,.786,.214,.065,.207)
ball(black,0,-.727,.823,.068,.032,.067)
box(black,0,-.724,.735,.038,.026,.056)


from export_props import export_props
export_props('hazards')
