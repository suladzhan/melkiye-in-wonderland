"""Blender 5.2 • skinned kickboxers, referee, gloves and sixteen rival heads.

Metres, Z up, +Y forward. Overlapping muscle volumes are fused with a voxel
remesh, bound to an armature and exported with neutral colours, so the game
tints skin, shorts and gloves for each fighter without duplicating geometry.
"""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from sculpt import *
from portraits import profile
from mathutils import kdtree
from mathutils.bvhtree import BVHTree
import bpy
import bmesh

V=Vector

def fuse(m,voxel=.012,smooth=4,faces=6000):
    """Union every closed volume collected in a Surface and relax the creases."""
    mesh=bpy.data.meshes.new('raw')
    mesh.from_pydata(m.verts,[],m.faces)
    mesh.update()
    obj=bpy.data.objects.new('raw',mesh)
    bpy.context.scene.collection.objects.link(obj)
    r=obj.modifiers.new('Union','REMESH')
    r.mode='VOXEL'
    r.voxel_size=voxel
    s=obj.modifiers.new('Relax','SMOOTH')
    s.factor=.5
    s.iterations=smooth
    deps=bpy.context.evaluated_depsgraph_get()
    count=len(obj.evaluated_get(deps).data.polygons)*2
    d=obj.modifiers.new('Reduce','DECIMATE')
    d.ratio=min(1,faces/count)
    deps=bpy.context.evaluated_depsgraph_get()
    done=bpy.data.meshes.new_from_object(obj.evaluated_get(deps))
    bpy.data.objects.remove(obj)
    return done

def place(mesh,parent,name,c,finish='satin'):
    mesh.name=name
    obj=bpy.data.objects.new(name,mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.parent=parent
    mesh.polygons.foreach_set('use_smooth',[True]*len(mesh.polygons))
    for old in list(mesh.color_attributes):mesh.color_attributes.remove(old)
    cols=mesh.color_attributes.new(name='Color',type='BYTE_COLOR',domain='POINT')
    values=[]
    for v in mesh.vertices:values+=[*color(c(v.co,v.normal) if callable(c) else c),1.]
    cols.data.foreach_set('color',values)
    mesh.materials.clear()
    mesh.materials.append(paint(finish))
    return obj

# ---------------------------------------------------------------- skeleton
class Build:
    """Proportions shared by the skeleton and the volumes laid over it."""
    def __init__(self,name,**k):
        self.name=name
        self.__dict__.update(dict(hip=.95,spine=1.08,chest=1.25,neck=1.545,head=1.63,shoulder=(.232,1.452),
            upper=.292,fore=.262,thigh=(.112,.925),knee=.505,ankle=.098,wide=1,deep=1,arm=1,leg=1,belly=0,cut=1,neckw=1))
        self.__dict__.update(k)
        self.a=radians(48)
        self.j={'Hips':V((0,0,self.hip)),'Spine':V((0,0,self.spine)),'Chest':V((0,0,self.chest)),
                'Neck':V((0,-.008,self.neck)),'Head':V((0,0,self.head)),'Top':V((0,0,self.head+.28))}
        for s in sides:
            t='L' if s<0 else 'R'
            d=V((s*sin(self.a),0,-cos(self.a)))
            p=V((s*self.shoulder[0],0,self.shoulder[1]))
            self.j['UpperArm'+t]=p
            self.j['Forearm'+t]=p+d*self.upper
            self.j['Hand'+t]=p+d*(self.upper+self.fore)
            self.j['Tip'+t]=p+d*(self.upper+self.fore+.12)
            self.j['Thigh'+t]=V((s*self.thigh[0],0,self.thigh[1]))
            self.j['Shin'+t]=V((s*(self.thigh[0]+.012),.006,self.knee))
            self.j['Foot'+t]=V((s*(self.thigh[0]+.02),-.012,self.ankle))
            self.j['Toe'+t]=V((s*(self.thigh[0]+.02),.15,.03))

def radians(d):return d*pi/180

chain=[('Hips',None,'Spine'),('Spine','Hips','Chest'),('Chest','Spine','Neck'),('Neck','Chest','Head'),('Head','Neck','Top')]
for t in 'LR':
    chain+=[('UpperArm'+t,'Chest','Forearm'+t),('Forearm'+t,'UpperArm'+t,'Hand'+t),('Hand'+t,'Forearm'+t,'Tip'+t),
            ('Thigh'+t,'Hips','Shin'+t),('Shin'+t,'Thigh'+t,'Foot'+t),('Foot'+t,'Shin'+t,'Toe'+t)]

def armature(g):
    data=bpy.data.armatures.new(g.name)
    rig=bpy.data.objects.new(g.name,data)
    bpy.context.scene.collection.objects.link(rig)
    bpy.context.view_layer.objects.active=rig
    bpy.ops.object.mode_set(mode='EDIT')
    for name,parent,end in chain:
        bone=data.edit_bones.new(g.name+'_'+name)
        bone.head=g.j[name]
        bone.tail=g.j[end]
        if parent:bone.parent=data.edit_bones[g.name+'_'+parent]
    bpy.ops.object.mode_set(mode='OBJECT')
    return rig

def bind(rig,skin,clothes,zone=None):
    """Heat weights on the body, then nearest body weights for every garment."""
    bpy.ops.object.select_all(action='DESELECT')
    skin.select_set(True)
    rig.select_set(True)
    bpy.context.view_layer.objects.active=rig
    bpy.ops.object.parent_set(type='ARMATURE_AUTO')
    rows=[{skin.vertex_groups[e.group].name:e.weight for e in v.groups} for v in skin.data.vertices]
    missing=sum(not r for r in rows)
    print('WEIGHTS',rig.name,'verts',len(rows),'unbound',missing)
    assert missing==0,'Bone heat failed on '+rig.name
    tree=kdtree.KDTree(len(rows))
    for i,v in enumerate(skin.data.vertices):tree.insert(v.co,i)
    tree.balance()
    for obj in clothes:
        obj.parent=rig
        for name,_,_ in chain:obj.vertex_groups.new(name=rig.name+'_'+name)
        for v in obj.data.vertices:
            near=tree.find_n(v.co,6)
            total={}
            for _,i,d in near:
                for name,w in rows[i].items():total[name]=total.get(name,0)+w/(d+.01)
            best=sorted(total.items(),key=lambda e:-e[1])[:4]
            scale=sum(w for _,w in best)
            for name,w in best:obj.vertex_groups[name].add([v.index],w/scale,'REPLACE')
        obj.modifiers.new('Armature','ARMATURE').object=rig
    if zone:undercut(skin,clothes,zone)

def undercut(skin,clothes,zone):
    """Remove the body under solid garments, so that it can never show through a fold."""
    skin.data.update()
    # Everything between the hem and the waistband is covered by the shorts.
    inside=[zone[0]<v.co.z<zone[1] and abs(v.co.x)<.33 for v in skin.data.vertices]
    for obj in clothes:
        if not obj.name.endswith('Vest'):continue
        tree=BVHTree.FromPolygons([v.co[:] for v in obj.data.vertices],[p.vertices[:] for p in obj.data.polygons])
        for i,v in enumerate(skin.data.vertices):
            hit,normal,_,_=tree.find_nearest(v.co)
            if (v.co-hit).dot(normal)<-.004:inside[i]=True
    mesh=bmesh.new()
    mesh.from_mesh(skin.data)
    mesh.faces.ensure_lookup_table()
    gone=[f for f in mesh.faces if all(inside[v.index] for v in f.verts)]
    count=len(mesh.faces)
    bmesh.ops.delete(mesh,geom=gone,context='FACES')
    mesh.to_mesh(skin.data)
    mesh.free()
    print('WEIGHTS',skin.name,'faces under clothes removed',len(gone),'of',count)

# ----------------------------------------------------------------- volumes
def trunk(m,g,e=0,neck=True,caps=True,low=-.17):
    k,d=g.wide,g.deep
    H,N=g.hip,g.neck
    def z(t):return H+(N-H)*t
    start=[(z(-.17),.10*k+e,.085*d+e,0),(z(-.1),.162*k+e,.124*d+e,-.004)] if low<-.1 else [(z(low),.168*k+e,.128*d+e,0)]
    m.loft([*start,(z(.03),.172*k+e,.13*d+e,0),
            (z(.2),.15*k+.35*g.belly+e,.114*d+.8*g.belly+e,.006+.45*g.belly),(z(.38),.172*k+.2*g.belly+e,.124*d+.55*g.belly+e,.006+.3*g.belly),
            (z(.58),.208*k+e,.138*d+e,.004),(z(.76),.218*k+e,.136*d+e,0),(z(.88),.176*k+e,.108*d+e,-.012),
            (z(.96),.1*k+e,.08+e,-.014),(z(1.02),.068+e,.066+e,-.01)],'ffffff',28,4)
    c=g.cut
    for s in sides:
        # Trapezius, shoulder cap, chest, side and seat.
        m.sweep('ffffff',[(s*.035,-.03,z(1.05),.045+e),(s*.115*k,-.026,z(.98),.052+e),(s*g.shoulder[0]*.9,-.012,g.shoulder[1]+.03,.05+e)],n=12)
        if caps:m.oval('ffffff',(s*g.shoulder[0]*1.02,-.002,g.shoulder[1]-.008),(.08*g.arm+e,.083*g.arm+e,.094*g.arm+e),16,10,-s*.35)
        if c>.1:
            # Flat chest plates run from the breastbone up towards the armpit.
            m.sweep('ffffff',[(s*.012,.1*d,z(.72),.03+e,.058+e),(s*.07*k,.108*d,z(.70),.033+.006*c+e,.074+e),
                (s*.14*k,.09*d,z(.73),.034+.005*c+e,.072+e),(s*.205*k,.035*d,z(.82),.032+e,.05+e)],n=18,axis=(0,1,0))
        m.oval('ffffff',(s*.15*k,-.03,z(.55)),(.062*k+e,.088*d+e,.15+e),14,10,s*.1)
        if low<-.1:m.oval('ffffff',(s*.08*k,-.07*d,z(-.07)),(.094*k+e,.086*d+e,.1+e),14,10)
        for j in range(3 if c>.3 else 0):
            m.oval('ffffff',(s*.041*k,.113*d-.002*j,z(.52-.112*j)),(.037*k+e,.014+.013*c+e,.03+e),12,8)
    if neck:m.sweep('ffffff',[(0,-.016,g.neck-.07,.083*g.neckw),(0,-.008,g.neck+.02,.074*g.neckw),(0,.002,g.head+.05,.072*g.neckw)],n=18)

def along(a,c,t):return a+(c-a)*t

def arms(m,g,e=0,upper=True,lower=True):
    q=g.arm
    for t,s in [('L',-1),('R',1)]:
        a,c,w=g.j['UpperArm'+t],g.j['Forearm'+t],g.j['Hand'+t]
        if upper:
            m.sweep('ffffff',[(*along(a,c,x),r*q+e) for x,r in [(-.08,.055),(.14,.068),(.42,.062),(.75,.052),(1.02,.049)]],n=16)
            front=along(a,c,.52)
            m.sweep('ffffff',[(p.x,p.y+.026*q,p.z,r*q+e) for p,r in [(along(a,c,.2),.03),(along(a,c,.52),.049),(along(a,c,.86),.026)]],n=14)
            m.sweep('ffffff',[(p.x,p.y-.028*q,p.z,r*q+e) for p,r in [(along(a,c,.16),.03),(along(a,c,.44),.044),(along(a,c,.8),.026)]],n=14)
        if lower:
            m.sweep('ffffff',[(*along(c,w,x),r*q+e) for x,r in [(-.12,.046),(.05,.052),(.27,.057),(.6,.047),(.9,.036),(1.06,.034)]],n=16)

def legs(m,g,e=0,foot=True,shin=True):
    q=g.leg
    for t,s in [('L',-1),('R',1)]:
        a,c,w=g.j['Thigh'+t],g.j['Shin'+t],g.j['Foot'+t]
        m.sweep('ffffff',[(*along(a,c,x),r*q+e) for x,r in [(-.1,.098),(.12,.108),(.42,.1),(.75,.078),(.97,.066)]],n=20)
        m.oval('ffffff',(along(a,c,.44).x+s*.02,.045*q,along(a,c,.44).z),(.062*q+e,.06*q+e,.15*q+e),14,10)
        m.oval('ffffff',(c.x,.028*q,c.z+.004),(.056*q+e,.048*q+e,.06*q+e),14,8)
        if shin:
            m.sweep('ffffff',[(*along(c,w,x),r*q+e) for x,r in [(-.06,.062),(.12,.064),(.34,.063),(.66,.047),(.95,.04),(1.05,.041)]],n=18)
            p=along(c,w,.3)
            m.oval('ffffff',(p.x+s*.006,p.y-.032*q,p.z),(.052*q+e,.05*q+e,.115*q+e),14,10)
        if foot:
            x=w.x
            m.oval('ffffff',(x,-.03,.05),(.044*q,.055*q,.05),14,8)
            m.sweep('ffffff',[(x,-.02,.075,.044*q),(x,.055,.058,.045*q),(x+s*.004,.125,.036,.045*q,.034),(x+s*.004,.165,.028,.042*q,.026)],n=16)
            for j in range(5):
                m.oval('ffffff',(x-s*(.034-.0185*j)*q,.192-.009*j,.022),(.0155 if j else .02,.029,.018),10,6)

skinwhite='ffffff'
def flesh(g):
    """Warm creases and joints. The base stays white so that the game can tint it."""
    def c(p,n):
        f=0
        for t in 'LR':
            for name,r in [('Forearm',.07),('Shin',.075),('UpperArm',.05)]:
                f=max(f,.34*exp(-((p-g.j[name+t]).length/r)**2))
            f=max(f,.5*exp(-((p-g.j['Toe'+t]).length/.07)**2))
        z=(p.z-g.hip)/(g.neck-g.hip)
        if n.y>0 and abs(p.x)<.18:
            f+=.30*exp(-(p.x/.012)**2)*clamp((z-.2)*6)*clamp((.82-z)*8)*g.cut
            f+=.24*exp(-((z-.585)/.022)**2)*clamp((.17-abs(p.x))*14)*g.cut
            for j in range(3):f+=.17*exp(-((z-(.452-.118*j))/.014)**2)*clamp((.075-abs(p.x))*30)*g.cut
        if n.y<0 and abs(p.x)<.05:f+=.3*exp(-(p.x/.016)**2)*clamp((z-.05)*6)*clamp((.95-z)*8)
        return mix(skinwhite,'c8705a',f)
    return c

def shorts(rig,g):
    k,d=g.wide,g.deep
    top=g.hip+.105*(g.neck-g.hip)/.6
    hem=g.knee+.115
    m=Surface(None,'x')
    # The front and seat hang straight, then split into two clear legs.
    split=hem+.5*(g.hip-.12-hem)
    m.loft([(split,.03*k,.05*d,0),(split+.025,.09*k,.105*d,0),(g.hip-.115,.17*k,.143*d,-.006),(g.hip-.07,.192*k,.152*d,-.01),(g.hip+.01,.198*k,.158*d,-.012),
            (top-.01,.172*k+.4*g.belly,.133*d+.8*g.belly,.004+.4*g.belly),(top+.012,.166*k+.4*g.belly,.128*d+.8*g.belly,.004+.4*g.belly)],'ffffff',28,3)
    tubes=[]
    for t,s in [('L',-1),('R',1)]:
        a,c=g.j['Thigh'+t],g.j['Shin'+t]
        tubes.append([(a.x*.92,-.004,a.z+.075,.104*g.leg),(a.x*.98,0,a.z+.02,.124*g.leg),(a.x+s*.008,.002,a.z-.1,.129*g.leg),
                 (a.x+s*.03,.004,(a.z+hem)/2-.02,.13*g.leg),(a.x+s*.045,.004,hem,.13*g.leg)])
        m.sweep('ffffff',tubes[-1],n=26)
    def cloth(p,n):
        if n.z<-.72 and p.z<hem+.02:return '4a4658'
        fold=.05*sin(p.x*95+p.z*38)*clamp((g.hip-p.z)*7)
        return tone('ffffff',.93+fold+.05*clamp((p.z-hem)*4))
    main=place(fuse(m,.012,5,3600),rig,g.name+'Shorts',cloth,'fabric')
    tree=BVHTree.FromObject(main,bpy.context.evaluated_depsgraph_get())
    # Waistband, side panels and hems are one separately tinted garment.
    m=Surface(rig,g.name+'Trim','fabric')
    w,e,y=.172*k+.4*g.belly,.133*d+.8*g.belly,.004+.4*g.belly
    def band(j,q):
        a=TAU*q/48
        z=[-.036,-.03,.026,.032,.026][j]
        r=[.004,.016,.014,.004,-.012][j]
        return (sin(a)*(w+r),y+cos(a)*(e+r),top+z)
    m.grid(5,48,band,lambda j,q:tone('ffffff',.86+.14*(q%2)))
    for (t,s),tube in zip([('L',-1),('R',1)],tubes):
        high,bottom=top-.03,hem+.006
        def panel(j,q):
            z=high+(bottom-high)*j/14
            y=(q/6-.5)*.082
            hit=tree.ray_cast(V((s*.6,y,z)),V((-s,0,0)))[0]
            return (hit.x+s*(.0085 if 0<q<6 else -.004),y,z)
        m.grid(15,7,panel,'ffffff',loop=False,flip=s<0)
        m.ring('ffffff',(tube[-1][0],.004,hem+.012),(tube[-1][3]+.001,tube[-1][3]+.001),.009,30)
        # Elastic ankle supports, as worn in kickboxing.
        f=g.j['Foot'+t]
        m.loft([(f.z-.03,.046*g.leg,.056*g.leg,-.012,f.x),(f.z-.005,.049*g.leg,.055*g.leg,-.013,f.x),(f.z+.05,.049*g.leg,.05*g.leg,-.01,f.x),
                (f.z+.062,.045*g.leg,.045*g.leg,-.01,f.x)],lambda j,q:tone('ffffff',.86 if j%2 else 1),20,3)
    return [main,m.finish_mesh()]

def vest(rig,g):
    """Sleeveless competition top for the four young fighters."""
    k=g.wide
    m=Surface(None,'x')
    trunk(m,g,.0135,False,False,-.04)
    def cloth(p,n):return tone('ffffff',.95+.04*sin(p.z*80+p.x*22))
    top=place(fuse(m,.011,4,3600),rig,g.name+'Vest',cloth,'fabric')
    # Contrast piping is laid on the finished cloth, front to back.
    tree=BVHTree.FromObject(top,bpy.context.evaluated_depsgraph_get())
    m=Surface(rig,g.name+'Piping','fabric')
    for s in sides:
        path=[]
        for j in range(9):
            z=g.hip+.06+(g.shoulder[1]-.09-g.hip-.06)*j/8
            hit=tree.ray_cast(V((s*.6,.012,z)),V((-s,0,0)))[0]
            path.append((hit.x+s*.001,.012,z))
        m.sweep('ffffff',path,.0095,n=8,steps=2)
    return [top,m.finish_mesh()]

def boxer(name,x,**k):
    g=Build(name,**k)
    rig=armature(g)
    m=Surface(None,'x')
    trunk(m,g);arms(m,g);legs(m,g)
    skin=place(fuse(m,.0105,3,9000),rig,name+'Skin',flesh(g))
    clothes=shorts(rig,g)
    if name=='Kid':clothes+=vest(rig,g)
    bind(rig,skin,clothes,(g.knee+.135,g.hip+.105*(g.neck-g.hip)/.6-.015))
    rig.location.x=x
    return rig

def referee(x):
    g=Build('Referee',wide=.94,deep=.98,arm=.9,leg=.95,belly=.022,cut=0)
    rig=armature(g)
    m=Surface(None,'x')
    trunk(m,g);arms(m,g);legs(m,g)
    whole=place(fuse(m,.012,3,4000),rig,'RefereeBody','ffffff')
    m=Surface(None,'x')
    m.sweep('ffffff',[(0,-.016,g.neck-.07,.083),(0,-.008,g.neck+.02,.074),(0,.002,g.head+.05,.072)],n=18)
    arms(m,g,0)
    for t,s in [('L',-1),('R',1)]:
        w=g.j['Hand'+t]
        d=(g.j['Tip'+t]-w).normalized()
        side=V((d.z,0,-d.x))*s
        palm=w+d*.055
        m.sweep('ffffff',[(*(w-d*.02),.033),(*palm,.026,.045),(*(w+d*.095),.022,.044)],n=14,axis=tuple(side))
        for j in range(4):
            q=V((0,(j-1.5)*.0205,0))
            m.sweep('ffffff',[(*(w+d*.09+q),.0125),(*(w+d*.135+q*1.12),.012),(*(w+d*(.166-.006*abs(j-1.4))+q*1.18),.009)],n=8)
        m.sweep('ffffff',[(*(w+d*.03+V((0,.03,0))),.016),(*(w+d*.065+V((0,.066,0))),.014),(*(w+d*.1+V((0,.079,0))),.011)],n=8)
    skin=place(fuse(m,.0085,2,5200),rig,'RefereeSkin',lambda p,n:mix(skinwhite,'e08a72',.12))
    m=Surface(None,'x')
    trunk(m,g,.015,False,True,.09)
    arms(m,g,.018,True,False)
    def shirt(p,n):
        c='f4f8ff'
        if abs(p.x)<.011 and p.y>0:c='cfd9ea'
        if abs(p.x)<.007 and p.y>0 and (p.z*19)%1<.24:c='2b3148'
        return c
    top=place(fuse(m,.012,4,5200),rig,'RefereeShirt',shirt,'fabric')
    m=Surface(None,'x')
    m.loft([(g.hip-.1,.13,.11,0),(g.hip,.192,.155,0),(g.hip+.08,.184,.156,.01),(g.hip+.1,.18,.153,.012)],'ffffff',26,3)
    legs(m,g,.024,False)
    pants=place(fuse(m,.012,4,4200),rig,'RefereeTrousers',lambda p,n:'272d42' if p.z<g.hip+.06 else '10131d','fabric')
    m=Surface(rig,'RefereeDetails','enamel')
    for t,s in [('L',-1),('R',1)]:
        x0=g.j['Foot'+t].x
        m.sweep('12131b',[(x0,-.068,.06,.045),(x0,-.02,.065,.056),(x0,.075,.05,.055,.043),(x0,.17,.04,.05,.032),(x0,.21,.036,.03,.02)],n=18)
        m.sweep('3a3f55',[(x0,-.075,.013,.044,.013),(x0,.07,.013,.055,.013),(x0,.2,.013,.036,.013)],n=12)
        m.sweep('12131b',[(0,.112,1.49,.012),(s*.045,.116,1.495,.029,.014),(s*.066,.113,1.495,.03,.012)],n=10,axis=(0,0,1))
        m.sweep('fbfdff',[(s*.012,.108,1.512,.013),(s*.066,.066,1.535,.02),(s*.086,-.015,1.553,.02),(0,-.088,1.556,.02)],n=8)
    m.oval('12131b',(0,.123,1.494),(.017,.013,.018),10,6)
    m.oval('d8b545',(0,.176,g.hip+.075),(.026,.012,.022),10,6)
    details=m.finish_mesh()
    bind(rig,whole,[skin,top,pants,details])
    bpy.data.objects.remove(whole)
    rig.location.x=x

# ------------------------------------------------------------------ gloves
def glove(s):
    """Hangs from the wrist along -Z, thumb forward, knuckles down."""
    t='L' if s<0 else 'R'
    root=joint(None,'Glove'+t,(0,-3,0))
    m=Surface(None,'x')
    m.sweep('ffffff',[(0,0,.02,.05),(0,0,-.035,.056),(0,.0,-.085,.074,.07),(s*.004,.004,-.145,.087,.083),
                      (s*.002,.006,-.2,.084,.082),(-s*.006,.01,-.243,.062,.066),(-s*.012,.014,-.26,.02,.024)],n=26,steps=4,axis=(1,0,0))
    m.oval('ffffff',(-s*.03,.01,-.186),(.062,.07,.058),16,10)
    m.sweep('ffffff',[(-s*.022,.045,-.055,.028),(-s*.034,.083,-.1,.034),(-s*.04,.09,-.15,.034),(-s*.036,.078,-.187,.026)],n=16,steps=4)
    def leather(p,n):
        seam=exp(-((p.y-.03)/.0045)**2)*clamp((-.05-p.z)*20)*clamp(-n.x*s*2)
        return tone('ffffff',1-.4*seam)
    shell=place(fuse(m,.0072,4,3200),root,'Leather'+t,leather,'enamel')
    m=Surface(root,'Cuff'+t,'fabric')
    m.loft([(-.052,.058,.058,0),(-.044,.064,.063,0),(.015,.058,.057,0),(.052,.056,.055,0),(.058,.05,.049,0),(.05,.044,.043,0)],
           lambda j,k:tone('ffffff',.94),28,3,cap=False)
    m.sweep('ffffff',[(sin(a)*.0635,cos(a)*.0625,-.012) for a in circle(18)],.0085,n=8,steps=2,closed=True)
    # Raised round badge on the back of the hand.
    m.oval('ffffff',(s*.083,.0,-.135),(.012,.033,.033),18,8)
    m.finish_mesh()

# ------------------------------------------------------------------- heads
def gauss(u,v=0):return exp(-u*u-v*v)

def rival(i,o):
    g=dict(w=.2,h=.232,spacing=.40,eye=.178,open=.066,mouth=.34,smile=-.012,nose=.2,wing=.1,jaw=.09,full=-.03,chin=.09,
           brow=.055,angry=.05,thick=1,cheek=.055,skin='e3a57d',hair='33211c',style='short',beard=0,tache=0,lip='b4685c',iris='5a3a26',ear=1)
    g.update(o)
    p=type('Look',(),g)
    root=joint(None,'Rival'+str(i),(i*.8,4,0))
    base=joint(root,'Face'+str(i),(0,.022,.135))
    base.scale=(p.w,p.w*1.02,p.h)
    face=Surface(base,'SculptR'+str(i))
    def half(z):
        a,d,y=profile(z)
        return a+p.full*gauss((z+.565)/.32)+p.jaw*gauss((z+.77)/.17),d,y
    def relief(x,z):
        x=abs(x)
        return (p.cheek*gauss((x-.57)/.25,(z+.24)/.17)-.066*gauss((x-p.spacing)/.25,(z-.01)/.13)
            +.105*gauss(x/.115,(z+.1)/.28)+p.nose*gauss(x/.165,(z+.285)/.105)+p.wing*gauss((x-.15)/.082,(z+.305)/.07)
            +p.brow*gauss((x-.34)/.36,(z-.185)/.085)+.05*gauss(x/.32,(z+.575)/.15)+p.chin*gauss(x/.25,(z+.84)/.13)
            -.03*gauss((x-p.mouth-.03)/.07,(z+.56)/.12)-.03*gauss((x-.68)/.16,(z+.5)/.2)-.02*gauss(x/.035,(z+.43)/.065))
    def depth(x,z):
        r,d,y=half(z)
        f=sqrt(max(0,1-(x/r)**2))
        return y+d*f**.8+relief(x,z)*clamp(3*f)
    def pt(x,z,lift=0):return (x,depth(x,z)+lift,z)
    def beard(x,z,f):
        """Fraction of facial hair, strongest on jaw, chin and upper lip."""
        x=abs(x)
        line=-.36-.28*gauss((x-.35)/.2)+.5*clamp((x-.62)*2.2)
        jaw=clamp((line-z)*9)*clamp((f+.16)*5)
        clear=1-gauss(x/(p.mouth*1.02),(z+.565)/.075)*.95
        chinonly=gauss(x/.24,(z+.84)/.2) if p.beard<0 else 0
        lip=gauss(x/.29,(z+.455)/.042)*p.tache
        return max((jaw*p.beard if p.beard>0 else -p.beard*chinonly)*clear,lip)
    rows,cols=getattr(p,'fine',(66,88))
    angles=[pi*u*(.56+.44*u*u) for u in (2*k/cols-1 for k in range(cols))]
    points=[];paints=[]
    cropped=p.style in ('buzz','fade','mohawk','horseshoe')
    for row in range(rows):
        z=-1+2.24*row/(rows-1)
        r,d,y=half(z)
        for a in angles:
            x,f=sin(a)*r,cos(a)
            hairy=beard(x,z,f)
            grown=.05*clamp((abs(p.beard)-.72)*4)*hairy if p.beard else 0
            dep=(depth(x,z) if f>0 else y+d*f)+(grown+.012*hairy*sin(41*x+67*z))*(1 if f>0 else 0)
            points.append((x*(1+grown*.5),dep,z-grown*.6*clamp((-z-.7)*3)))
            c=mix(p.skin,'c4513f',.17*gauss((abs(x)-.6)/.25,(z+.3)/.19)*max(0,f)+.12*gauss(x/.2,(z+.29)/.1)*max(0,f))
            shadow=.40*gauss((abs(x)-p.spacing)/.27,(z-.03)/.115)+.1*gauss((abs(x)-.13)/.12,(z+.36)/.04)
            shadow+=.18*gauss((abs(x)-.66)/.16,(z+.5)/.19)+.2*gauss((abs(x)-p.mouth-.03)/.05,(z+.56)/.09)
            c=tone(c,(1-.62*shadow*max(0,f))*(1-.2*clamp((-z-.74)*3)-.12*clamp(-f)))
            if hairy>0:c=mix(c,tone(p.hair,.92+.2*sin(53*x+91*z)),min(.96,hairy))
            if cropped:
                ca=cos(a)
                start=.67-.77*clamp((.68-ca)*1.81)-.5*clamp(-ca*1.63)+.035*sin(a*9)*max(0,ca)
                if p.style=='horseshoe' and z>.5:start=9
                c=mix(c,p.hair,clamp((z-start)*9)*(.62 if p.style=='horseshoe' else .82))
            paints.append(c)
    face.grid(rows,cols,lambda j,k:points[j*cols+k],lambda j,k:paints[j*cols+k],cap=True)
    for s in sides:
        q=p.ear
        face.oval(tone(p.skin,.92),(s*.985,-.03,-.13),(.105*q,.11*q,.215*q),16,12,s*.15)
        face.oval(mix(p.skin,'8c3a2e',.5),(s*1.03,.045,-.13),(.05*q,.032,.125*q),12,8,s*.15)
        face.sweep(tone(p.skin,.5),[(*pt(s*x,z,.004),r) for x,z,r in [(.075,-.345,.003),(.115,-.338,.0085),(.155,-.332,.003)]],n=6)
        look(base,i,s,pt,p)
    def features(m,angry,smile,part=0):
        """Brows and lips. part opens the mouth."""
        for s in sides:
            arch=[(.1,.142,.012),(.24,.178,.036),(.44,.214,.039),(.6,.198,.027),(.72,.142,.003)]
            arch=[(x,z+angry*(x-.42),r*p.thick) for x,z,r in arch]
            for l in range(3):
                m.sweep(mix(p.hair,p.skin,.06+.05*l),[(*pt(s*x,z+(l-1)*r*.5,.014),r*.42) for x,z,r in arch],n=6)
        def seam(u):return -.565+smile*u*u*3+.006*cos(u*6)
        def lips(j,k):
            u=k/20-1
            f=(1-u*u)**.7
            z=seam(u)+[-.092*f,-.05*f,-.012*f,0,.012*f,(.05-.014*gauss(u/.15))*f,(.066-.016*gauss(u/.15))*f][j]-part*f*[1,1,1,.5,0,0,0][j]
            return pt(u*p.mouth,z,.006+[0,.036,.022,.006,.02,.024,0][j]*f)
        m.grid(7,41,lips,lambda j,k:mix(tone(p.lip,[.95,1.06,.72,.3,.62,.88,.95][j]),p.skin,.5 if j in (0,6) else .1),loop=False)
    mood=getattr(p,'mood',None)
    if mood:
        # Brows and lips move on their own surface: one shape for every mood.
        m=Surface(base,'Mood'+str(i));features(m,p.angry,p.smile);obj=m.finish_mesh()
        obj.shape_key_add(name='Basis')
        for name,(angry,smile,part) in mood.items():
            q=Surface(None,'x');features(q,angry,smile,part);key=obj.shape_key_add(name=name);key.value=0
            for src,v in zip(q.verts,key.data):v.co=src
    else:features(face,p.angry,p.smile)
    face.finish_mesh()
    getattr(p,'barber',cut)(base,i,p,half)
    return root

def look(base,i,s,pt,p):
    e=Surface(base,'EyesR'+str(i)+('L' if s<0 else 'R'))
    ew,eh=p.eye,p.open
    def bounds(u):
        z=.012*u+.006*(1-u*u)
        f=max(0,1-u*u)**.7
        # The upper lid is pulled down towards the nose in a hard stare.
        return z-eh*.62*f,z+eh*f*(.86+.2*u)
    def cornea(u,z):
        f=max(0,1-u*u-((z-.006)/eh)**2)
        return pt(s*(p.spacing+ew*u),z,.012+.036*f)
    def at(j,k):
        u=k/16-1
        lo,hi=bounds(u)
        return u,lo+(hi-lo)*j/12
    def pigment(j,k):
        u,z=at(j,k)
        dx,dy=(u+.05)*ew,(z-.008)*1.1
        r=sqrt(dx*dx+dy*dy)/.088
        c=mix('120d12',tone(p.iris,1.25-dy*5),clamp((r-.42)*9))
        c=mix(c,'1a1114',clamp((r-.78)*6))
        c=mix(c,'fbf1e2',clamp((r-1)*10))
        c=tone(c,.66+.34*sin(pi*(j/12)**.7))
        return mix(c,'ffffff',1.4*gauss((dx-.03*s)/.017,(dy-.032)/.015))
    e.grid(13,33,lambda j,k:cornea(*at(j,k)),pigment,False,s<0)
    for upper in (0,1):
        path=[]
        for k in range(13):
            u=k/6-1
            path.append((*cornea(u,bounds(u)[upper]),(.017 if upper else .009)*(.4+.6*(1-u*u))))
        e.sweep('2a1a1b' if upper else tone(p.skin,.55),path,n=6,steps=1,axis=(0,0,1))
        if upper:
            e.sweep(tone(p.skin,.7),[(*pt(s*(p.spacing+ew*u),bounds(u)[1]+.038,.008),.004+.007*(1-u*u)) for u in [k/6-1 for k in range(13)]],n=6,steps=1,axis=(0,0,1))
    obj=e.finish_mesh()
    obj.shape_key_add(name='Basis')
    blink=obj.shape_key_add(name='Blink')
    blink.value=0
    for src,v in zip(e.verts,blink.data):
        x,y,z=src
        u=(abs(x)-p.spacing)/ew
        v.co=pt(x,-.022*(1-u*u)+.012*u+.06*z,.012+.16*(y-pt(x,z)[1]))

def cut(base,i,p,half):
    """Barber shop. All styles start from the same hairline."""
    if p.style=='bald' or p.style=='horseshoe':return
    m=Surface(base,'Hair'+str(i),'hair')
    thick={'buzz':.028,'fade':.05,'short':.085,'afro':.13,'mohawk':.022,'curly':.12,'slick':.06,'bun':.05,'long':.09,'spiky':.08}[p.style]
    crown=1.235+thick
    def scalp(a,t,lift=0):
        ca=cos(a)
        front=max(0,ca)
        start=.67-.03*cos(5*a)*front-.77*clamp((.68-ca)*1.81)-(.5 if p.style!='long' else .7)*clamp(-ca*1.63)
        z=start+(crown-start)*t
        r,d,y=profile(min(1.24,(z-.15)*1.09/(crown-.15)+.15))
        if z<0:
            r=max(r,.969-.47*z*z);d=max(d,1-.57*z*z);y=-.125
        f=clamp((z+.62)/.6)
        if z>1.02:f*=clamp((crown-z)/(crown-1.02))**.5
        side=.55 if p.style in ('fade','mohawk') and z<.75 else 1
        radius=(thick*side+lift)*(.62+.38*f)
        return ((r+radius)*sin(a),y+(d+radius)*(ca**.8 if ca>0 else ca),z+lift*t)
    dark=tone(p.hair,.8)
    m.grid(17,56,lambda j,k:scalp(TAU*k/56,j/16,-.05 if j==0 else .006*sin(k*2.4+j)),
           lambda j,k:tone(p.hair,.72+.3*j/16+.09*cos(k*2.7+j*.6)))
    if p.style in ('short','spiky','slick','fade','long','bun'):
        n={'fade':30,'bun':34}.get(p.style,40)
        for k in range(n):
            a=TAU*k/n
            top=cos(a)>-.2
            points=[]
            for j in range(7):
                q=j/6
                t=.97-.95*q
                swirl=.34*(1-q)+.05*sin(q*7+k*13)
                if p.style in ('slick','bun'):swirl=(.7*sin(a))*(1-q)
                x,y,z=scalp(a+swirl,t,.012+.03*sin(q*pi))
                if p.style=='spiky' and top:z+=.12*sin(q*pi)*(.6+.4*sin(k*5))
                points.append((x,y,z,(.016+.05*sin(pi*q)**.6)*(.8+.2*sin(23*k)) if j<6 else .004))
            m.sweep(tone(p.hair,.95+.28*sin(39*k)),points,n=6,steps=2,axis=(cos(a),-sin(a),0))
    if p.style in ('afro','curly'):
        n=230 if p.style=='afro' else 150
        for k in range(n):
            a=2.39996*k
            t=(k+.5)/n
            x,y,z=scalp(a,t**.8,.01)
            r=.118 if p.style=='afro' else .15+.03*sin(k*3)
            m.oval(tone(p.hair,.9+.25*sin(k*7)),(x,y,z),(r,r,r*.8),7,5)
    if p.style=='spiky':
        for k in range(46):
            a=2.39996*k
            x,y,z=scalp(a,.62+.37*(k%13)/12)
            m.sweep(tone(p.hair,1+.3*sin(k)),[(x,y,z-.03,.07),(x*1.02,y+.03,z+.09,.045),(x*1.05,y+.075,z+.2+.04*sin(k),.004)],n=6,steps=2)
    if p.style=='mohawk':
        for k in range(17):
            q=k/16
            a=pi*(.12+.8*q)
            y,z=-.13+1.0*cos(a),.28+1.0*sin(a)
            for s in (-1,0,1):
                m.sweep(tone(p.hair,1+.25*sin(k*3+s)),[(s*.06,y*.96,z*.96,.075),(s*.05,y*1.06,z*1.07+.03,.06),(s*.02,y*1.17-.03,z*1.18+.03,.005)],n=6,steps=2)
    if p.style=='bun':
        m.oval(p.hair,(0,-.62,1.24),(.2,.21,.2),14,10)
        m.ring('d9433b',(0,-.55,1.11),(.13,.13),.035,18)
    if p.style=='long':
        for k in range(15):
            a=pi+(k-7)*.21
            x,y,z=scalp(a,.32,.02)
            m.sweep(tone(p.hair,.95+.25*sin(k*5)),[(x,y,z,.1),(x*1.1,y*1.08,z-.5,.1),(x*1.04,y*1.04,z-.95,.075),(x*.98,y*1.02,z-1.18,.01)],n=7,steps=3)
    if getattr(p,'band',None):
        def strap(j,k):
            a=TAU*k/40
            r,d,y=profile(.5)
            h=[-.075,-.06,.06,.075][j]
            e=thick+[.0,.045,.045,.0][j]
            return ((r+e)*sin(a),y+(d+e)*cos(a),.56-.1*cos(a)*-1+h-.06)
        m.grid(4,40,strap,lambda j,k:p.band if k%4 else tone(p.band,1.5))
        for s in sides:m.sweep(p.band,[(s*.05,-1.22,.36,.05),(s*.13,-1.36,.1,.045),(s*.16,-1.3,-.25,.05,.012)],n=8)
    m.finish_mesh()

# Four beginners, four club champions, four K-1 names and four legends. The
# order matches RIVALS in boxing/roster.js. Faces are playful caricatures.
looks=[
    dict(skin='f0b893',hair='d08a3c',style='curly',full=.05,jaw=.02,angry=-.05,brow=.03,smile=.03,eye=.195,open=.082,nose=.17,ear=1.25,iris='4d7d9c'),
    dict(skin='e8ad86',hair='5b3a25',style='spiky',jaw=.02,full=-.02,angry=0,eye=.19,open=.077,smile=.02,mouth=.36,iris='567a44'),
    dict(skin='f3c09d',hair='b0532a',style='slick',jaw=.03,full=.01,angry=-.03,smile=.025,eye=.19,open=.074,ear=1.3,nose=.23,iris='53799a',tache=.55),
    dict(skin='dc9c74',hair='2a1b18',style='bun',full=.07,jaw=.05,angry=0,smile=.02,eye=.18,open=.07,beard=-.7,nose=.22),
    dict(skin='d99a70',hair='1e1719',style='fade',angry=.06,beard=.42,jaw=.08),
    dict(skin='e9b08b',hair='3b2720',style='mohawk',angry=.08,jaw=.1,smile=-.02,iris='4c7391',beard=.25),
    dict(skin='efb592',hair='a9743b',style='short',angry=.06,jaw=.15,chin=.12,beard=.95,tache=.95,w=.206,iris='4f7c9a'),
    dict(skin='b8754f',hair='17131a',style='curly',angry=.05,jaw=.06,cheek=.07,nose=.21,wing=.12,lip='8f4d45'),
    dict(skin='7c4a33',hair='1a1214',style='bald',angry=.03,jaw=.09,nose=.21,wing=.14,lip='7d443f',brow=.06,tache=.5,ear=.95),
    dict(skin='edb08c',hair='8a6238',style='buzz',angry=.05,jaw=.14,chin=.12,nose=.23,w=.206,iris='5b86a8',beard=.2),
    dict(skin='e5a883',hair='3a2a24',style='short',angry=.1,jaw=.16,chin=.13,brow=.075,w=.21,beard=.5,tache=.4,iris='4d7f9f'),
    dict(skin='a86c49',hair='17121a',style='slick',angry=.06,jaw=.12,full=0,nose=.22,wing=.15,cheek=.065,w=.208,lip='8d4d44',beard=-.8,tache=.5),
    dict(skin='a46a47',hair='15100f',style='afro',angry=0,jaw=.07,nose=.19,wing=.12,smile=.004,eye=.19,open=.072,lip='90514a',brow=.045),
    dict(skin='7a4731',hair='120e10',style='buzz',angry=.1,jaw=.14,chin=.1,nose=.2,wing=.16,w=.212,h=.226,brow=.08,lip='77403a',full=.02),
    dict(skin='c98a62',hair='17131a',style='fade',angry=.08,jaw=.1,chin=.11,nose=.23,w=.198,h=.242,beard=.62,tache=.7),
    dict(skin='b97c50',hair='131018',style='short',angry=.03,jaw=.07,cheek=.08,nose=.17,wing=.13,eye=.17,open=.054,spacing=.41,lip='995547',band='d8a62c'),
    dict(skin='e8b08d',hair='b9bcc6',style='slick',angry=-.02,jaw=.05,full=.03,smile=.012,tache=1.6,ear=1.15,iris='5b7f9b',thick=1.2)  # Referee
]

def bodies():
    boxer('Kid',0,hip=.735,spine=.835,chest=.965,neck=1.215,head=1.285,shoulder=(.192,1.142),upper=.238,fore=.214,
          thigh=(.095,.715),knee=.4,ankle=.09,wide=.9,deep=.93,arm=.88,leg=.9,cut=0,neckw=.92)
    boxer('Lean',2,wide=.93,deep=.95,arm=.92,leg=.93)
    boxer('Strong',4,wide=1.08,deep=1.04,arm=1.16,leg=1.04,shoulder=(.252,1.452),neckw=1.16)
    boxer('Heavy',6,wide=1.18,deep=1.16,arm=1.2,leg=1.14,belly=.05,cut=.25,shoulder=(.264,1.452),neckw=1.22)
    referee(8)
    for s in sides:glove(s)

def heads():
    for i,o in enumerate(looks):rival(i,o)

# Bodies and heads are independent files, so both can be rebuilt at once:
#   blender ... --python tools/boxers.py -- bodies
#   blender ... --python tools/boxers.py -- heads
if __name__=='__main__':
    part=sys.argv[sys.argv.index('--')+1]
    name={'bodies':'boxers','heads':'rivals'}[part]
    {'bodies':bodies,'heads':heads}[part]()
    bpy.context.view_layer.update()
    shade_contacts()
    bpy.ops.wm.save_as_mainfile(filepath=str(out/(name+'.blend')),compress=True)
    bpy.ops.export_scene.gltf(filepath=str(out/(name+'.glb')),export_vertex_color='ACTIVE',export_skins=True,
        export_animations=False,export_morph=True,export_morph_normal=False,export_def_bones=False)
