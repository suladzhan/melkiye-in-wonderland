"""Run with Blender --background --factory-startup --python tools/cast.py"""
import bpy as b
from math import pi, sin, cos
from pathlib import Path
b.ops.wm.read_factory_settings(use_empty=True)
out=Path(__file__).resolve().parents[1]/'assets'
mats={}
def mat(c):
    if c not in mats:
        m=b.data.materials.new(c)
        m.diffuse_color=(*[(v/255)**2.2 for v in bytes.fromhex(c)],1)
        m.use_nodes=True
        shader=m.node_tree.nodes.get("Principled BSDF")
        shader.inputs["Base Color"].default_value=m.diffuse_color
        shader.inputs["Roughness"].default_value=.45
        mats[c]=m
    return mats[c]
def joint(parent,name,pos=(0,0,0)):
    ob=b.data.objects.new(name,None)
    b.context.scene.collection.objects.link(ob)
    ob.parent=parent
    ob.location=pos
    return ob
def shape(p,c,pos,size,kind='ball',rot=(0,0,0)):
    if kind=='box':
        b.ops.mesh.primitive_cube_add()
    elif kind=='cone':
        b.ops.mesh.primitive_cone_add(vertices=24,radius1=.09,radius2=1)
    else:
        b.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=10)
    o=b.context.object
    for v in o.data.vertices:
        for i in range(3): v.co[i]*=size[i]
    if kind=='box':
        bevel=o.modifiers.new('Soft edges','BEVEL')
        bevel.width=min(size)*.72
        bevel.segments=4
        o.modifiers.new('Normals','WEIGHTED_NORMAL')
    else:
        for f in o.data.polygons:f.use_smooth=True
    o.parent=p
    o.location=pos
    o.rotation_euler=rot
    o.data.materials.append(mat(c))
    return o
def ribbon(p,c,points,width):
    d=b.data.curves.new('Piping','CURVE')
    d.dimensions='3D'
    d.bevel_depth=width
    d.bevel_resolution=2
    d.resolution_u=6
    s=d.splines.new('BEZIER')
    s.bezier_points.add(len(points)-1)
    for pt,a in zip(s.bezier_points,points):
        pt.co=a
        pt.handle_left_type=pt.handle_right_type='AUTO'
    o=b.data.objects.new('Trim',d)
    b.context.scene.collection.objects.link(o)
    o.parent=p
    d.materials.append(mat(c))

