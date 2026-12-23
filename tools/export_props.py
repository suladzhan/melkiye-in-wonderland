from forms import *
def export_props(stem):
    # Bake static colors into one vertex-colored mesh per world.
    b.ops.wm.save_as_mainfile(filepath=str(out/(stem+'.blend')),compress=True)
    for root in [o for o in b.context.scene.objects if not o.parent]:
        b.ops.object.select_all(action='DESELECT')
        for obj in root.children:
            obj.select_set(True)
            b.context.view_layer.objects.active=obj
        for part in root.children:
            if part.type=='CURVE':
                part.data.bevel_resolution=0
                part.data.resolution_u=2
            if part.type=='MESH':
                for mod in part.modifiers:
                    if mod.type=='BEVEL':mod.segments=1
                if part.data.name.startswith('Sphere'):
                    dec=part.modifiers.new('Distance','DECIMATE')
                    dec.ratio=.20
        b.ops.object.convert(target='MESH')
        b.ops.object.join()
        obj=b.context.object
        mesh=obj.data
        colors=mesh.color_attributes.new(name='Color',type='BYTE_COLOR',domain='CORNER')
        for poly in mesh.polygons:
            color=mesh.materials[poly.material_index].diffuse_color
            for loop in poly.loop_indices:colors.data[loop].color=color
        mesh.materials.clear()
        mesh.materials.append(mat('ffffff'))
    b.ops.export_scene.gltf(filepath=str(out/(stem+'.glb')),export_vertex_color='ACTIVE',export_animations=False)
    
    