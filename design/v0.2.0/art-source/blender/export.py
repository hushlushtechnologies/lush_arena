# export.py <name> <id> : joins the light figure, adds pictures and movements, writes ../../public-website/models/<id>.glb
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from hero import *
a=sys.argv[sys.argv.index("--")+1:]; n,oid=a[0],a[1]; sc=bpy.context.scene; O=bpy.data.objects; A=O["rig"]; low=[O[x] for x in sc["low"]]; lay={o.name:o["layer"] for o in low}; BK=os.path.join(HERE,"r","bk"); QUAL=0
if n=="pixel":
    from coat import hang; hang(low,co); import bmesh; t=O["low_top"]; B=bmesh.new(); B.from_mesh(t.data)      # the jumper is left out where the coat always covers it, or it comes through under a raised arm
    bmesh.ops.delete(B,geom=[f for f in B.faces if f.calc_center_median().z<1.36 and (abs(f.calc_center_median().x)>0.108 or f.calc_center_median().y>-0.065)],context="FACES"); B.to_mesh(t.data); B.free()
def only(L,act=None):
    for x in bpy.context.selected_objects: x.select_set(False)
    for x in L: x.select_set(True)
    bpy.context.view_layer.objects.active=act or L[0]
def joinall(L,nm,act=None): only(L,act); (len(L)>1 and bpy.ops.object.join()); o=bpy.context.view_layer.objects.active; o.name=nm; o.data.name=nm; return o
# ---------------------------------------------------------------- one material for everything, one for glass
m=bpy.data.materials.new(oid); m.use_nodes=True; nt=m.node_tree; b=next(x for x in nt.nodes if x.type=="BSDF_PRINCIPLED"); L=nt.links
def img(k,data=True): i=bpy.data.images.load(os.path.join(BK,n+"_"+k+".png")); i.name=oid+"_"+k; i.colorspace_settings.name="Non-Color" if data else "sRGB"; t=nt.nodes.new("ShaderNodeTexImage"); t.image=i; return t
c=img("col",False); L.new(c.outputs[0],b.inputs["Base Color"]); r=img("orm"); s=nt.nodes.new("ShaderNodeSeparateColor"); L.new(r.outputs[0],s.inputs[0]); L.new(s.outputs[1],b.inputs["Roughness"]); L.new(s.outputs[2],b.inputs["Metallic"]); q=img("nrm"); nm=nt.nodes.new("ShaderNodeNormalMap"); L.new(q.outputs[0],nm.inputs["Color"]); L.new(nm.outputs[0],b.inputs["Normal"]); g=img("glow",False); L.new(g.outputs[0],b.inputs["Emission Color"]); b.inputs["Emission Strength"].default_value=sc["glowmax"]
gt=bpy.data.node_groups.new("glTF Material Output","ShaderNodeTree"); gt.interface.new_socket("Occlusion",in_out="INPUT",socket_type="NodeSocketFloat"); gn=nt.nodes.new("ShaderNodeGroup"); gn.node_tree=gt; L.new(s.outputs[0],gn.inputs["Occlusion"])
GL=dict(rayan=((1.0,0.93,0.76),0.20),nova=((0.35,0.85,1.0),0.26),pixel=((0.93,0.95,1.0),0.14)); gm=None
if n in GL: gm=principled(oid+"_glass",GL[n][0],0.06); gm.node_tree.nodes; x=next(x for x in gm.node_tree.nodes if x.type=="BSDF_PRINCIPLED"); x.inputs["Alpha"].default_value=GL[n][1]; gm.surface_render_method="BLENDED"; gm.use_backface_culling=True
m.use_backface_culling=False
for o in low:
    o.data.materials.clear(); o.data.materials.append(gm if lay[o.name]=="glass" else m); o.data.polygons.foreach_set("material_index",[0]*len(o.data.polygons)); o.modifiers.clear(); o.parent=None
    while len(o.data.uv_layers)>1: o.data.uv_layers.remove(next(u for u in o.data.uv_layers if u.name!="atlas"))
    for k in [t.name for t in o.data.attributes if not t.is_internal and not t.is_required and t.domain in("POINT","CORNER","FACE","EDGE") and t.name not in("atlas","sharp_face","material_index") and t.name!="position"]:
        try: o.data.attributes.remove(o.data.attributes[k])
        except Exception: pass
# the inside of the mouth waits behind the lips and only comes out for laughing
k_=sc["fig"][0]
for o in low:
    if lay[o.name] in("mouth","tongue"):
        kb=o.data.shape_keys.key_blocks; q=np.empty(len(o.data.vertices)*3); kb["open"].data.foreach_get("co",q); q=q.reshape(-1,3); c=q.mean(0)
        if lay[o.name]=="mouth": t_=q[:,2].max(); q[:,2]=t_+(q[:,2]-t_)*1.22      # down to the lower lip
        kb["open"].data.foreach_set("co",q.astype(np.float32).ravel()); z=(c+(q-c)*np.array([0.50,0.55,0.35])+np.array([0,0.016,0.024])*k_).astype(np.float32); kb[0].data.foreach_set("co",z.ravel()); o.data.vertices.foreach_set("co",z.ravel())
        w=kb.get("smile") or o.shape_key_add(name="smile",from_mix=False); w.data.foreach_set("co",(z+(q-c)*np.array([0.34,0,0.10])).astype(np.float32).ravel()); w.value=0  # a wide smile needs a wider mouth behind it
# the coloured ring shows in its true size, and a small light sits on each eye (it closes with the lid)
ex,ey,ez,er=sc["fig"][4:8]; gl=[]
for o in low:
    if lay[o.name]!="eye": continue
    V=co(o); sx=np.sign(V[:,0].mean()); c=np.array([sx*ex,ey,ez]); q=(V-c)/er; r=np.hypot(q[:,0],q[:,2]); fr=q[:,1]<0; u=o.data.uv_layers["atlas"]; vi=np.empty(len(o.data.loops),dtype=np.int32); o.data.loops.foreach_get("vertex_index",vi); uv=np.empty(len(vi)*2); u.data.foreach_get("uv",uv); uv=uv.reshape(-1,2); near_=np.argsort(np.where(fr,r,9)[vi])[:4]; m=uv[near_].mean(0); w=np.where(fr[vi],1-smoothstep(0.42,0.86,r[vi]),0); uv=m+(uv-m)*(1+0.20*w)[:,None]; u.data.foreach_set("uv",uv.astype(np.float32).ravel())
    B_=BVHTree.FromPolygons([tuple(p) for p in V],[tuple(p.vertices) for p in o.data.polygons])
    for dx,dz,sz in ((0.17,0.25,0.115),(-0.20,-0.17,0.055)):
        vs=[];kb=len(gl) and sum(len(v) for v,_ in gl)
        for i in range(13):
            a=i/12*2*math.pi; x,z=(dx,dz) if i==12 else (dx+sz*math.cos(a),dz+sz*1.1*math.sin(a)); h=B_.ray_cast(Vector(c+np.array([x*er,-er*2,z*er])),Vector((0,1,0))); vs.append(h[0]+Vector((0,-0.0006,0)))
        gl.append((vs,[(12,(i+1)%12,i) for i in range(12)]))
VV=[];FF=[]
for vs,fs in gl: k0=len(VV); VV+=[tuple(v) for v in vs]; FF+=[tuple(i+k0 for i in f_) for f_ in fs]
glint=mesh("glint",VV,FF); bm_=bpy.data.materials.new(oid+"_light"); bm_.use_nodes=True; x=next(x for x in bm_.node_tree.nodes if x.type=="BSDF_PRINCIPLED"); x.inputs["Base Color"].default_value=(1,1,1,1); x.inputs["Emission Color"].default_value=(1,1,1,1); x.inputs["Emission Strength"].default_value=1.0; glint.data.materials.clear(); glint.data.materials.append(bm_); g=glint.vertex_groups.new(name="head"); g.add(list(range(len(VV))),1,"REPLACE"); glint.shape_key_add(name="Basis"); kb=glint.shape_key_add(name="blink"); P_=np.array(VV); kb.data.foreach_set("co",(P_+np.array([0,er*0.35,-er*0.2])).astype(np.float32).ravel()); kb.value=0
# hands do not need the face shapes
sk=next(o for o in low if lay[o.name]=="skin"); import bmesh; D=np.zeros(len(sk.data.vertices)); base=np.empty(len(D)*3); sk.data.shape_keys.key_blocks[0].data.foreach_get("co",base)
for kb in sk.data.shape_keys.key_blocks[1:]: q=np.empty(len(D)*3); kb.data.foreach_get("co",q); D=np.maximum(D,np.linalg.norm((q-base).reshape(-1,3),axis=1))
nb=[[] for _ in D]
for x,y in sk.data.edge_keys: nb[x].append(y); nb[y].append(x)
c_=-np.ones(len(D),int); k=0
for s0 in range(len(D)):
    if c_[s0]>=0: continue
    st=[s0]; c_[s0]=k
    while st:
        x=st.pop()
        for y in nb[x]:
            if c_[y]<0: c_[y]=k; st.append(y)
    k+=1
alive=np.isin(c_,np.unique(c_[D>1e-5])); hands=sk.copy(); hands.data=sk.data.copy(); sc.collection.objects.link(hands); hands.shape_key_clear() if hands.data.shape_keys else None
def cut(o,kill):
    bm=bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table(); bmesh.ops.delete(bm,geom=[bm.verts[i] for i in np.where(kill)[0]],context="VERTS"); bm.to_mesh(o.data); bm.free()
cut(hands,alive); cut(sk,~alive)
for o in [o for o in low if lay[o.name]=="teeth"]: low.remove(o); bpy.data.objects.remove(o)  # half hidden by the lip from some sides, it looked like a missing tooth
FACE=("brow","lash","mouth","tongue"); face=joinall([sk]+[o for o in low if lay[o.name] in FACE],"face",sk); rest=[o for o in list(sc.objects) if o.type=="MESH" and o not in(face,glint)]; glass=[o for o in rest if lay.get(o.name)=="glass"]; body=joinall([o for o in rest if o not in glass],"body"); parts=[face,body,glint]+([joinall(glass,"glass")] if glass else [])
for o in parts:
    smooth(o); 
    for kb in (o.data.shape_keys.key_blocks if o.data.shape_keys else []): kb.value=0
    o.parent=A; md=o.modifiers.new("a","ARMATURE"); md.object=A
# ---------------------------------------------------------------- movements
with bpy.data.libraries.load(os.path.join(HERE,n+"_clips.blend")) as (s_,d_): d_.actions=[x for x in s_.actions if x in("idle","wave","walk","cheer")]
A.animation_data_create()
for b_ in A.pose.bones: b_.rotation_mode="QUATERNION"
A.animation_data.action=None
for ac in d_.actions: t=A.animation_data.nla_tracks.new(); t.name=ac.name; st=t.strips.new(ac.name,0,ac); st.name=ac.name; (ac.slots and setattr(st,"action_slot",ac.slots[0]))
A.name=oid; sc.render.fps=30; print("triangles",sum(sum(len(p.vertices)-2 for p in o.data.polygons) for o in parts),"bones",len(A.data.bones)); only([A]+parts); f=os.path.join(HERE,"..","..","public-website","models",oid+".glb")
for t in A.animation_data.nla_tracks: t.mute=False
raw=os.path.join(HERE,"r",oid+"-raw.glb")
bpy.ops.export_scene.gltf(filepath=raw,export_format="GLB",use_selection=True,export_animations=True,export_animation_mode="NLA_TRACKS",export_force_sampling=True,export_optimize_animation_size=False,export_morph=True,export_morph_normal=True,export_morph_animation=False,export_skins=True,export_influence_nb=4,export_def_bones=False,export_tangents=False,export_image_format="AUTO",export_materials="EXPORT",export_cameras=False,export_lights=False,export_extras=False,export_yup=True,export_apply=False,export_meshopt_compression_enable=False,export_try_sparse_sk=False)
import subprocess; from squeeze import squeeze; subprocess.run(["node",os.path.join(HERE,"tex.mjs"),n],check=True); squeeze(raw,f,{k:os.path.join(BK,n+"_"+k+".webp") for k in ("col","orm","nrm","glow")}); os.remove(raw)
