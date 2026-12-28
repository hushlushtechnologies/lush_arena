# zoom.py "camera x,y,z,target height,lens" : one close-up of the opened file, r/Z0.png
import sys,os; sys.path.insert(0,os.getcwd())
from studio import *
a=sys.argv[sys.argv.index("--")+1:]; sc=bpy.context.scene; m={}
C=dict(skin=(0.55,0.3,0.2),brow=(0.05,0.03,0.02),lash=(0.01,0.01,0.01),eye=(0.7,0.8,0.9),hair=(0.2,0.1,0.06),cloth=(0.4,0.4,0.8),glove=(0.15,0.12,0.2),gear=(0.5,0.3,0.15),knit=(0.9,0.6,0.1),prop=(0.8,0.6,0.2),shoe=(0.3,0.2,0.15),helm=(0.2,0.7,0.3),band=(0.9,0.9,0.9),hood=(0.2,0.2,0.8))
for o in sc.objects:
    if o.type!="MESH": continue
    o.hide_render=not o.name.startswith("low_")
    if not o.hide_render: l=o["layer"]+("2" if o.get("g") else ""); m.setdefault(l,principled("p"+l,C.get(l,(0.75,0.35,0.25)),0.5)); o.data.materials.clear(); o.data.materials.append(m[l])
for i,v in enumerate(a): x,y,z,tz,lens=[float(q) for q in v.split(",")]; studio(sc,16,600,600,True,c=(0,0,tz)); camera(sc,(x,y,z),(0,0,tz),lens); shot(sc,"Z%d"%i)
