from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from forms import *
from family import family,capybara,vanilla
cream='fff5df'
red='ed3441'
ink='241828'
gold='ffb725'
blue='2075ca'
skin='ffbc8d'
def child(p,i,x,z):
    from skin import weld_body
    before=set(b.context.scene.objects.keys())
    hair=['472631','542824','391f29','291e27','34202a','6d3925'][i]
    coat=[blue,'fb3973','00bca8','503ba3',gold,'2a9bee'][i]
    t=joint(p,'Torso'+str(i),(x,-.12,z))
    shape(t,coat,(0,0,.19),(.252,.195,.31))
    shape(t,cream,(0,0,.39),(.245,.23,.086))
    shape(t,coat,(0,-.15,.33),(.25,.14,.134))
    shape(t,gold,(0,-.208,.17),(.156,.072,.148),'box')
    shape(t,'e47627',(0,-.28,.14),(.136,.026,.069),'box')
    shape(t,cream,(0,-.308,.17),(.04,.01,.04),'box')
    h=joint(t,'Head'+str(i),(0,.017,.69))
    shape(h,skin,(0,0,0),(.36,.327,.36))
    shape(h,hair,(0,-.07,.097),(.393,.342,.357))
    shape(h,hair,(0,-.224,-.012),(.33,.156,.287))
    for s in [-1,1]:
        shape(h,skin,(s*.348,0,-.052),(.075,.063,.092))
        shape(h,'f58e79',(s*.202,.25,-.105),(.067,.019,.036),rot=(0,0,-s*.51))
        shape(h,ink,(s*.139,.298,-.021),(.045,.027,.064))
        shape(h,cream,(s*.139-.01,.325,.003),(.014,.008,.017))
        ribbon(h,hair,[(s*u,v,w) for u,v,w in [(.085,.305,.079),(.142,.285,.101),(.192,.253,.085)]],.014)
        shape(h,hair,(s*.302,.09,.118),(.074,.111,.168))
        arm=joint(t,'Arm'+str(i)+('L' if s<0 else 'R'),(s*.229,0,.31))
        shape(arm,coat,(s*.04,.093,-.095),(.091,.095,.185),rot=(.76,0,0))
        shape(arm,skin,(s*.051,.228,-.183),(.081,.083,.082))
        shape(p,'283665',(x+s*.214,-.006,z-.103),(.112,.183,.195),rot=(.55,0,0))
        shape(p,cream,(x+s*.251,.102,z-.255),(.113,.153,.081),'box')
        shape(p,coat,(x+s*.251,.104,z-.29),(.119,.155,.037),'box')
        if i in (1,2):
            for k in range(4):
                shape(h,hair,(s*(.37+.05*sin(k)), -.16,.13-k*.125),(.142-k*.012,.145,.157))
            shape(h,coat,(s*.32,-.116,.261),(.095,.12,.082))
    shape(h,skin,(0,.325,-.072),(.04,.03,.035))
    ribbon(h,'a8393e',[(-.076,.291,-.14),(0,.283,-.176),(.076,.291,-.14)],.014)
    for j in range(6):
        shape(h,hair,((j-2.5)*.093,.202,.25+.049*sin(j+i)),(.124,.115,.137),rot=(0,.45,0))
    if i in (0,4):
        shape(h,coat,(0,-.012,.283),(.408,.387,.24))
        shape(h,coat,(0,.285,.247),(.394,.242,.043))
        shape(h,cream,(0,.353,.345),(.089,.022,.074))
        shape(h,gold,(0,0,.517),(.051,.051,.037))
    weld_body(p,i,before)

for i,key in enumerate(['muhammad','aklima','anisa','osman','arslan_abdulla']):
    root=joint(None,key,(i*3,0,0))
    p=joint(root,'Ride'+str(i))
    if i==0:
        capybara(p)
    elif i==1:
        for s in (-1,1):
            for k in (-1,1):
                shape(p,'c25838',(s*.415,k*.385,.415),(.052,.052,.218),'box')
                shape(p,gold,(s*.415,k*.385,.226),(.08,.08,.065))
        for z,c in [(.62,'a65232'),(.691,gold),(.745,'ff6289')]:
            shape(p,c,(0,0,z),(.583,.541,.061),'box')
        for j in range(8):shape(p,cream,((j-3.5)*.141,-.54,.692),(.079,.038,.084))
        child(p,i,0,.834)
    elif i==2:
        vanilla(p)
    elif i==3:
        ribbon(p,'aa5428',[(0,-.98,.59),(0,0,.69),(0,.94,.83)],.051)
        for j in range(12):
            a=j*pi/6
            ribbon(p,'e99c32' if j%2 else 'bc6221',[(0,-.553,.625),(.116*cos(a),-.961,.59+.127*sin(a)),(.205*cos(a),-1.41,.51+.195*sin(a))],.058)
        shape(p,gold,(0,-.724,.618),(.138,.069,.136))
        for d in (-.79,-.67,.49,.76):
            shape(p,gold,(0,d,.69+.13*d),(.083,.035,.079))
        family(p,i,.756)
    else:
        shape(p,red,(0,0,.447),(.927,1.43,.285),'box')
        shape(p,ink,(0,0,.691),(.772,.822,.111),'box')
        shape(p,red,(0,1,.704),(.89,.429,.123),'box')
        shape(p,'65dcee',(0,.693,.899),(.777,.046,.205),'box',(-.3,0,0))
        shape(p,cream,(0,-1.423,.421),(.245,.019,.082),'box')
        shape(p,ink,(0,-1.396,.259),(.794,.047,.056),'box')
        for s in [-1,1]:
            shape(p,'ff9672',(s*.611,-1.397,.574),(.205,.041,.058),'box')
            shape(p,cream,(s*.614,1.413,.571),(.197,.033,.057),'box')
            for k in [-1,1]:
                wheel=joint(p,'Wheel'+str(2*(s>0)+(k>0)),(s*.858,k*.877,.295))
                shape(wheel,ink,(0,0,0),(.174,.31,.31))
                for j in range(5): shape(wheel,cream,(s*.159,0,0),(.015,.025,.155),'box',(j*pi/5,0,0))
            child(p,4+(s>0),s*.377,.687)
for obj in b.context.scene.objects:
    if obj.type=='CURVE':
        obj.data.bevel_resolution=0
        obj.data.resolution_u=3
    elif obj.type=='MESH':
        for mod in obj.modifiers:
            if mod.type=='BEVEL':mod.segments=2
b.ops.wm.save_as_mainfile(filepath=str(out/'cast.blend'),compress=True)
b.ops.export_scene.gltf(filepath=str(out/'cast.glb'),export_vertex_color="ACTIVE",export_apply=True,export_animations=False)



