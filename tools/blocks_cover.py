"""Blender 5.2 • menu artwork for the block puzzle, rendered with transparency.

    blender --background --factory-startup --python-exit-code 1 --python tools/blocks_cover.py
"""
import bpy
from math import radians
from pathlib import Path

bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
root=Path(__file__).resolve().parents[1]
paints={'r':'f2453d','o':'ff8f1f','y':'ffc81f','g':'35c257','c':'22b8ee','b':'3b6cf6','p':'a34ff0'}

def gloss(code):
    m=bpy.data.materials.new(code)
    m.use_nodes=True
    s=m.node_tree.nodes['Principled BSDF']
    s.inputs['Base Color'].default_value=(*[(v/255)**2.2 for v in bytes.fromhex(code)],1)
    s.inputs['Roughness'].default_value=.24
    s.inputs['Coat Weight'].default_value=.6
    s.inputs['Coat Roughness'].default_value=.12
    return m
mats={k:gloss(v) for k,v in paints.items()}
mats['base']=gloss('1d2f7d')

def cube(c,x,y,z,sx=.485,sy=.485,sz=.485,bevel=.105):
    bpy.ops.mesh.primitive_cube_add(size=1,location=(x,y,z))
    o=bpy.context.object
    o.scale=(sx*2,sy*2,sz*2)
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    b=o.modifiers.new('b','BEVEL');b.width=bevel;b.segments=5
    bpy.ops.object.shade_smooth()
    o.modifiers.new('n','WEIGHTED_NORMAL')
    o.data.materials.append(mats[c])
    return o

def shape(c,cells,at,turn=(0,0,0)):
    pivot=bpy.data.objects.new('pivot',None)
    scene.collection.objects.link(pivot)
    n=len(cells);mx=sum(p[0] for p in cells)/n;mz=sum(p[1] for p in cells)/n
    for x,z in cells:cube(c,x-mx,0,z-mz).parent=pivot
    pivot.location=at
    pivot.rotation_euler=[radians(v) for v in turn]

# A small board standing upright, half filled, and three shapes flying towards it.
cube('base',2.5,.42,1.5,3.18,.16,2.2,.16)
rows=['ggb.pp','gg.byy','rrroy.','.ccooo'][::-1]
for z,row in enumerate(rows):
    for x,c in enumerate(row):
        if c!='.':cube(c,x,0,z)
shape('y',[(0,0),(1,0),(2,0),(1,1)],(-.35,-1.9,4.05),(10,-18,14))
shape('r',[(0,0),(0,1),(0,2),(1,0)],(5.55,-1.7,3.75),(6,16,-16))
shape('c',[(0,0),(1,0),(0,1),(1,1)],(4.95,-2.5,.15),(8,-12,-18))

def light(kind,at,energy,size,color=(1,1,1)):
    d=bpy.data.lights.new('l',kind);d.energy=energy;d.color=color
    if kind=='AREA':d.size=size
    o=bpy.data.objects.new('l',d);scene.collection.objects.link(o)
    o.location=at
    from mathutils import Vector
    o.rotation_euler=(Vector((2.5,0,1.8))-Vector(at)).to_track_quat('-Z','Y').to_euler()
light('AREA',(-4,-8,9),1500,5,(1,.95,.86));light('AREA',(10,-6,4),700,5,(.8,.9,1));light('AREA',(3,5,8),900,4)
world=bpy.data.worlds.new('w');scene.world=world;world.use_nodes=True
world.node_tree.nodes['Background'].inputs[0].default_value=(.75,.85,1,1)
world.node_tree.nodes['Background'].inputs[1].default_value=.55

cam=bpy.data.cameras.new('c');cam.lens=55
o=bpy.data.objects.new('c',cam);scene.collection.objects.link(o)
from mathutils import Vector
o.location=(-1.4,-15.6,5.6)
o.rotation_euler=(Vector((2.6,0,1.98))-o.location).to_track_quat('-Z','Y').to_euler()
scene.camera=o
scene.render.engine='CYCLES'
scene.cycles.samples=24
scene.cycles.use_denoising=True
scene.render.film_transparent=True
scene.view_settings.view_transform='Standard'
scene.render.resolution_x,scene.render.resolution_y=720,560
scene.render.image_settings.file_format='WEBP'
scene.render.image_settings.color_mode='RGBA'
scene.render.image_settings.quality=90
scene.render.filepath=str(root/'assets/blocks-cover.webp')
bpy.ops.render.render(write_still=True)
