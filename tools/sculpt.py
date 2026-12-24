"""Smooth section lofts and swept profiles, collected by articulation in Blender.
Coordinates are metres, Z up, +Y facing forward. No union between touching parts.
"""
from forms import b, joint, out, mat
from math import sin, cos, pi, sqrt, exp, atan2, acos
from mathutils import Vector
from functools import lru_cache

TAU = pi*2
sides = (-1, 1)

def clamp(x):
    return min(1,max(0,x))

@lru_cache(None)
def rgb(code):
    return tuple((v/255)**2.2 for v in bytes.fromhex(code))

def color(c):
    return rgb(c) if isinstance(c,str) else c

def mix(a,b,t):
    return tuple(x+(y-x)*clamp(t) for x,y in zip(color(a),color(b)))

def tone(c,factor):
    return tuple(min(1,max(0,k*factor)) for k in color(c))

def spline(rows,steps):
    """Cubic interpolation through measured profiles with a clamped endpoint."""
    padded=[rows[0],*rows,rows[-1]]
    for j in range(len(rows)-1):
        for k in range(steps):
            t=k/steps
            yield tuple(b+.5*t*((c-a)+t*((2*a-5*b+4*c-d)+t*(3*(b-c)+d-a)))
                        for a,b,c,d in zip(*padded[j:j+4]))
    yield tuple(rows[-1])

class Surface:
    def __init__(self,parent,name,finish='satin'):
        self.parent,self.name,self.finish=parent,name,finish
        self.verts,self.faces,self.colors=[],[],[]
        self.flex=[]
        self.weight=None

    def grid(self,rows,cols,point,c,loop=True,flip=False,cap=False):
        start=len(self.verts)
        for j in range(rows):
            for k in range(cols):
                v=point(j,k)
                self.verts.append(tuple(v))
                self.colors.append(color(c(j,k) if callable(c) else c))
                if self.weight:self.flex.append(self.weight(v))
                if j:
                    if k==cols-1 and not loop:continue
                    a=start+(j-1)*cols+k
                    d=start+(j-1)*cols+(k+1)%cols
                    face=(a,a+cols,d+cols,d)
                    self.faces.append(face[::-1] if flip else face)
        if cap:
            for r in [0,rows-1]:
                ring=tuple(range(start+r*cols,start+(r+1)*cols))
                self.faces.append(ring[::-1] if bool(r)!=flip else ring)

    def loft(self,rows,c,n=32,steps=3,warp=None,cap=True):
        # Section = height, width radius, depth radius, centre Y [, centre X].
        sections=list(spline(rows,steps))
        def pt(j,k):
            z,w,d,y,*x=sections[j]
            a=TAU*k/n
            p=((x[0] if x else 0)+sin(a)*w,y+cos(a)*d,z)
            return warp(p,a,j/(len(sections)-1)) if warp else p
        self.grid(len(sections),n,pt,c,cap=cap)

    def oval(self,c,center,radii,n=16,m=10,tilt=0):
        def pt(j,k):
            a=TAU*k/n
            lat=pi*(j/m-.5)*.996
            x,y,z=radii[0]*sin(a)*cos(lat),radii[1]*cos(a)*cos(lat),radii[2]*sin(lat)
            return (center[0]+x*cos(tilt)+z*sin(tilt),center[1]+y,center[2]+z*cos(tilt)-x*sin(tilt))
        self.grid(m+1,n,pt,c,cap=True)

    def sweep(self,c,path,radius=None,n=10,steps=3,axis=(1,0,0),closed=False):
        # Parallel transport keeps curved braids, hems and limb cross-sections stable.
        rows=[(*p,radius) for p in path] if radius is not None else path
        if closed: rows=[rows[-1],*rows,rows[0],rows[1]]
        samples=list(spline(rows,steps))
        if closed:samples=samples[steps:-steps]
        pos=[Vector(r[:3]) for r in samples]
        u=Vector(axis)
        frames=[]
        for j,p in enumerate(pos):
            t=(pos[min(j+1,len(pos)-1)]-pos[max(0,j-1)]).normalized()
            u=u-t*u.dot(t)
            if u.length<.0001:u=t.orthogonal()
            u.normalize()
            frames.append((u,t.cross(u)))
        if closed:frames[-1]=frames[0]
        def pt(j,k):
            a=TAU*k/n
            u,v=frames[j]
            return pos[j]+u*(max(.00005,samples[j][3])*cos(a))+v*(max(.00005,samples[j][-1])*sin(a))
        self.grid(len(pos),n,pt,c,flip=True,cap=not closed)

    def ring(self,c,center,radii,width,n=40,axis='z'):
        x,y,z=center
        def pt(j,k):
            a=TAU*j/n
            d=width*cos(TAU*k/8)
            h=width*sin(TAU*k/8)
            u,v=sin(a)*(radii[0]+d),cos(a)*(radii[1]+d)
            if axis=='x':return (x+h,y+u,z+v)
            if axis=='y':return (x+u,y-h,z+v)
            return (x+u,y+v,z+h)
        self.grid(n+1,8,pt,c,flip=True)

    def finish_mesh(self):
        if not self.verts:return
        mesh=b.data.meshes.new(self.name)
        mesh.from_pydata(self.verts,[],self.faces)
        mesh.update()
        obj=b.data.objects.new(self.name,mesh)
        b.context.scene.collection.objects.link(obj)
        obj.parent=self.parent
        mesh.polygons.foreach_set('use_smooth',[True]*len(mesh.polygons))
        if self.flex:
            attr=mesh.attributes.new('_BEND','FLOAT','POINT')
            attr.data.foreach_set('value',self.flex)
        cols=mesh.color_attributes.new(name='Color',type='BYTE_COLOR',domain='POINT')
        cols.data.foreach_set('color',[v for c in self.colors for v in (*c,1.)])
        mesh.materials.append(paint(self.finish))
        return obj

@lru_cache(None)
def paint(finish):
    m=mat('ffffff').copy()
    m.name=finish
    shader=m.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Roughness'].default_value={'satin':.65,'fabric':.81,'enamel':.27,'hair':.52,'chrome':.24}.get(finish,.5)
    shader.inputs['Metallic'].default_value={'chrome':.42,'enamel':.15}.get(finish,0)
    attr=m.node_tree.nodes.new('ShaderNodeVertexColor')
    attr.layer_name='Color'
    m.node_tree.links.new(attr.outputs['Color'],shader.inputs['Base Color'])
    mesh_color=finish=='glass'
    if mesh_color:shader.inputs['Alpha'].default_value=.23
    return m

def circle(n):
    return [k*TAU/n for k in range(n)]

def shade_contacts():
    """Bake short-range ambient occlusion into the coloured vertices at rest.
    Smooth two passes along mesh edges, preserving separate material boundaries.
    """
    from mathutils.bvhtree import BVHTree
    import numpy as np
    objects=[o for o in b.context.scene.objects if o.type=='MESH' and o.active_material.name!='glass']
    points=[];polys=[]
    for obj in objects:
        m=obj.matrix_world
        offset=len(points)
        points.extend(m@v.co for v in obj.data.vertices)
        polys.extend(tuple(offset+k for k in face.vertices) for face in obj.data.polygons)
    tree=BVHTree.FromPolygons(points,polys)
    dirs=[Vector((sqrt(1-z*z)*cos(a),sqrt(1-z*z)*sin(a),z)) for j in range(24)
          for z,a in [(j/12-23/24,j*2.399963)]]
    for obj in objects:
        if obj.name.startswith(('Eyes','Hair','Pony','Braid','WireWheel','Brightwork')):continue
        m=obj.matrix_world
        normals=m.to_3x3().inverted().transposed()
        mesh=obj.data
        radius=.047 if obj.name.startswith('Sculpt') else .104
        count=len(mesh.vertices)
        shades=np.empty(count)
        for vert in mesh.vertices:
            n=(normals@vert.normal).normalized()
            origin=m@vert.co+n*.0011
            total=0
            for direction in dirs:
                dot=n.dot(direction)
                if dot<.14:continue
                distance=tree.ray_cast(origin,direction,radius)[3]
                if distance is not None:total+=dot*(1-distance/radius)
            shades[vert.index]=1-min(.58,total*.106)
        edges=np.empty(len(mesh.edges)*2,dtype=np.int32)
        mesh.edges.foreach_get('vertices',edges)
        near=edges.reshape(-1,2)[:,::-1].ravel()
        taps=np.bincount(edges,minlength=count)
        for _ in range(2):
            shades=(shades*2+np.bincount(edges,weights=shades[near],minlength=count))/(taps+2)
        cols=mesh.color_attributes['Color'].data
        rgba=np.empty(count*4,dtype=np.float32)
        cols.foreach_get('color',rgba)
        rgba.reshape(-1,4)[:,:3]*=shades[:,None]
        cols.foreach_set('color',rgba)
