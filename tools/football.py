"""Build football kits, reduced match heads and the stitched ball in Blender."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from portraits import head
from sculpt import *
from math import atan2

white='fffbed'
skin='efac80'
kits=[('1666ea','092f95','ffd32e'),('ef354a','931738','fff0c6'),
      ('00a58a','084f67','d5fa37'),('a448dd','522a90','ffe94b')]

def kit(i,shirt,dark,trim):
    root=joint(None,'Kit'+str(i))
    chest=joint(root,'Chest'+str(i),(0,0,.802))
    m=Surface(chest,'Jersey','fabric')
    m.loft([(-.038,.208,.148,0),(.046,.23,.168,0),(.205,.223,.158,0),
            (.407,.252,.164,0),(.47,.24,.14,0),(.516,.142,.113,0),(.53,.09,.091,0)],
            lambda j,k:tone(shirt,.87+.12*sin(k*pi/2)**2+.05*j/12),24,2)
    m.ring(dark,(0,0,.035),(.23,.167),.014,24)
    m.oval(skin,(0,0,.554),(.092,.088,.127),12,7)
    m.ring(trim,(0,0,.515),(.127,.108),.018,20)
    for s in sides:
        m.sweep(trim,[(s*.22,.085,.443),(s*.167,.129,.42),(0,.168,.335)],.014,steps=2,n=6)
    m.oval(white,(-.128,.15,.37),(.042,.012,.049),10,6)
    m.oval(trim,(-.128,.161,.372),(.031,.008,.035),8,5)
    m.finish_mesh()
    pants=Surface(root,'Shorts','fabric')
    pants.oval(dark,(0,0,.776),(.231,.16,.147),16,8)
    pants.finish_mesh()
    for s in sides:
        tag=str(i)+('L' if s<0 else 'R')
        arm=joint(chest,'Shoulder'+tag,(s*.218,0,.401))
        m=Surface(arm,'Armcloth','fabric')
        m.sweep(shirt,[(0,0,.077,.027),(s*.023,0,.037,.081),(s*.059,0,-.047,.094),
                  (s*.087,.002,-.154,.087)],n=12,steps=2)
        m.sweep(trim,[(s*.082,0,-.131),(s*.088,0,-.153)],.089,n=12,steps=1)
        m.sweep(skin,[(s*.078,0,-.135,.064),(s*.107,.004,-.235,.066),
             (s*.122,.054,-.334,.061),(s*.136,.1,-.422,.044)],n=10,steps=2)
        glove=white if i>=2 else skin
        m.oval(glove,(s*.136,.114,-.457),(.052,.067,.087),10,7)
        m.oval(glove,(s*.116,.163,-.433),(.025,.043,.03),8,5)
        m.finish_mesh()
        hip=joint(root,'Hip'+tag,(s*.112,0,.747))
        m=Surface(hip,'Thigh','fabric')
        m.loft([(-.255,.114,.122,0),(-.155,.119,.128,0),(-.014,.122,.135,0),(.04,.104,.099,0)],dark,14,2)
        m.ring(trim,(0,0,-.234),(.115,.123),.012,14)
        m.sweep(white,[(s*.118,0,-.02),(s*.115,0,-.228)],.013,n=6,steps=1)
        m.oval(skin,(0,0,-.283),(.084,.091,.109),12,7)
        m.finish_mesh()
        knee=joint(hip,'Knee'+tag,(0,0,-.31))
        m=Surface(knee,'Shin','fabric')
        m.loft([(-.349,.06,.063,0),(-.258,.061,.069,0),(-.133,.079,.09,-.008),(-.05,.08,.081,0)],white,12,2)
        for j,c in enumerate([shirt,trim]):
            m.ring(c,(0,0,-.068-j*.035),(.08,.082),.014,12)
        m.oval(dark,(0,.04,-.354),(.081,.146,.073),14,7)
        m.oval(trim,(0,.049,-.395),(.084,.147,.026),14,6)
        for j in range(3):
            m.sweep(white,[(-.042,.064+j*.023,-.3-j*.009),(.042,.064+j*.023,-.3-j*.009)],.007,n=5,steps=1)
        for k in sides:
            for y in (-.036,.123):
                m.oval(dark,(k*.04,y,-.42),(.018,.019,.017),6,4)
        m.finish_mesh()

def opponent(i):
    m=Surface(joint(None,'Rival'+str(i)),'Face')
    skin=['c88053','8c4f3a','f1b689','dd9359','b56542','f4b38c'][i]
    hair=['35211b','221722','cc732f','593423','1e1423','c49756'][i]
    m.oval(skin,(0,0,.015),(.209,.209,.265),16,10)
    for s in sides:
        m.oval(skin,(s*.207,0,-.032),(.037,.028,.055),8,5)
        m.oval('2d1c27',(s*.087,.19,.007),(.019,.018,.027),8,5)
        m.oval(white,(s*.086,.207,.014),(.007,)*3,6,4)
        m.sweep(hair,[(s*.044,.198,.067),(s*.118,.16,.072)],.009,n=6,steps=1)
    m.oval(skin,(0,.206,-.033),(.029,.033,.029),8,5)
    m.sweep('a24739',[(-.061,.181,-.101),(0,.184,-.125),(.061,.181,-.101)],.008,n=6)
    m.oval(hair,(0,-.036,.153),(.225,.222,.164),16,9)
    for k,a in enumerate(circle(10)):
        m.oval(hair,(.16*sin(a),.16*cos(a),.12+.06*cos(a)+.02*sin(k*i)),(.078,.071,.076+.02*(i%3)),8,5)
    if i in (1,4):m.oval(hair,(0,-.118,.29),(.114,.124,.116),12,7)
    if i in (0,2):m.ring('ffda4c',(0,0,.111),(.206,.216),.024,16)
    m.finish_mesh()

def ball():
    # Truncate the twelve corners of an icosahedron into pentagons.
    import bmesh
    mesh=bmesh.new()
    bmesh.ops.create_icosphere(mesh,subdivisions=1,radius=1)
    skin=Surface(None,'MatchBall','fabric')
    def patch(points,c):
        normal=sum(points,Vector()).normalized()
        axis=normal.orthogonal().normalized()
        points.sort(key=lambda p:atan2(p.dot(normal.cross(axis)),p.dot(axis)))
        for j,a in enumerate(points):
            b=points[(j+1)%len(points)]
            for k in range(3):
                u=a.lerp(b,k/3).normalized()
                v=a.lerp(b,(k+1)/3).normalized()
                start=len(skin.verts)
                for t,r,col in [(0,1,c),(.57,1,c),(.966,1,c),(1,.978,'374456')]:
                    for p in (u,v):
                        skin.verts.append(tuple(normal.lerp(p,t).normalized()*r))
                        skin.colors.append(color(col))
                skin.faces.append((start,start+2,start+3))
                for p in (start+2,start+4):skin.faces.append((p,p+2,p+3,p+1))
    for v in mesh.verts:patch([v.co.lerp(e.other_vert(v).co,1/3) for e in v.link_edges],'102139')
    for face in mesh.faces:
        patch([a.co.lerp(c.co,1/3) for a in face.verts for c in face.verts if a!=c],white)
    mesh.free()
    skin.finish_mesh()

for i,colors in enumerate(kits):kit(i,*colors)
for i in range(6):
    opponent(i)
    h=head(None,i)
    h.location=(0,0,0)
    for obj in h.children_recursive:
        if obj.type!='MESH':continue
        if obj.data.shape_keys:obj.shape_key_clear()
        obj.modifiers.new('Distance','DECIMATE').ratio=.11 if obj.name.startswith('Eyes') else .035
ball()
b.context.view_layer.update()
b.ops.export_scene.gltf(filepath=str(out/'football.glb'),export_vertex_color='ACTIVE',
    export_apply=True,export_animations=False,export_morph=False)
