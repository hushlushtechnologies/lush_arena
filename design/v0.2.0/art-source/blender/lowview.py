# lowview.py <name> : the light figure from six sides, r/V0.png to V5.png. The second picture round has another colour
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from studio import *
n=sys.argv[sys.argv.index("--")+1]; sc=bpy.context.scene; m={}
C=dict(skin=(0.55,0.3,0.2),brow=(0.05,0.03,0.02),lash=(0.01,0.01,0.01),eye=(0.7,0.8,0.9),teeth=(0.9,0.9,0.9),hair=(0.2,0.1,0.06),cloth=(0.4,0.4,0.8),glove=(0.15,0.12,0.2),gear=(0.5,0.3,0.15),knit=(0.9,0.6,0.1),prop=(0.8,0.6,0.2),glass=(0.6,0.9,1),shoe=(0.3,0.2,0.15),helm=(0.2,0.7,0.3),band=(0.9,0.9,0.9),hood=(0.2,0.2,0.8))
for o in sc.objects:
    if o.type!="MESH": continue
    o.hide_render=not o.name.startswith("low_")
    if not o.hide_render: l=o["layer"]+("2" if o.get("g") else ""); m.setdefault(l,principled("p"+l,C.get(l,(0.75,0.35,0.25)),0.5)); o.data.materials.clear(); o.data.materials.append(m[l])
def keys(**k):
    for o in sc.objects:
        if o.type=="MESH" and o.data.shape_keys:
            for q in o.data.shape_keys.key_blocks[1:]: q.value=k.get(q.name,0)
studio(sc,16,700,900,True,c=(0,0,0.95)); camera(sc,(-0.5,-5.6,1.1),(0,0,0.95),66); shot(sc,"V0"); studio(sc,16,700,900,True,c=(0,0,0.95)); camera(sc,(2.6,5,1.1),(0,0,0.95),66); shot(sc,"V1")
z=bpy.data.objects["head" if False else "rig"].data.bones["head"].head_local.z+0.16
for i,k in enumerate((dict(),dict(blink=1),dict(smile=1),dict(open=1,smile=1,brow=1))): keys(**k); studio(sc,24,700,900,True,c=(0,0,z)); camera(sc,(-0.35,-2.6,z),(0,0,z),105); shot(sc,"V%d"%(i+2))
