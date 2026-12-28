import bpy
keep=["GEO-body_male_stylized","GEO-body_male_stylized.eye.L","GEO-body_male_stylized.eye.R","GEO-body_female_stylized","GEO-body_female_stylized.eye.L","GEO-body_female_stylized.eye.R","GEO-head_stylized","GEO-head_stylized.eye.L","GEO-head_stylized.eye.R"]
objs=[bpy.data.objects[n] for n in keep]
for o in objs:
    o.animation_data_clear(); o.asset_clear()
sc=bpy.data.scenes.new("S")
for o in objs: sc.collection.objects.link(o)
bpy.context.window.scene=sc
for s in list(bpy.data.scenes):
    if s!=sc: bpy.data.scenes.remove(s)
for o in list(bpy.data.objects):
    if o not in objs: bpy.data.objects.remove(o)
for c in list(bpy.data.collections): bpy.data.collections.remove(c)
for o in objs:
    if not o.parent: o.location=(0,0,0)
bpy.ops.outliner.orphans_purge(do_recursive=True)
bpy.ops.wm.save_as_mainfile(filepath=bpy.path.abspath("//slim.blend"),compress=True)
from collections import Counter
from mathutils import Vector
for n in ("GEO-body_male_stylized","GEO-head_stylized"):
    o=bpy.data.objects[n]; me=o.data; fs=me.attributes[".sculpt_face_set"].data; d={}
    for p in me.polygons: d.setdefault(fs[p.index].value,[]).append(p.center)
    print(n, len(me.vertices), [ (x.name,x.domain,x.data_type) for x in me.attributes], [u.name for u in me.uv_layers])
    for k,v in sorted(d.items(),key=lambda x:-max(c.z for c in x[1])):
        print("  set",k,len(v),"x %.2f..%.2f y %.2f..%.2f z %.3f..%.3f"%(min(c.x for c in v),max(c.x for c in v),min(c.y for c in v),max(c.y for c in v),min(c.z for c in v),max(c.z for c in v)))
    for c in o.children: print("  child",c.name,[round(x,4) for x in c.matrix_world.translation],[round(x,3) for x in c.dimensions])
