"""Blender 5.2 • build editable figures and export their pivots and flex weights."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from rides import capybara,table,vanilla,broom
from lowrider import lowrider
from sculpt import b,joint,out,shade_contacts

for i,(name,build) in enumerate([
    ('muhammad',capybara),('aklima',table),('anisa',vanilla),
    ('osman',broom),('arslan_abdulla',lowrider)
]):
    model=joint(None,name,(i*3,0,0))
    build(joint(model,'Ride'+str(i)))

for obj in b.context.scene.objects:
    if obj.type=='EMPTY':
        obj.empty_display_size=.046
    if obj.type=='MESH' and obj.data.shape_keys:
        obj.data.shape_keys.key_blocks['Blink'].value=0
b.context.view_layer.update()
shade_contacts()
b.ops.wm.save_as_mainfile(filepath=str(out/'cast.blend'),compress=True)
b.ops.export_scene.gltf(filepath=str(out/'cast.glb'),export_vertex_color='ACTIVE',export_attributes=True,
                        export_apply=True,export_animations=False,export_morph=True,export_morph_normal=True)
