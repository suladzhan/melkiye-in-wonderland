"""Blender 5.2 • championship arena around a 6 m kickboxing ring.

The canvas lies at Z = 0. Printed canvas, screens, spectators and light beams
are added in boxing/ring.js, because their contents change during a bout.
"""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from sculpt import *
import bpy

RING=3.05      # ropes
EDGE=3.62      # platform
FLOOR=-1.08

def block(m,c,center,size,turn=0,top=None):
    """Hard-edged box. Each side owns its vertices, so shading stays crisp."""
    x,y,z=[v/2 for v in size]
    corner=[Vector((a*x,b*y,h*z)) for h in (-1,1) for a,b in ((-1,-1),(1,-1),(1,1),(-1,1))]
    sides_=[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
    for n,face in enumerate(sides_):
        start=len(m.verts)
        for k in face:
            v=corner[k]
            p=(v.x*cos(turn)-v.y*sin(turn)+center[0],v.x*sin(turn)+v.y*cos(turn)+center[1],v.z+center[2])
            m.verts.append(p)
            m.colors.append(color(top if top and n==1 else tone(c,(.6,1.1,.95,.84,.95,.84)[n])))
        m.faces.append((start,start+1,start+2,start+3))

def tube(m,c,a,b_,r,n=8):m.sweep(c,[a,b_],r,n=n,steps=1)

def ring():
    m=Surface(None,'Platform','fabric')
    # Pleated skirt under a padded, gold-trimmed edge.
    def skirt(j,k):
        side,t=divmod(k,60)
        u=(t/60*2-1)*EDGE
        fold=.022*sin(t*1.7)*(1-j/5)
        d=EDGE-.05+fold
        x,y=[(u,-d),(d,u),(-u,d),(-d,-u)][side]
        return (x,y,FLOOR+(-.09-FLOOR)*j/5)
    m.grid(6,240,skirt,lambda j,k:tone('173a8f',.62+.09*j+.13*sin((k%60)*1.7)))
    for j,(h,e,c) in enumerate([(-.075,EDGE,'f2b632'),(-.035,EDGE,'e9eef8')]):
        for a in range(4):
            ca,sa=cos(a*pi/2),sin(a*pi/2)
            m.sweep(c,[(-e*ca+e*sa,-e*sa-e*ca,h),(e*ca+e*sa,e*sa-e*ca,h)],.045 if j==0 else .036,n=10,steps=1)
    m.finish_mesh()
    ropes=Surface(None,'Ropes','enamel')
    for h,c in [(.42,'e23238'),(.76,'f5f7ff'),(1.10,'2b5fe0'),(1.44,'f5f7ff')]:
        for a in range(4):
            ca,sa=cos(a*pi/2),sin(a*pi/2)
            pts=[]
            for k in range(13):
                u=(k/6-1)*RING
                d=RING+.035*(1-(k/6-1)**2)
                pts.append((u*ca+d*sa,u*sa-d*ca,h-.018*(1-(k/6-1)**2)))
            ropes.sweep(c,pts,.0235,n=9,steps=2)
    for a in range(4):
        ca,sa=cos(a*pi/2),sin(a*pi/2)
        for u in (-1.02,1.02):
            d=RING+.03
            p=(u*ca+d*sa,u*sa-d*ca)
            ropes.sweep('d9dfee',[(*p,.4),(*p,1.44)],.0085,n=6,steps=1)
    ropes.finish_mesh()
    posts=Surface(None,'Posts','enamel')
    for sx,sy,c in [(-1,-1,'d8232f'),(1,1,'1f54d6'),(1,-1,'eef2fb'),(-1,1,'eef2fb')]:
        x,y=sx*(RING+.26),sy*(RING+.26)
        posts.loft([(FLOOR,.075,.075,y,x),(0,.075,.075,y,x),(1.58,.07,.07,y,x),(1.63,.05,.05,y,x),(1.645,.012,.012,y,x)],'c9d3e6',16,1)
        # Corner cushion, turned towards the centre of the ring.
        w,d=.135,.075
        cx,cy=sx*(RING-.015),sy*(RING-.015)
        t=atan2(-sy,-sx)
        def pad(j,k,cx=cx,cy=cy,t=t):
            q=TAU*k/20
            z=[.33,.345,.42,1.40,1.485,1.5][j]
            f=[.55,.86,1,1,.86,.55][j]
            ex=abs(cos(q))**.55*(1 if cos(q)>0 else -1)*d*f
            ey=abs(sin(q))**.55*(1 if sin(q)>0 else -1)*w*f
            return (cx+ex*cos(t)-ey*sin(t),cy+ex*sin(t)+ey*cos(t),z)
        posts.grid(6,20,pad,lambda j,k,c=c:c,cap=True)
        for h in (.42,.76,1.10,1.44):
            posts.sweep('8d98b0',[(cx,cy,h),(x,y,h)],.018,n=7,steps=1)
    posts.finish_mesh()
    steps=Surface(None,'Steps','satin')
    for sx,sy in [(-1,-1),(1,1)]:
        for k in range(4):
            block(steps,'2f3a57',(sx*(EDGE+.95-.26*k),sy*(EDGE-.55),FLOOR+.11+.235*k),(.3,1.0,.055),top='55648b')
        for e in (-.52,.52):
            tube(steps,'c3cbdd',(sx*(EDGE+1.1),sy*(EDGE-.55)+e,FLOOR+.02),(sx*(EDGE+.12),sy*(EDGE-.55)+e,-.1),.022)
            tube(steps,'c3cbdd',(sx*(EDGE+1.0),sy*(EDGE-.55)+e,FLOOR+.85),(sx*(EDGE+.1),sy*(EDGE-.55)+e,.75),.018)
            tube(steps,'c3cbdd',(sx*(EDGE+1.0),sy*(EDGE-.55)+e,FLOOR+.08),(sx*(EDGE+1.0),sy*(EDGE-.55)+e,FLOOR+.85),.018)
    steps.finish_mesh()

def stool():
    m=Surface(joint(None,'Stool',(0,0,0)),'Seat','enamel')
    m.loft([(.43,.17,.17,0),(.44,.185,.185,0),(.485,.185,.185,0),(.5,.17,.17,0)],'e8edf7',24,2)
    m.ring('d8232f',(0,0,.463),(.184,.184),.012,28)
    for a in circle(4):tube(m,'aab4c8',(.13*cos(a+.785),.13*sin(a+.785),.44),(.2*cos(a+.785),.2*sin(a+.785),.012),.014)
    m.ring('aab4c8',(0,0,.17),(.176,.176),.009,24)
    m.finish_mesh()

def ringside():
    m=Surface(None,'Ringside','satin')
    for a,n in [(0,3),(1,2),(3,2)]:
        ca,sa=cos(a*pi/2),sin(a*pi/2)
        def put(u,d):return (u*ca+d*sa,u*sa-d*ca)
        x,y=put(0,5.15)
        block(m,'18233f',(x,y,FLOOR+.37),(3.1,.72,.74) if a%2==0 else (.72,3.1,.74),top='2c3b66')
        block(m,'f2b632',(*put(0,4.785),FLOOR+.69),(3.1,.02,.05) if a%2==0 else (.02,3.1,.05))
        for j in range(n):
            u=(j-(n-1)/2)*1.02
            block(m,'0a0f1c',(*put(u,5.02),FLOOR+.92),(.46,.05,.3) if a%2==0 else (.05,.46,.3))
            block(m,'0a0f1c',(*put(u,5.06),FLOOR+.76),(.2,.16,.03) if a%2==0 else (.16,.2,.03))
            px,py=put(u,5.85)
            # Seated officials keep the table occupied from every camera.
            m.oval(['22304f','3a2742','1d3d3a'][j],(px,py,FLOOR+.83),(.21,.17,.29),14,9)
            m.oval(['d79c74','8a5640','edb793'][(j+a)%3],(px,py,FLOOR+1.26),(.12,.125,.15),14,9)
            m.oval(['2a1b18','151217','7b5230'][(j+a)%3],(px+.03*sa,py-.03*ca,FLOOR+1.33),(.13,.132,.12),14,8)
            for e in (-1,1):
                q=put(u+e*.2,5.75);w=put(u+e*.13,5.42)
                m.sweep(['22304f','3a2742','1d3d3a'][j],[(*q,FLOOR+.97),(*put(u+e*.25,5.56),FLOOR+.83),(*w,FLOOR+.8)],.05,n=8)
                m.oval('e0a57d',(*w,FLOOR+.8),(.045,.045,.035),8,6)
    m.finish_mesh()
    bell=Surface(None,'Bell','chrome')
    x,y=.0,-4.98
    bell.loft([(FLOOR+.78,.13,.13,y,x+1.42),(FLOOR+.79,.13,.13,y,x+1.42),(FLOOR+.83,.1,.1,y,x+1.42),(FLOOR+.88,.055,.055,y,x+1.42),(FLOOR+.9,.012,.012,y,x+1.42)],'f0c24a',20,2)
    bell.finish_mesh()
    rail=Surface(None,'Rail','satin')
    for a in range(4):
        ca,sa=cos(a*pi/2),sin(a*pi/2)
        for u in (-1,1):
            # A gap on the stage side opens on to the walkway.
            lo,hi=(1.55,7.9) if a==2 else (0,7.9)
            mid,span=(lo+hi)/2*u,hi-lo
            x,y=mid*ca+7.9*sa,mid*sa-7.9*ca
            block(rail,'101a33',(x,y,FLOOR+.48),(span,.12,.96) if a%2==0 else (.12,span,.96),top='6f82b5')
    rail.finish_mesh()

def stands():
    m=Surface(None,'Stands','satin')
    for a in (0,1,3):
        ca,sa=cos(a*pi/2),sin(a*pi/2)
        for r in range(9):
            d=9.6+r*1.02
            h=FLOOR+.3+r*.46
            size=(27+r*1.2,1.02,.46*(r+1)+.2)
            x,y=d*sa,-d*ca
            block(m,'1a2546' if r%2 else '202d55',(x,y,h-size[2]/2+.2),size if a%2==0 else (size[1],size[0],size[2]),top='2b3a68' if r%2 else '334577')
    m.finish_mesh()

def stage():
    m=Surface(None,'Stage','satin')
    block(m,'131c38',(0,15.6,FLOOR+.42),(17,5.6,.84),top='26345f')
    block(m,'1a2546',(0,10.4,FLOOR+.2),(2.7,5.0,.4),top='34467c')
    for k in range(3):block(m,'1a2546',(0,12.95+.28*k-.35,FLOOR+.41+.14*k),(2.7,.3,.16),top='3d5190')
    block(m,'0b1125',(0,18.6,FLOOR+4.2),(21,.4,9.2))
    for s in sides:
        for k in range(5):
            x=s*(2.35+.0*k)
            block(m,'2a3866',(x,17.6-.62*k,FLOOR+2.6-.13*k),(.34,.34,4.2-.26*k))
    for k in range(5):block(m,'2a3866',(0,17.6-.62*k,FLOOR+4.72-.26*k),(5.04,.34,.34))
    for s in sides:
        block(m,'0a0f1f',(s*5.7,17.9,FLOOR+3.7),(5.0,.24,3.0))
    m.finish_mesh()
    neon=Surface(None,'Neon','satin')
    for s in sides:
        for k in range(5):block(neon,['ffc83a','ff7a35','ff3d6e','9b4dff','3f8cff'][k],(s*2.16,17.42-.62*k,FLOOR+2.6-.13*k),(.06,.04,4.0-.26*k))
        block(neon,'3f8cff',(s*1.36,10.4,FLOOR+.41),(.05,5.0,.05))
        block(neon,'ffc83a',(s*8.45,12.79,FLOOR+.8),(.1,.03,.06))
    for k in range(5):block(neon,['ffc83a','ff7a35','ff3d6e','9b4dff','3f8cff'][k],(0,17.42-.62*k,FLOOR+4.54-.26*k),(4.3,.04,.06))
    block(neon,'ffc83a',(0,12.79,FLOOR+.8),(16.9,.03,.05))
    neon.finish_mesh()

def rigging():
    m=Surface(None,'Truss','chrome')
    H=5.5
    def beam(p,q):
        p,q=Vector(p),Vector(q)
        d=(q-p).normalized()
        side=d.cross(Vector((0,0,1)))*.17
        up=Vector((0,0,.17))
        rails=[side+up,side-up,-side-up,-side+up]
        for v in rails:m.sweep('9fa9bf',[tuple(p+v),tuple(q+v)],.026,n=6,steps=1)
        n=round((q-p).length/.55)
        for k in range(n):
            a,b_=p+(q-p)*k/n,p+(q-p)*(k+1)/n
            for i in range(4):
                u,w=rails[i],rails[(i+1)%4]
                m.sweep('7f8aa3',[tuple(a+(u if k%2 else w)),tuple(b_+(w if k%2 else u))],.013,n=4,steps=1)
    e=3.9
    for p,q in [((-e,-e,H),(e,-e,H)),((e,-e,H),(e,e,H)),((e,e,H),(-e,e,H)),((-e,e,H),(-e,-e,H)),((0,-e,H),(0,e,H))]:beam(p,q)
    m.finish_mesh()
    body=Surface(None,'Cans','satin')
    lamp=Surface(None,'Lamps','satin')
    spots=[(x,y) for x in (-3.0,-1,1,3.0) for y in (-e,e)]+[(x,y) for y in (-2.0,0,2.0) for x in (-e,e)]+[(0,-1.7),(0,1.7)]
    for x,y in spots:
        aim=Vector((-x*.75,-y*.75,-H)).normalized()
        p=Vector((x,y,H-.34))
        body.sweep('10141f',[(*(p-aim*.17),.06),(*(p-aim*.13),.12),(*(p+aim*.1),.135),(*(p+aim*.17),.15)],n=14,steps=1)
        lamp.sweep('fff3d0',[(*(p+aim*.165),.135),(*(p+aim*.18),.13)],n=16,steps=1)
    body.finish_mesh();lamp.finish_mesh()

ring();stool();ringside();stands();stage();rigging()
bpy.context.view_layer.update()
print('TRIS',sum(len(f.vertices)-2 for o in bpy.context.scene.objects if o.type=='MESH' for f in o.data.polygons))
bpy.ops.wm.save_as_mainfile(filepath=str(out/'arena.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(out/'arena.glb'),export_vertex_color='ACTIVE',export_animations=False,export_morph=False)
