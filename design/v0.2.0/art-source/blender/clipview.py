# clipview.py <name> clip:frame ...   a picture of single moments, to judge the poses
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from studio import *
a=sys.argv[sys.argv.index("--")+1:]; n=a[0]; sc=bpy.context.scene; A=bpy.data.objects["rig"]; m={}
C=dict(skin=(0.55,0.3,0.2),brow=(0.05,0.03,0.02),lash=(0.01,0.01,0.01),eye=(0.7,0.8,0.9),teeth=(0.9,0.9,0.9),hair=(0.2,0.1,0.06),cloth=(0.4,0.4,0.8),glove=(0.15,0.12,0.2),gear=(0.5,0.3,0.15),knit=(0.9,0.6,0.1),prop=(0.8,0.6,0.2),glass=(0.6,0.9,1),shoe=(0.3,0.2,0.15),helm=(0.2,0.7,0.3),band=(0.9,0.9,0.9),hood=(0.2,0.2,0.8),mouth=(0.2,0.02,0.03))
with bpy.data.libraries.load(os.path.join(HERE,n+"_clips.blend")) as (s,d): d.actions=s.actions
for o in list(sc.objects):
    if o.type!="MESH": continue
    if not o.name.startswith("low_"): bpy.data.objects.remove(o); continue
    l=o["layer"]; m.setdefault(l,principled("p"+l,C.get(l,(0.5,0.5,0.5)),0.5)); o.data.materials.clear(); o.data.materials.append(m[l]); q=o.modifiers.new("a","ARMATURE"); q.object=A
A.animation_data_create(); fl=bpy.data.meshes.new("fl"); fl.from_pydata([(-3,-3,0),(3,-3,0),(3,3,0),(-3,3,0)],[],[(0,1,2,3)]); fo=bpy.data.objects.new("fl",fl); sc.collection.objects.link(fo); fl.materials.append(principled("fl",(0.72,0.72,0.95),0.8)); az=float(os.environ.get("AZ","20")); z=float(os.environ.get("CZ","1.0")); cx=float(os.environ.get("CX","0"))
studio(sc,12,460,620,False,c=(0,0,z)); r=math.radians(az); camera(sc,(cx+math.sin(r)*-5.6,-math.cos(r)*5.6,z+0.25*(z==1.0)),(cx,0,z),float(os.environ.get("LENS","62")))
for i,s in enumerate(a[1:]):
    c,f=s.split(":"); act=next(x for x in d.actions if x.name.split(".")[0]==c); A.animation_data.action=act
    if act.slots: A.animation_data.action_slot=act.slots[0]
    sc.frame_set(int(f)); shot(sc,"K%d"%i)
