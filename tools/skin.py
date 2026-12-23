"""Fuse the sculpt volumes, then bake the original colour at the nearest surface."""
import bpy as b
from mathutils.bvhtree import BVHTree
from forms import mat

def weld_body(ride,i,before):
    torso=b.data.objects['Torso'+str(i)]
    arms=[b.data.objects['Arm'+str(i)+letter] for letter in ['L','R']]
    selected=[]
    for o in b.context.scene.objects:
        if o.name in before or o.type!='MESH':continue
        if o.parent not in [ride,torso,*arms]:continue
        if o.name.startswith(('Pleats','Cloak','Wave','Cone')):continue
        if o.parent==torso and o.name.startswith('Cube'):continue
        if o.parent==torso and o.location.y>.1 and i in (2,3):continue
        selected.append(o)
    b.ops.object.select_all(action='DESELECT')
    b.context.view_layer.update()
    for o in selected:
        o.select_set(True)
        m=o.matrix_world.copy()
        o.parent=ride
        o.matrix_world=m
    b.context.view_layer.objects.active=selected[0]
    b.ops.object.convert(target='MESH')
    b.ops.object.join()
    shell=b.context.object
    shell.name='Body'+str(i)
    b.ops.object.transform_apply(location=True,rotation=True,scale=True)
    mesh=shell.data
    tree=BVHTree.FromPolygons([v.co for v in mesh.vertices],[poly.vertices[:] for poly in mesh.polygons])
    palette=[mesh.materials[poly.material_index].diffuse_color[:] for poly in mesh.polygons]
    mesh.remesh_voxel_size=.0105
    b.ops.object.voxel_remesh()
    smooth=shell.modifiers.new('Soften','SMOOTH')
    smooth.factor=.86
    smooth.iterations=5
    dec=shell.modifiers.new('Reduce','DECIMATE')
    dec.ratio=.105
    b.ops.object.convert(target='MESH')
    mesh=shell.data
    mesh.materials.clear()
    colors=mesh.color_attributes.new(name='Color',type='BYTE_COLOR',domain='POINT')
    for v in mesh.vertices:
        colors.data[v.index].color=palette[tree.find_nearest(v.co)[2]]
    for poly in mesh.polygons:poly.use_smooth=True
    material=mat('ffffff').copy()
    material.name='Fabric'+str(i)
    attr=material.node_tree.nodes.new('ShaderNodeVertexColor')
    attr.layer_name='Color'
    material.node_tree.links.new(attr.outputs['Color'],material.node_tree.nodes.get("Principled BSDF").inputs['Base Color'])
    mesh.materials.append(material)
    print(shell.name,len(mesh.vertices),'verts')

