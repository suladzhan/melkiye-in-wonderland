"""Shared helpers for hard-surface props: chamfered blocks, logs, stones and baked shade."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from sculpt import *
from random import Random
import bpy

rnd=Random(5)
def vary(c,amount=.07):return tone(c,1+(rnd.random()*2-1)*amount)

def frame(center,turn=0,pitch=0,roll=0):
    """Local point to world: roll about Y, pitch about X, turn about Z."""
    cr,sr,cp,sp,ct,st=cos(roll),sin(roll),cos(pitch),sin(pitch),cos(turn),sin(turn)
    def put(p):
        x,y,z=p
        x,z=x*cr+z*sr,z*cr-x*sr
        y,z=y*cp-z*sp,z*cp+y*sp
        return (x*ct-y*st+center[0],x*st+y*ct+center[1],z+center[2])
    return put

def chunk(m,c,center,size,bevel=.035,turn=0,pitch=0,roll=0,top=None,rows=1):
    """Chamfered box with crisp faces. rows splits the sides, so baked shade can fade upwards."""
    h=[v/2 for v in size];e=min(bevel,min(h)*.9);put=frame(center,turn,pitch,roll)
    base=color(c);cap=color(top) if top else base
    def face(points,shade,col=base):
        s=len(m.verts)
        for p in points:m.verts.append(put(p));m.colors.append(tone(col,shade))
        m.faces.append(tuple(range(s,s+len(points))))
    x,y,z=h;a,b_,d=x-e,y-e,z-e
    face([(-a,-b_,z),(a,-b_,z),(a,b_,z),(-a,b_,z)],1.08,cap)
    face([(-a,b_,-z),(a,b_,-z),(a,-b_,-z),(-a,-b_,-z)],.6)
    for k in range(rows):
        lo,hi=-d+2*d*k/rows,-d+2*d*(k+1)/rows
        face([(-a,-y,lo),(a,-y,lo),(a,-y,hi),(-a,-y,hi)],.97);face([(a,y,lo),(-a,y,lo),(-a,y,hi),(a,y,hi)],.97)
        face([(x,-b_,lo),(x,b_,lo),(x,b_,hi),(x,-b_,hi)],.9);face([(-x,b_,lo),(-x,-b_,lo),(-x,-b_,hi),(-x,b_,hi)],.9)
    for s in (1,-1):
        q=1.16 if s>0 else .7;col=cap if s>0 else base
        def edge(p):face(p if s>0 else p[::-1],q,col)
        edge([(-a,-y,s*d),(a,-y,s*d),(a,-b_,s*z),(-a,-b_,s*z)]);edge([(a,y,s*d),(-a,y,s*d),(-a,b_,s*z),(a,b_,s*z)])
        edge([(x,-b_,s*d),(x,b_,s*d),(a,b_,s*z),(a,-b_,s*z)]);edge([(-x,b_,s*d),(-x,-b_,s*d),(-a,-b_,s*z),(-a,b_,s*z)])
    for sx in (1,-1):
        for sy in (1,-1):
            p=[(sx*a,sy*y,-d),(sx*x,sy*b_,-d),(sx*x,sy*b_,d),(sx*a,sy*y,d)]
            face(p if sx*sy<0 else p[::-1],1.06)
            for sz in (1,-1):
                t=[(sx*a,sy*y,sz*d),(sx*x,sy*b_,sz*d),(sx*a,sy*b_,sz*z)]
                face(t if sx*sy*sz<0 else t[::-1],1.1 if sz>0 else .7,cap if sz>0 else base)

def rounded(m,c,center,size,r=.2,n=5,turn=0,tint=None):
    """Smooth pillow with rounded edges for inflatables, sacks and snow."""
    x,y,z=[v/2 for v in size];r=min(r,x,y,z)
    put=frame(center,turn);cols=4*(n+1)
    rows=[]
    for j in range(n+1):
        a=pi/2*j/n;rows.append((-z+r-r*cos(a),r*sin(a)))
    rows+=[(-h,k) for h,k in rows[::-1]]
    def pt(j,k):
        h,k_=rows[j];q,i=divmod(k,n+1)
        a=pi/2*(q+i/n)
        cx=(x-r)*(1 if q in (0,3) else -1);cy=(y-r)*(1 if q in (0,1) else -1)
        f=k_/r if r else 0
        return put((cx*(.0+1*min(1,f*8+.0) if j in (0,len(rows)-1) else 1)+cos(a)*k_,cy*(1 if 0<j<len(rows)-1 else 1)+sin(a)*k_,h))
    m.grid(len(rows),cols,pt,tint or (lambda j,k:tone(c,.78+.3*j/len(rows))),cap=True)

def log(m,a,b_,r,bark='8a5a34',cut='d9a869',n=10):
    va,vb=Vector(a),Vector(b_);d=(vb-va).normalized()
    m.sweep(vary(bark),[tuple(va),tuple(va.lerp(vb,.5)),tuple(vb)],r,n=n,steps=1)
    for p,s in ((va,-1),(vb,1)):
        m.sweep(cut,[tuple(p),tuple(p+d*s*.012)],r*.84,n=n,steps=1)
        m.sweep(tone(cut,.8),[tuple(p+d*s*.01),tuple(p+d*s*.018)],r*.42,n=n,steps=1)

def stone(m,c,center,radii,seed=0,n=12,rows=8,rough=.16):
    r=Random(seed);bumps=[(Vector((r.gauss(0,1),r.gauss(0,1),r.gauss(0,1))).normalized(),r.uniform(-1,1)) for _ in range(9)]
    def pt(j,k):
        a=TAU*k/n;lat=pi*(j/(rows-1)-.5)*.995
        v=Vector((sin(a)*cos(lat),cos(a)*cos(lat),sin(lat)))
        f=1+rough*sum(w*max(0,v.dot(d))**3 for d,w in bumps)
        return (center[0]+v.x*radii[0]*f,center[1]+v.y*radii[1]*f,max(0,center[2]+v.z*radii[2]*f))
    m.grid(rows,n,pt,lambda j,k:tone(c,.74+.36*j/rows),cap=True)

def fir(m,h,r,green,trunk='7a4c2c',snow=None,tiers=5,low=.2):
    m.sweep(trunk,[(0,0,0,.44),(0,0,.35,.34),(0,0,h*(low+.12),.24)],n=10,steps=2)
    for i in range(tiers):
        t=i/tiers;z=h*(low+(.92-low)*t);w=r*(1-t*.8);tall=h*(.34-.12*t)
        def pt(j,k,z=z,w=w,tall=tall,i=i):
            q=j/3;jag=1+(.13 if k%2 else -.06)*(1-q)
            a=TAU*(k+.5*(i%2))/18
            rr=w*(1-q**.82)*jag
            return (sin(a)*rr,cos(a)*rr,z+tall*q-.16*w*(1-q)**2*(1 if k%2 else .4))
        def col(j,k,i=i):
            c=tone(green,.72+.13*j+.06*i)
            return mix(c,snow,.25+.3*j) if snow and (j>0 or k%2) else c
        m.grid(4,18,pt,col,cap=True)

def crown(m,center,r,green,seed=0):
    g=Random(seed)
    for k in range(7):
        a=k*2.4;q=.0 if k==0 else .62
        c=(center[0]+cos(a)*r*q,center[1]+sin(a)*r*q,center[2]+(.4*r if k==0 else g.uniform(-.25,.2)*r))
        stone(m,tone(green,.86+g.random()*.3),c,(r*.72,)*2+(r*.62,),seed*9+k,n=12,rows=8,rough=.2)

def bake(root,ground=True,radius=.9,power=.62,samples=20,skip=()):
    """Vertex occlusion for one prop standing on the ground."""
    from mathutils.bvhtree import BVHTree
    import numpy as np
    bpy.context.view_layer.update()
    objs=[o for o in root.children_recursive if o.type=='MESH']
    pts,polys=[],[]
    for o in objs:
        s=len(pts);w=o.matrix_world
        pts+=[w@v.co for v in o.data.vertices];polys+=[tuple(s+i for i in f.vertices) for f in o.data.polygons]
    if ground:
        s=len(pts);x,y,_=root.matrix_world.translation
        pts+=[Vector((x+a*14,y+b_*14,-.004)) for a,b_ in ((-1,-1),(1,-1),(1,1),(-1,1))];polys.append((s,s+1,s+2,s+3))
    tree=BVHTree.FromPolygons(pts,polys)
    dirs=[Vector((sqrt(1-z*z)*cos(a),sqrt(1-z*z)*sin(a),z)) for j in range(samples) for z,a in [((j+.5)*2/samples-1,j*2.399963)]]
    for o in objs:
        if o.name.endswith(tuple(skip) or '?'):continue  # surfaces that shine by themselves
        w=o.matrix_world;nm=w.to_3x3().inverted().transposed();data=o.data.color_attributes['Color'].data
        # Colours are read and written in one go: one by one takes twenty times longer.
        cols=np.empty(len(data)*4,dtype=np.float32);data.foreach_get('color',cols);cols=cols.reshape(-1,4)
        for v in o.data.vertices:
            n=(nm@v.normal).normalized();p=w@v.co+n*.012;hit=tot=0
            for d in dirs:
                k=n.dot(d)
                if k<.08:continue
                tot+=k;q=tree.ray_cast(p,d,radius)[3]
                if q is not None:hit+=k*(1-q/radius)
            f=1-power*hit/max(tot,1e-6)
            c=cols[v.index];c[0]*=f;c[1]*=f;c[2]*=f*(1+.05*(1-f));c[3]=1
        data.foreach_set('color',cols.ravel())

def prop(name,build,parts=('main',),spot=[0],**kw):
    """Models one prop away from the others. build receives a Surface for every part."""
    root=joint(None,name,((spot[0]%6)*26,(spot[0]//6)*26,0));spot[0]+=1
    finish={'main':'satin','tint':'enamel','soft':'fabric','glow':'satin'}
    surfaces={p:Surface(root,name+'_'+p,finish.get(p,'satin')) for p in parts}
    build(*surfaces.values())
    for s in surfaces.values():s.finish_mesh()
    if kw.get('ao',True):bake(root,**{k:v for k,v in kw.items() if k in ('ground','radius','power','samples','skip')})
    return root

def export(name,folder='paintball'):
    bpy.context.view_layer.update()
    tris={o.name:sum(len(f.vertices)-2 for f in o.data.polygons) for o in bpy.context.scene.objects if o.type=='MESH'}
    print('TRIS',name,sum(tris.values()),sorted(tris.items(),key=lambda p:-p[1])[:6])
    (out/folder).mkdir(exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(out/folder/(name+'.blend')),compress=True)
    bpy.ops.export_scene.gltf(filepath=str(out/folder/(name+'.glb')),export_vertex_color='ACTIVE',export_animations=False,export_morph=False)
