"""Fatima's portrait and lower-detail match model share the same proportions."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from portraits import head, subjects
from sculpt import *

def model(detail):
    root=head(None,7)
    root.name='FatimaPortrait' if detail else 'FatimaMatch'
    root.location=(0,0,0)
    hair=subjects[7][-1]
    tie=Surface(root,'Tie','fabric')
    tie.oval('153854',(.68,-.91,.45),(.26,.187,.22))
    tie.oval('2ed0bd',(.77,-.98,.45),(.244,.134,.193))
    tie.finish_mesh()
    tail=Surface(joint(root,'Tail7',(.77,-.98,.45)),'Pony','hair')
    curve=list(spline([(0,0,0),(.39,-.078,-.08),(.63,.04,-.52),
        (.58,.33,-1.08),(.68,.36,-1.65),(.54,.17,-2.18),(.61,.26,-2.82)],4))
    for k,a in enumerate(circle(40)):
        path=[]
        for j,(x,y,z) in enumerate(curve):
            t=j/(len(curve)-1)
            width=(.156+.114*sin(pi*t))*(1-.65*t**3)
            phase=a+.51*sin(8*t)
            path.append((x+width*cos(phase)*min(1,6*t),
                y+width*sin(phase),z+width*cos(phase)*max(0,1-6*t)+t**4*.17*sin(k*11),
                (.084+.047*sin(pi*t))*(1-t**4)+.002))
        tail.sweep(tone(hair,1.08+.47*sin(23*k)),path,n=7,steps=1)
    tail.finish_mesh()
    # Transparent, drilled lenses. Only the bridge and temples are metal.
    lens=Surface(root,'Lenses','glass')
    metal=Surface(root,'Mounts','chrome')
    metal.sweep('816e59',[(-.165,1.014,.008),(-.115,1.036,.066),
        (0,1.056,.092),(.115,1.036,.066),(.165,1.014,.008)],.016,n=8)
    for s in sides:
        def edge(a):
            u,v=sin(a),cos(a)
            x=.48+.363*u*(1+.13*v)
            return (s*x,1.042-.174*x*x,.223*v-.02+.023*u)
        def surface(j,k):
            x,y,z=edge(TAU*k/40)
            f=(j+.001)/5.001
            return (s*.48*(1-f)+x*f,1.028*(1-f)+y*f,z*f-.02*(1-f))
        lens.grid(6,40,surface,'dbf9ff',flip=s>0)
        lens.sweep('add5eb',[edge(a) for a in circle(40)],.011,n=5,steps=1,closed=True)
        metal.sweep('7c695c',[(s*.776,.938,.043),(s*.94,.856,.052),
            (s*1.032,.526,.037),(s*1.06,.079,-.012),(s*1.064,-.124,-.115)],.019,n=7)
        for x in (.154,.788):
            metal.oval('b9c9d7',(s*x,1.044-.174*x*x,.028),(.03,.025,.025),8,5)
        metal.sweep('e8fcff',[edge(a*s) for a in [.48,.68,.92]],.009,n=5)
    lens.finish_mesh()
    metal.finish_mesh()
    if not detail:
        for obj in root.children_recursive:
            if obj.type!='MESH':continue
            if obj.data.shape_keys:obj.shape_key_clear()
            b.context.view_layer.objects.active=obj
            mod=obj.modifiers.new('Distance','DECIMATE')
            mod.ratio=.24 if obj.name.startswith(('Lenses','Mounts','Eyes')) else .044
            b.ops.object.modifier_apply(modifier=mod.name)
            obj.data.validate()
            obj.data.update()

model(True)
model(False)
b.ops.export_scene.gltf(filepath=str(out/'fatima.glb'),export_vertex_color='ACTIVE',export_animations=False)
